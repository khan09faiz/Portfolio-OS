import OpenAI from "openai";
import type { ProfileContent } from "@/lib/types";

/**
 * AI service boundary. If OPENAI_API_KEY is not configured, every function
 * here falls back to a deterministic, local transformation instead of
 * silently returning fake AI output. Callers can check `usedAI` on the
 * result to show an honest "AI unavailable, applied basic formatting
 * instead" message in the UI.
 */

export type AiResult<T> = { usedAI: boolean; data: T };

function getClient(): OpenAI | null {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  return new OpenAI({ apiKey: key });
}

export async function extractProfileFromText(
  resumeText: string
): Promise<AiResult<Partial<ProfileContent>>> {
  const client = getClient();
  if (!client) {
    return { usedAI: false, data: heuristicExtract(resumeText) };
  }

  const prompt = `Extract structured profile information from this resume text. Only use information present in the text — never invent names, dates, employers, skills or metrics. Return strict JSON matching this TypeScript type (omit fields with no evidence in the text):
{
  fullName: string, headline?: string, summary?: string, email?: string, phone?: string, location?: string,
  social?: { github?: string, linkedin?: string, website?: string, twitter?: string },
  experience: { id: string, company: string, role: string, employmentType?: string, startDate?: string, endDate?: string, current?: boolean, description?: string, achievements?: string[] }[],
  projects: { id: string, title: string, description?: string, technologies?: string[], githubUrl?: string, demoUrl?: string }[],
  skills: { id: string, category: string, skills: string[] }[],
  education: { id: string, institution: string, degree: string, startDate?: string, endDate?: string, achievements?: string }[],
  publications: { id: string, title: string, authors?: string, venue?: string, date?: string, link?: string, summary?: string }[],
  achievements: { id: string, title: string, description?: string, date?: string }[]
}

Resume text:
"""
${resumeText.slice(0, 12000)}
"""`;

  try {
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0,
    });
    const raw = response.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(raw) as Partial<ProfileContent>;
    return { usedAI: true, data: withIds(parsed) };
  } catch {
    return { usedAI: false, data: heuristicExtract(resumeText) };
  }
}

export async function rewriteSection(
  instruction: string,
  sectionText: string
): Promise<AiResult<string>> {
  const client = getClient();
  if (!client) {
    return { usedAI: false, data: sectionText };
  }

  try {
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You rewrite portfolio section text. Never invent facts, employers, dates, metrics or skills that are not already present. Keep the original meaning. Return only the rewritten text, no preamble.",
        },
        { role: "user", content: `Instruction: ${instruction}\n\nOriginal text:\n${sectionText}` },
      ],
      temperature: 0.4,
    });
    const text = response.choices[0]?.message?.content?.trim();
    return { usedAI: true, data: text || sectionText };
  } catch {
    return { usedAI: false, data: sectionText };
  }
}

function withIds(data: Partial<ProfileContent>): Partial<ProfileContent> {
  const withId = <T extends object>(items: T[] | undefined) =>
    (items ?? []).map((item, i) => ({ id: `${Date.now()}-${i}`, ...item }));
  return {
    ...data,
    experience: withId(data.experience),
    projects: withId(data.projects),
    skills: withId(data.skills),
    education: withId(data.education),
    publications: withId(data.publications),
    achievements: withId(data.achievements),
  };
}

/** Deterministic, no-AI fallback: finds an email/phone/links and a probable name, leaves the rest for manual entry. */
function heuristicExtract(text: string): Partial<ProfileContent> {
  const emailMatch = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
  const phoneMatch = text.match(/\+?\d[\d\s().-]{7,}\d/);
  const githubMatch = text.match(/github\.com\/[\w-]+/i);
  const linkedinMatch = text.match(/linkedin\.com\/in\/[\w-]+/i);
  const firstLine = text.split("\n").map((l) => l.trim()).find((l) => l.length > 0) ?? "";

  return {
    fullName: /^[A-Za-z][A-Za-z.\s'-]{1,60}$/.test(firstLine) ? firstLine : "",
    email: emailMatch?.[0] ?? "",
    phone: phoneMatch?.[0] ?? "",
    social: {
      github: githubMatch ? `https://${githubMatch[0]}` : undefined,
      linkedin: linkedinMatch ? `https://${linkedinMatch[0]}` : undefined,
    },
    experience: [],
    projects: [],
    skills: [],
    education: [],
    publications: [],
    achievements: [],
  };
}
