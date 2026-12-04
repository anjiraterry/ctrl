import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parsePrice,
  formatNaira,
  getDeliveryFee,
  getEffectiveProductPrice,
  isDeliveryZoneCompatible,
} from "../lib/price.ts";
import { escapeHtml } from "../lib/email.ts";
import { checkRateLimit } from "../lib/rateLimit.ts";
import { formatOrderCode, generateProductCode } from "../lib/ids.ts";
import { paginateItems } from "../lib/pagination.ts";
import {
  hashOneTimeToken,
  isAdminEmail,
  PRODUCT_PUBLIC_COLUMNS,
  signAuthToken,
  signGuestOrderToken,
  USER_PUBLIC_COLUMNS,
  verifyAuthToken,
  verifyGuestOrderToken,
} from "../lib/auth-core.ts";
import {
  detectImageExtension,
  isValidEmail,
  isValidPhone,
  isValidUuid,
  normalizePhone,
  parsePositiveInt,
} from "../lib/validation.ts";

describe("price utilities", () => {
  it("parses comma-formatted Naira strings and numbers", () => {
    assert.equal(parsePrice("10,000"), 10000);
    assert.equal(parsePrice(" 4,500 "), 4500);
    assert.equal(parsePrice(12500), 12500);
    assert.equal(parsePrice(null), 0);
    assert.equal(parsePrice(""), 0);
  });

  it("formats Naira cleanly", () => {
    assert.equal(formatNaira("10,000"), "₦10,000");
    assert.equal(formatNaira(0), "₦0");
  });

  it("computes delivery fees by region", () => {
    assert.equal(getDeliveryFee("FCT", "Nigeria", "Abuja"), 2500);
    assert.equal(getDeliveryFee("Lagos", "Nigeria", "Ikeja"), 5000);
    assert.equal(getDeliveryFee("Ontario", "Canada", "Toronto"), 15000);
  });

  it("validates delivery zone compatibility against customer address", () => {
    assert.equal(
      isDeliveryZoneCompatible("abuja_area", { state: "FCT", country: "Nigeria", city: "Abuja" }),
      true
    );
    assert.equal(
      isDeliveryZoneCompatible("abuja_area", { state: "Lagos", country: "Nigeria", city: "Ikeja" }),
      false
    );
    assert.equal(
      isDeliveryZoneCompatible("abuja_area", { state: "Ontario", country: "Canada", city: "Toronto" }),
      false
    );
    assert.equal(
      isDeliveryZoneCompatible("state", { state: "Lagos", country: "Nigeria", city: "Ikeja" }),
      true
    );
    assert.equal(
      isDeliveryZoneCompatible("international", { state: "Ontario", country: "Canada", city: "Toronto" }),
      true
    );
    assert.equal(
      isDeliveryZoneCompatible("international", { state: "Lagos", country: "Nigeria", city: "Ikeja" }),
      false
    );
  });

  it("computes preorder discounted price only when stock is 0 and allow_preorder is true", () => {
    const regular = getEffectiveProductPrice({
      price: "10,000",
      stock: 5,
      allow_preorder: true,
      preorder_discount_percent: 20,
    });
    assert.equal(regular.isPreorder, false);
    assert.equal(regular.unitPrice, 10000);

    const preorder = getEffectiveProductPrice({
      price: "10,000",
      stock: 0,
      allow_preorder: true,
      preorder_discount_percent: 15,
    });
    assert.equal(preorder.isPreorder, true);
    assert.equal(preorder.basePrice, 10000);
    assert.equal(preorder.discountPercent, 15);
    assert.equal(preorder.unitPrice, 8500);

    const clamped = getEffectiveProductPrice({
      price: "10,000",
      stock: 0,
      allow_preorder: true,
      preorder_discount_percent: 150,
    });
    assert.equal(clamped.discountPercent, 90);
    assert.equal(clamped.unitPrice, 1000);
  });
});

describe("email HTML escaping", () => {
  it("escapes XSS payloads", () => {
    const escaped = escapeHtml('<script>alert("xss")</script> & \'test\'');
    assert.equal(
      escaped,
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;"
    );
  });
});

describe("rate limiter", () => {
  it("allows requests within limit and blocks excess", () => {
    const key = `test-key-${Date.now()}`;
    assert.equal(checkRateLimit(key, 2, 10_000).allowed, true);
    assert.equal(checkRateLimit(key, 2, 10_000).allowed, true);
    const blocked = checkRateLimit(key, 2, 10_000);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds >= 1);
  });
});

describe("order and product codes", () => {
  it("generates deterministic order codes", () => {
    const code = formatOrderCode("12345678-1234-1234-1234-12345678abcd", "2026-12-03", "jewelry");
    assert.equal(code, "PC-JWL-261203-ABCD");
  });

  it("generates deterministic product codes when seedId is provided", () => {
    const code = generateProductCode("accessories", "2026-12-03", "xyz99");
    assert.equal(code, "PC-ACC-261203-YZ99");
  });
});

describe("auth and guest order tokens", () => {
  it("signs and verifies guest order tokens safely", () => {
    const prevSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "test-secret-for-unit-tests";
    try {
      const orderId = "12345678-1234-1234-1234-12345678abcd";
      const token = signGuestOrderToken(orderId);
      assert.equal(verifyGuestOrderToken(orderId, token), true);
      assert.equal(verifyGuestOrderToken(orderId, "tampered"), false);
      assert.equal(verifyGuestOrderToken("00000000-0000-0000-0000-000000000000", token), false);
    } finally {
      if (prevSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevSecret;
    }
  });

  it("exposes public columns without leaking sensitive fields", () => {
    assert.ok(PRODUCT_PUBLIC_COLUMNS.includes("description"));
    assert.ok(PRODUCT_PUBLIC_COLUMNS.includes("is_featured"));
    assert.ok(PRODUCT_PUBLIC_COLUMNS.includes("is_trending"));
    assert.ok(!PRODUCT_PUBLIC_COLUMNS.includes("cost_price"));
    assert.ok(!USER_PUBLIC_COLUMNS.includes("password_hash"));
    assert.ok(!USER_PUBLIC_COLUMNS.includes("reset_token"));
    assert.ok(!USER_PUBLIC_COLUMNS.includes("verification_token"));
  });

  it("preserves tokenVersion in signed auth JWTs", () => {
    const prevSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "test-secret-for-unit-tests";
    try {
      const token = signAuthToken({
        userId: "user-123",
        email: "user@pr3ssctrl.com",
        tokenVersion: 3,
      });
      const decoded = verifyAuthToken(token);
      assert.ok(decoded);
      assert.equal(decoded.userId, "user-123");
      assert.equal(decoded.tokenVersion, 3);
    } finally {
      if (prevSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevSecret;
    }
  });

  it("checks admin emails case-insensitively", () => {
    const prev = process.env.ADMIN_EMAILS;
    process.env.ADMIN_EMAILS = "boss@pr3ssctrl.com, ops@pr3ssctrl.com ";
    try {
      assert.equal(isAdminEmail("BOSS@pr3ssctrl.com"), true);
      assert.equal(isAdminEmail("ops@pr3ssctrl.com"), true);
      assert.equal(isAdminEmail("customer@pr3ssctrl.com"), false);
      assert.equal(isAdminEmail(null), false);
    } finally {
      if (prev === undefined) delete process.env.ADMIN_EMAILS;
      else process.env.ADMIN_EMAILS = prev;
    }
  });

  it("handles null stock and non-preorder out-of-stock pricing", () => {
    const unlimited = getEffectiveProductPrice({
      price: "15,000",
      stock: null,
      allow_preorder: true,
      preorder_discount_percent: 25,
    });
    assert.equal(unlimited.isPreorder, false);
    assert.equal(unlimited.unitPrice, 15000);

    const soldOut = getEffectiveProductPrice({
      price: "15,000",
      stock: 0,
      allow_preorder: false,
      preorder_discount_percent: 25,
    });
    assert.equal(soldOut.isPreorder, false);
    assert.equal(soldOut.unitPrice, 15000);
  });

  it("hashes one-time tokens deterministically without storing plaintext", () => {
    const raw = "sample-reset-token-123";
    const hash = hashOneTimeToken(raw);
    assert.equal(hash.length, 64);
    assert.notEqual(hash, raw);
    assert.equal(hash, hashOneTimeToken(raw));
  });

  it("paginates items and clamps out-of-range page numbers", () => {
    const items = Array.from({ length: 25 }, (_, i) => i + 1);
    const p1 = paginateItems(items, 1, 10);
    assert.equal(p1.totalPages, 3);
    assert.equal(p1.items.length, 10);
    assert.equal(p1.startIndex, 0);
    assert.equal(p1.endIndex, 10);

    const pLast = paginateItems(items, 99, 10);
    assert.equal(pLast.page, 3);
    assert.deepEqual(pLast.items, [21, 22, 23, 24, 25]);
  });
});

describe("validation and upload magic-byte checks", () => {
  it("validates UUIDs, positive integers, emails, and international phones", () => {
    assert.equal(isValidUuid("12345678-1234-1234-1234-12345678abcd"), true);
    assert.equal(isValidUuid("not-a-uuid"), false);

    assert.equal(parsePositiveInt("42"), 42);
    assert.equal(parsePositiveInt("0"), null);
    assert.equal(parsePositiveInt("-5"), null);
    assert.equal(parsePositiveInt("abc"), null);
    assert.equal(parsePositiveInt("12abc"), null);

    assert.equal(isValidEmail("user@pr3ssctrl.com"), true);
    assert.equal(isValidEmail("invalid-email"), false);

    const longE164 = normalizePhone("+234 (801) 234-56789");
    assert.equal(longE164, "+23480123456789");
    assert.equal(isValidPhone(longE164), true);
    assert.equal(isValidPhone("123"), false);
  });

  it("detects valid image magic bytes and rejects spoofed text/HTML", () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const gif = Buffer.from("GIF89a\x01\x00\x01\x00\x00\x00");
    const webp = Buffer.from("RIFF\x00\x00\x00\x00WEBP");
    const spoofedHtml = Buffer.from("<script>alert(1)</script>");

    assert.equal(detectImageExtension(jpeg), "jpg");
    assert.equal(detectImageExtension(png), "png");
    assert.equal(detectImageExtension(gif), "gif");
    assert.equal(detectImageExtension(webp), "webp");
    assert.equal(detectImageExtension(spoofedHtml), null);
  });
});
