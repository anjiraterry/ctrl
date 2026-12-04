import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export async function GET() {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("faqs")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });

    if (error) {
      return NextResponse.json({ error: "Failed to load FAQs" }, { status: 500 });
    }

    return NextResponse.json({ faqs: data ?? [] });
  } catch (err) {
    console.error("GET /api/faqs error:", err);
    return NextResponse.json({ error: "Failed to load FAQs" }, { status: 500 });
  }
}
