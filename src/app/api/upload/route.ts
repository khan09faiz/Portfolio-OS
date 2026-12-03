import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { extractTextFromFile } from "@/lib/parse-resume";
import { extractProfileFromText } from "@/lib/ai";

const ALLOWED_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
const MAX_SIZE_BYTES = 8 * 1024 * 1024; // 8MB
const UPLOAD_DIR = path.join(process.cwd(), "uploads");

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = (session.user as { id: string }).id;
  const limited = rateLimit(`upload:${userId}`, 10, 10 * 60_000);
  if (limited) return limited;

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Only PDF and DOCX resumes are supported." },
      { status: 400 }
    );
  }
  if (file.size > MAX_SIZE_BYTES) {
    return NextResponse.json({ error: "File is too large (max 8MB)." }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  // The browser-supplied MIME type is spoofable; check the file's actual signature.
  const isPdf = buffer.subarray(0, 5).toString("latin1") === "%PDF-";
  const isZip = buffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
  const expected = file.type === "application/pdf" ? isPdf : isZip;
  if (!expected) {
    return NextResponse.json(
      { error: "That file doesn't look like a valid PDF or DOCX." },
      { status: 400 }
    );
  }

  let text: string;
  try {
    text = await extractTextFromFile(buffer, file.type);
  } catch {
    return NextResponse.json(
      { error: "We couldn't read that file. Try exporting it again, or enter details manually." },
      { status: 422 }
    );
  }
  if (!text.trim()) {
    return NextResponse.json(
      { error: "No text found in that file (is it a scanned image?). Try another file or enter details manually." },
      { status: 422 }
    );
  }

  await mkdir(UPLOAD_DIR, { recursive: true });
  const storedName = `${randomUUID()}-${file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_")}`;
  const storagePath = path.join(UPLOAD_DIR, storedName);
  await writeFile(storagePath, buffer);

  await prisma.uploadedFile.create({
    data: {
      userId,
      fileName: file.name,
      fileType: file.type,
      storagePath,
    },
  });

  const { usedAI, data } = await extractProfileFromText(text);
  return NextResponse.json({ profile: data, usedAI });
}
