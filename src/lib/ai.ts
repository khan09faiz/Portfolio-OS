import OpenAI from "openai";
import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import type { ProfileContent } from "@/lib/types";
import { heuristicExtract } from "@/lib/extract/heuristic";
import { groundProfile, groundRewrite, type GroundingWarning } from "@/lib/extract/grounding";

/**
 * Profile extraction and text rewriting.
 *
 * Extraction always runs the built-in parser (no key, no network). If a model
 * is configured, its answer is merged on top — but every result, from either
 * source, passes the grounding check, so nothing that isn't in the person's
 * own text (numbers, employers, skills, dates) can reach their portfolio.
 *
 * Model configuration (all optional; any OpenAI-compatible server works):
 *   LLM_BASE_URL  e.g. http://localhost:11434/v1 (Ollama), a free Hugging Face
 *                 Space running Ollama, Groq, OpenRouter… Defaults to OpenAI.
 *   LLM_MODEL     e.g. qwen2.5:3b-instruct, llama3.2:3b. Defaults to gpt-4o-mini.
 *   LLM_API_KEY   if the server needs one (OPENAI_API_KEY is also accepted).
 */

export type Engine = "local" | "local+model";
export type ExtractResult = {
  engine: Engine;
  profile: Partial<ProfileContent>;
  warnings: GroundingWarning[];
  cached: boolean;
};

const PARSER_VERSION = "2"; // bump to invalidate cached parses when the parser changes

function getClient(): { client: OpenAI; model: string } | null {
  const baseURL = process.env.LLM_BASE_URL?.trim() || undefined;
  const apiKey = process.env.LLM_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim() || (baseURL ? "not-needed" : "");
  if (!apiKey) return null;
  return {
    client: new OpenAI({ apiKey, baseURL, timeout: 60_000, maxRetries: 1 }),
    model: process.env.LLM_MODEL?.trim() || "gpt-4o-mini",
  };
}

export const isModelConfigured = () => getClient() !== null;

const cacheKey = (kind: string, input: string) =>
  createHash("sha256").update(`${kind}:${PARSER_VERSION}:${isModelConfigured() ? "m" : "l"}:${input.replace(/\s+/g, " ").trim()}`).digest("hex");

export async function readCache<T>(key: string): Promise<T | null> {
  const row = await prisma.parseCache.findUnique({ where: { key } }).catch(() => null);
  if (!row || (row.expiresAt && row.expiresAt < new Date())) return null;
  try {
    return JSON.parse(row.result) as T;
  } catch {
    return null;
  }
}

export async function writeCache(key: string, value: unknown, ttlMs?: number) {
  const data = { result: JSON.stringify(value), expiresAt: ttlMs ? new Date(Date.now() + ttlMs) : null };
  await prisma.parseCache.upsert({ where: { key }, update: data, create: { key, ...data } }).catch(() => {});
}

export async function extractProfileFromText(text: string): Promise<ExtractResult> {
  const key = cacheKey("profile", text);
  const hit = await readCache<Omit<ExtractResult, "cached">>(key);
  if (hit) return { ...withFreshIds(hit), cached: true };

  const local = heuristicExtract(text);
  let merged = local;
  let engine: Engine = "local";

  const model = await modelExtract(text);
  if (model) {
    merged = mergeExtractions(local, model);
    engine = "local+model";
  }

  const { profile, warnings } = groundProfile(merged, text);
  const result = { engine, profile: withIds(profile), warnings };
  await writeCache(key, result);
  return { ...result, cached: false };
}

async function modelExtract(text: string): Promise<Partial<ProfileContent> | null> {
  const llm = getClient();
  if (!llm) return null;
  const prompt = `Extract structured profile information from this resume or LinkedIn profile text.
Rules: copy names, titles, companies, dates, numbers and skills exactly as written. Never invent, estimate, round or add anything. Omit any field the text doesn't state. Bullet points go in "achievements", copied verbatim.
Return only JSON of this shape:
{"fullName":"","headline":"","summary":"","email":"","phone":"","location":"",
"social":{"github":"","linkedin":"","website":"","twitter":""},
"experience":[{"company":"","role":"","employmentType":"","startDate":"","endDate":"","current":false,"description":"","achievements":[""]}],
"projects":[{"title":"","description":"","technologies":[""],"githubUrl":"","demoUrl":""}],
"skills":[{"category":"","skills":[""]}],
"education":[{"institution":"","degree":"","startDate":"","endDate":"","achievements":""}],
"publications":[{"title":"","authors":"","venue":"","date":"","link":"","summary":""}],
"achievements":[{"title":"","description":"","date":""}]}

Text:
"""
${text.slice(0, 12000)}
"""`;
  try {
    const res = await llm.client.chat.completions.create({
      model: llm.model,
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0,
    });
    const raw = res.choices[0]?.message?.content ?? "";
    const json = raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1);
    return JSON.parse(json) as Partial<ProfileContent>;
  } catch (err) {
    console.warn("[extract] model unavailable, using local parser only:", (err as Error).message);
    return null;
  }
}

/** Prefer the model's structure where it found something, but never lose what the local parser found. */
function mergeExtractions(local: Partial<ProfileContent>, model: Partial<ProfileContent>): Partial<ProfileContent> {
  const pick = <T,>(a: T[] | undefined, b: T[] | undefined) => ((b?.length ?? 0) >= (a?.length ?? 0) ? b : a) ?? [];
  const skillSet = new Map<string, { category: string; skills: string[] }>();
  for (const g of [...(local.skills ?? []), ...(model.skills ?? [])]) {
    for (const s of g.skills ?? []) {
      const k = s.toLowerCase();
      if (![...skillSet.values()].some((x) => x.skills.some((y) => y.toLowerCase() === k))) {
        const grp = skillSet.get(g.category) ?? { category: g.category, skills: [] };
        grp.skills.push(s);
        skillSet.set(g.category, grp);
      }
    }
  }
  const str = (a?: string, b?: string) => (b?.trim() ? b : a);
  return {
    fullName: str(local.fullName, model.fullName) ?? "",
    headline: str(local.headline, model.headline),
    summary: str(local.summary, model.summary),
    email: local.email || model.email,
    phone: local.phone || model.phone,
    location: str(local.location, model.location),
    social: { ...Object.fromEntries(Object.entries(model.social ?? {}).filter(([, v]) => v)), ...Object.fromEntries(Object.entries(local.social ?? {}).filter(([, v]) => v)) },
    experience: pick(local.experience, model.experience),
    projects: pick(local.projects, model.projects),
    education: pick(local.education, model.education),
    publications: pick(local.publications, model.publications),
    achievements: pick(local.achievements, model.achievements),
    customSections: local.customSections,
    skills: [...skillSet.values()].map((g, i) => ({ id: `s${i}`, ...g })),
  };
}

export type RewriteResult = { usedAI: boolean; data: string; note?: string };

/**
 * Free, local clean-up used when no model is configured: fixes spacing,
 * capitalisation and punctuation and drops filler words. It never adds or
 * changes facts, so it's always safe.
 */
export function tidyText(text: string): string {
  const FILLER = /\b(?:very|really|basically|actually|just|various|several different|in order to)\s+/gi;
  return text
    .split("\n")
    .map((line) => {
      const bullet = line.match(/^\s*(?:[-•*]\s+)?/)?.[0] ?? "";
      let t = line.slice(bullet.length).replace(/\s+/g, " ").trim();
      if (!t) return "";
      t = t
        .replace(FILLER, (m) => (/^in order to/i.test(m) ? "to " : ""))
        .replace(/^(?:i was |i am |i )?responsible for /i, "Responsible for ")
        .replace(/\s+([,.;:!?])/g, "$1")
        .replace(/([,;:])(?=\S)/g, "$1 ")
        .replace(/\bi\b/g, "I")
        .replace(/([.!?]\s+)([a-z])/g, (_, p, c) => p + c.toUpperCase());
      t = t.charAt(0).toUpperCase() + t.slice(1);
      if (!bullet && t.split(" ").length > 6 && !/[.!?:)]$/.test(t)) t += ".";
      return bullet.trim() ? `${bullet.trim()} ${t}` : t;
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function rewriteSection(instruction: string, sectionText: string): Promise<RewriteResult> {
  const llm = getClient();
  if (!llm) {
    const tidy = tidyText(sectionText);
    return {
      usedAI: false,
      data: tidy,
      note: tidy === sectionText ? "This already looks clean. Connect a model to get full rewrites." : "Cleaned up spacing, capitalisation and filler words (free, on-device). Your facts are unchanged.",
    };
  }

  try {
    const response = await llm.client.chat.completions.create({
      model: llm.model,
      messages: [
        {
          role: "system",
          content:
            "You rewrite portfolio section text. Never add facts, employers, dates, numbers, metrics, tools or skills that are not already in the original. Keep the original meaning. Return only the rewritten text, no preamble.",
        },
        { role: "user", content: `Instruction: ${instruction}\n\nOriginal text:\n${sectionText}` },
      ],
      temperature: 0.3,
    });
    const text = response.choices[0]?.message?.content?.trim();
    if (!text) return { usedAI: false, data: sectionText };
    const check = groundRewrite(sectionText, text);
    if (!check.ok) return { usedAI: true, data: sectionText, note: check.reason };
    return { usedAI: true, data: text };
  } catch {
    return { usedAI: false, data: sectionText };
  }
}

let seq = 0;
const freshId = () => `${Date.now().toString(36)}-${(seq++).toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

function withIds(data: Partial<ProfileContent>): Partial<ProfileContent> {
  const withId = <T extends object>(items: T[] | undefined) => (items ?? []).map((item) => ({ ...item, id: freshId() }));
  return {
    ...data,
    experience: withId(data.experience),
    projects: withId(data.projects),
    skills: withId(data.skills),
    education: withId(data.education),
    publications: withId(data.publications),
    achievements: withId(data.achievements),
    customSections: withId(data.customSections),
  };
}

/** Cached results get new ids so two imports of the same file never share item ids. */
function withFreshIds<T extends { profile: Partial<ProfileContent> }>(r: T): T {
  return { ...r, profile: withIds(r.profile) };
}
