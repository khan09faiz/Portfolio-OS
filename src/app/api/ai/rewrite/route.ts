import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { rewriteSection } from "@/lib/ai";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const instruction = typeof body?.instruction === "string" ? body.instruction : "";
  const text = typeof body?.text === "string" ? body.text : "";
  if (!instruction || !text) {
    return NextResponse.json({ error: "instruction and text are required." }, { status: 400 });
  }

  const result = await rewriteSection(instruction, text);
  return NextResponse.json(result);
}
