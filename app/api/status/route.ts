import { NextResponse } from "next/server";
import { hasGroq } from "@/lib/groq";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({ groq: hasGroq() });
}
