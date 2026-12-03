import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { auth } from "@/lib/auth";
import { extractProfileFromText } from "@/lib/ai";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const limited = rateLimit(`ai:${(session.user as { id: string }).id}`, 20, 10 * 60_000);
  if (limited) return limited;

  const body = await req.json().catch(() => ({}));
  const text = typeof body?.text === "string" ? body.text : "";
  if (!text.trim()) {
    return NextResponse.json({ error: "Paste some profile text first." }, { status: 400 });
  }
  if (text.length > 50_000) {
    return NextResponse.json({ error: "That's too much text — trim it down." }, { status: 400 });
  }

  const { usedAI, data } = await extractProfileFromText(text);
  return NextResponse.json({ profile: data, usedAI });
}
