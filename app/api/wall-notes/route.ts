import { NextRequest, NextResponse } from "next/server";

const NOTES_KEY = "ezer:wall:notes";
const MAX_NOTES = 40;
const MAX_LENGTH = 280;
const COLORS = ["yellow", "mint", "pink", "blue", "peach"] as const;

type WallNote = { id: string; text: string; color: typeof COLORS[number]; createdAt: string };

function redisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

async function redisCommand(command: (string | number)[]) {
  const config = redisConfig();
  if (!config) throw new Error("Wall storage is not configured");
  const response = await fetch(config.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Wall storage request failed");
  const payload = await response.json();
  if (payload.error) throw new Error("Wall storage request failed");
  return payload.result;
}

function unavailable() {
  return NextResponse.json({ error: "The community wall is not available yet." }, { status: 503 });
}

export async function GET() {
  if (!redisConfig()) return unavailable();
  try {
    const result = await redisCommand(["LRANGE", NOTES_KEY, "0", String(MAX_NOTES - 1)]);
    const notes = (Array.isArray(result) ? result : []).flatMap((entry) => {
      try {
        const note = JSON.parse(String(entry)) as WallNote;
        return note && typeof note.text === "string" ? [note] : [];
      } catch { return []; }
    });
    return NextResponse.json({ notes });
  } catch {
    return NextResponse.json({ error: "Could not load notes." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  if (!redisConfig()) return unavailable();

  let body: { text?: unknown; color?: unknown };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Please write a note first." }, { status: 400 });
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  const color = typeof body.color === "string" && COLORS.includes(body.color as typeof COLORS[number])
    ? body.color as typeof COLORS[number] : "yellow";

  if (!text) return NextResponse.json({ error: "Your note cannot be empty." }, { status: 400 });
  if (text.length > MAX_LENGTH) return NextResponse.json({ error: "Notes must be 280 characters or fewer." }, { status: 400 });

  try {
    const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(forwardedFor));
    const ipHash = Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, 24);
    const rateKey = `ezer:wall:rate:${ipHash}`;
    const count = Number(await redisCommand(["INCR", rateKey]));
    if (count === 1) await redisCommand(["EXPIRE", rateKey, "600"]);
    if (count > 5) return NextResponse.json({ error: "You’ve reached the note limit. Please try again in a little while." }, { status: 429 });

    const note: WallNote = { id: crypto.randomUUID(), text, color, createdAt: new Date().toISOString() };
    await redisCommand(["LPUSH", NOTES_KEY, JSON.stringify(note)]);
    await redisCommand(["LTRIM", NOTES_KEY, "0", String(MAX_NOTES - 1)]);
    return NextResponse.json({ note }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Your note could not be pinned. Please try again later." }, { status: 503 });
  }
}
