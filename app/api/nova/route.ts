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
    const provider = typeof body.provider === "string" ? body.provider : "ollama";
    const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const model = typeof body.model === "string" && body.model ? body.model : "llama3.2";
    const systemPrompt =
      typeof body.systemPrompt === "string" && body.systemPrompt.trim()
        ? body.systemPrompt.trim()
        : "You are NOVA AI, the personal assistant inside NEXORA OS. Be concise, practical, and clear.";

    // 1. Groq Cloud Provider (Free tier: llama-3.3-70b-versatile / llama-3.1-8b-instant)
    if (provider === "groq") {
      if (!apiKey) {
        return NextResponse.json({ error: "Enter your Groq API key in NOVA Cloud Settings." }, { status: 400 });
      }
      const groqModel = model.startsWith("llama-") ? model : "llama-3.3-70b-versatile";
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: groqModel,
          messages: [{ role: "system", content: systemPrompt }, ...messages],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return NextResponse.json(
          { error: data?.error?.message || `Groq API error (${res.status})` },
          { status: 502 }
        );
      }
      const reply = data?.choices?.[0]?.message?.content ?? "";
      return NextResponse.json({ reply, model: `Groq · ${groqModel}` });
    }

    // 2. Google Gemini Cloud Provider (Free tier: gemini-2.5-flash)
    if (provider === "gemini") {
      if (!apiKey) {
        return NextResponse.json({ error: "Enter your Gemini API key in NOVA Cloud Settings." }, { status: 400 });
      }
      const geminiModel = model.startsWith("gemini-") ? model : "gemini-2.5-flash";
      const contents = messages.map((m: { role: string; content: string }) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        return NextResponse.json(
          { error: data?.error?.message || `Gemini API error (${res.status})` },
          { status: 502 }
        );
      }
      const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      return NextResponse.json({ reply, model: `Gemini · ${geminiModel}` });
    }

    // 3. Local Ollama Provider (Default)
    const res = await fetch(`${OLLAMA_BASE}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        messages: [{ role: "system", content: systemPrompt }, ...messages],
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json({ error: `Ollama error (${res.status}): ${errText}` }, { status: 502 });
    }

    const data = await res.json();
    const reply = data?.message?.content ?? "";
    return NextResponse.json({ reply, model });
  } catch {
    return NextResponse.json(
      { offline: true, error: "Local Ollama engine is not running on http://127.0.0.1:11434." },
      { status: 503 }
    );
  }
}