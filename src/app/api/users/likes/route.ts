import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import { isValidUuid } from "@/lib/validation";

function isMissingLikesTable(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    error.message?.includes("likes") === true
  );
}

export async function GET(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("likes")
      .select("product_id")
      .eq("user_id", authUser.userId);

    if (error) {
      if (isMissingLikesTable(error)) {
        return NextResponse.json({ productIds: [], tableMissing: true });
      }
      return NextResponse.json({ error: "Failed to fetch likes" }, { status: 500 });
    }

    return NextResponse.json({
      productIds: (data ?? []).map((row) => row.product_id),
      tableMissing: false,
    });
  } catch (error) {
    console.error("GET likes error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const productId = typeof body.product_id === "string" ? body.product_id.trim() : "";
    if (!productId || !isValidUuid(productId)) {
      return NextResponse.json({ error: "Valid product_id is required" }, { status: 400 });
    }

    const supabase = getSupabase();
    const { data: existing, error: checkError } = await supabase
      .from("likes")
      .select("id")
      .eq("user_id", authUser.userId)
      .eq("product_id", productId)
      .maybeSingle();

    if (checkError) {
      if (isMissingLikesTable(checkError)) {
        return NextResponse.json({ liked: null, productId, tableMissing: true });
      }
      return NextResponse.json({ error: "Failed to check like" }, { status: 500 });
    }

    if (existing) {
      const { error: delError } = await supabase
        .from("likes")
        .delete()
        .eq("id", existing.id)
        .eq("user_id", authUser.userId);

      if (delError) {
        return NextResponse.json({ error: "Failed to unlike product" }, { status: 500 });
      }
      return NextResponse.json({ liked: false, productId, tableMissing: false });
    }

    const { error: insError } = await supabase
      .from("likes")
      .insert([{ user_id: authUser.userId, product_id: productId }]);

    if (insError) {
      return NextResponse.json({ error: "Failed to like product" }, { status: 500 });
    }

    return NextResponse.json({ liked: true, productId, tableMissing: false });
  } catch (error) {
    console.error("POST likes error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
