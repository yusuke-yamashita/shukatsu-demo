import { NextResponse } from "next/server";
import { resetCompanies } from "@/lib/store";

export async function POST() {
  const companies = await resetCompanies();
  return NextResponse.json({ ok: true, companies });
}
