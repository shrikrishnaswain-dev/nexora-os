import { NextResponse } from "next/server";

const OLLAMA_BASE = "http://127.0.0.1:11434";

export async function GET() {
  try {
    const res = await fetch(`${OLLAMA_BASE}/api/tags`, {
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) {
      return NextResponse.json({ online: false, models: [] });
    }
    const data = await res.json();
    const models = Array.isArray(data.models) ? data.models.map((m: { name: string }) => m.name) : [];
    return NextResponse.json({ online: true, models });
  } catch {
    return NextResponse.json({ online: false, models: [] });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const model = typeof body.model === "string" && body.model ? body.model : "llama3.2";
    const systemPrompt = typeof body.systemPrompt === "string" && body.systemPrompt.trim() ? body.systemPrompt.trim() : "You are NOVA AI, the personal assistant inside NEXORA OS. Be concise, practical, and clear.";

    const res = await fetch(`${OLLAMA_BASE}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, stream: false, messages: [{ role: "system", content: systemPrompt }, ...messages ] }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json({ error: `Ollama error (${res.status}): ${errText}` }, { status: 502 });
    }

    const data = await res.json();
    const reply = data?.message?.content ?? "";
    return NextResponse.json({ reply, model });
  } catch {
    return NextResponse.json({ offline: true, error: "Local Ollama engine is not running on http://127.0.0.1:11434." }, { status: 533 });
  }
}
