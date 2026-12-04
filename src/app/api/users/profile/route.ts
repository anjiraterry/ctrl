import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { AUTH_COOKIE_NAME, getAuthUser, isAdminEmail, signAuthToken, USER_PUBLIC_COLUMNS } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import { isValidPhone, normalizePhone } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("users")
      .select(USER_PUBLIC_COLUMNS)
      .eq("id", authUser.userId)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: "Database error" }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ ...data, isAdmin: isAdminEmail(data.email) });
  } catch (error) {
    console.error("Profile fetch error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const supabase = getSupabase();

    const updates: Record<string, unknown> = {};

    if ("phone_number" in body) {
      const normalizedPhone = normalizePhone(body.phone_number);
      if (normalizedPhone && !isValidPhone(normalizedPhone)) {
        return NextResponse.json(
          { error: "Please enter a valid phone number (7–20 digits)." },
          { status: 400 }
        );
      }
      updates.phone_number = normalizedPhone;
    }
    if ("address" in body) {
      const addr = typeof body.address === "string" ? body.address.trim() || null : null;
      if (addr && addr.length > 255) {
        return NextResponse.json({ error: "Address must be 255 characters or less." }, { status: 400 });
      }
      updates.address = addr;
    }
    if ("birthday" in body) {
      const bday = typeof body.birthday === "string" && body.birthday.trim() ? body.birthday.trim() : null;
      if (bday && (!/^\d{4}-\d{2}-\d{2}$/.test(bday) || Number.isNaN(Date.parse(bday)))) {
        return NextResponse.json({ error: "Birthday must be a valid YYYY-MM-DD date." }, { status: 400 });
      }
      updates.birthday = bday;
    }
    if ("city" in body) {
      const city = typeof body.city === "string" ? body.city.trim() || null : null;
      if (city && city.length > 100) {
        return NextResponse.json({ error: "City must be 100 characters or less." }, { status: 400 });
      }
      updates.city = city;
    }
    if ("postalCode" in body || "postal_code" in body) {
      const rawPostal = body.postalCode ?? body.postal_code;
      const postal = typeof rawPostal === "string" ? rawPostal.trim() || null : null;
      if (postal && postal.length > 100) {
        return NextResponse.json({ error: "Postal code must be 100 characters or less." }, { status: 400 });
      }
      updates.postal_code = postal;
    }
    if ("country" in body) {
      const country = typeof body.country === "string" ? body.country.trim() || null : null;
      if (country && country.length > 100) {
        return NextResponse.json({ error: "Country must be 100 characters or less." }, { status: 400 });
      }
      updates.country = country;
    }
    if ("state" in body) {
      const state = typeof body.state === "string" ? body.state.trim() || null : null;
      if (state && state.length > 100) {
        return NextResponse.json({ error: "State must be 100 characters or less." }, { status: 400 });
      }
      updates.state = state;
    }
    if ("gender" in body) {
      const gender = typeof body.gender === "string" ? body.gender.trim() || null : null;
      if (gender && gender.length > 100) {
        return NextResponse.json({ error: "Gender must be 100 characters or less." }, { status: 400 });
      }
      updates.gender = gender;
    }
    if ("marketPref" in body || "marketpref" in body) {
      updates.marketpref = Boolean(body.marketPref ?? body.marketpref);
    }

    if (typeof body.username === "string" && body.username.trim().length > 0) {
      const uname = body.username.trim();
      if (uname.length > 100) {
        return NextResponse.json({ error: "Name must be 100 characters or less." }, { status: 400 });
      }
      updates.username = uname;
    }

    if (typeof body.password === "string" && body.password.length > 0) {
      const nextPassword = body.password;
      if (nextPassword.length < 6 || nextPassword.length > 128) {
        return NextResponse.json(
          { error: "New password must be between 6 and 128 characters." },
          { status: 400 }
        );
      }

      const currentPassword =
        typeof body.currentPassword === "string" ? body.currentPassword : "";
      if (!currentPassword) {
        return NextResponse.json(
          { error: "Current password is required to set a new password." },
          { status: 400 }
        );
      }

      const { data: userWithHash, error: fetchErr } = await supabase
        .from("users")
        .select("password_hash, token_version")
        .eq("id", authUser.userId)
        .maybeSingle();

      if (fetchErr || !userWithHash) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      const validCurrent = await bcrypt.compare(currentPassword, userWithHash.password_hash);
      if (!validCurrent) {
        return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
      }

      updates.password_hash = await bcrypt.hash(nextPassword, 10);
      updates.token_version =
        typeof (userWithHash as { token_version?: unknown }).token_version === "number"
          ? (userWithHash as { token_version: number }).token_version + 1
          : 1;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No valid fields provided to update." }, { status: 400 });
    }

    let { data: updatedUser, error } = await supabase
      .from("users")
      .update(updates)
      .eq("id", authUser.userId)
      .select(USER_PUBLIC_COLUMNS)
      .maybeSingle();

    if (error?.message?.includes("token_version")) {
      delete updates.token_version;
      const retry = await supabase
        .from("users")
        .update(updates)
        .eq("id", authUser.userId)
        .select(USER_PUBLIC_COLUMNS)
        .maybeSingle();
      updatedUser = retry.data;
      error = retry.error;
    }

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "That phone number is already linked to another account." },
          { status: 409 }
        );
      }
      console.error("Profile update error:", error);
      return NextResponse.json({ error: "Failed to update user profile" }, { status: 500 });
    }

    if (!updatedUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const response = NextResponse.json({
      message: "User information updated successfully",
      user: { ...updatedUser, isAdmin: isAdminEmail(updatedUser.email) },
    });

    if (typeof updates.token_version === "number") {
      const nextToken = signAuthToken({
        userId: updatedUser.id,
        email: updatedUser.email,
        tokenVersion: updates.token_version,
      });
      response.cookies.set(AUTH_COOKIE_NAME, nextToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24,
      });
    }

    return response;
  } catch (error) {
    console.error("Profile PUT error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export { PUT as PATCH };

export async function DELETE(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const password = typeof body.password === "string" ? body.password : "";
    if (!password) {
      return NextResponse.json(
        { error: "Please enter your current password to confirm account deletion." },
        { status: 400 }
      );
    }

    const supabase = getSupabase();
    const { data: userWithHash, error: fetchErr } = await supabase
      .from("users")
      .select("password_hash")
      .eq("id", authUser.userId)
      .maybeSingle();

    if (fetchErr || !userWithHash) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const validPassword = await bcrypt.compare(password, userWithHash.password_hash);
    if (!validPassword) {
      return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
    }

    const { error } = await supabase.from("users").delete().eq("id", authUser.userId);
    if (error) {
      return NextResponse.json({ error: "Failed to delete account" }, { status: 500 });
    }

    const response = NextResponse.json({ message: "Account deleted successfully." });
    response.cookies.set(AUTH_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch (error) {
    console.error("Profile DELETE error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
