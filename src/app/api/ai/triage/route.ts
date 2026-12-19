import { NextResponse } from "next/server";
import { z } from "zod";
import { runLocalTriage } from "@/lib/ai-triage";
import type { Profile, Ticket } from "@/lib/types";

const requestSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().max(4000).optional().default(""),
  profiles: z.array(z.any()).optional().default([]),
  tickets: z.array(z.any()).optional().default([]),
});

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const parsed = requestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "ورودی نامعتبر است." },
        { status: 400 }
      );
    }

    const { title, description, profiles, tickets } = parsed.data;
    const localResult = runLocalTriage(
      title,
      description,
      profiles as Profile[],
      tickets as Ticket[]
    );

    const openAiKey = process.env.OPENAI_API_KEY;
    if (!openAiKey) {
      return NextResponse.json(localResult);
    }

    // Optional live OpenAI enhancement when server-side OPENAI_API_KEY is configured
    const model = process.env.AI_MODEL || "gpt-4o-mini";
    const aiRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openAiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You are an IT & Communications Service Desk AI triage engine for a Persian organization. Return JSON with keys: category (network|hardware|software|access|security|communications), priority (low|medium|high|critical), confidence (0..1), summary (1 concise Persian sentence), draftReply (polite concise Persian first response).",
          },
          {
            role: "user",
            content: `عنوان: ${title}\nتوضیحات: ${description}`,
          },
        ],
      }),
    });

    if (!aiRes.ok) {
      return NextResponse.json(localResult);
    }

    const data = (await aiRes.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = data.choices?.[0]?.message?.content;
    if (!raw) {
      return NextResponse.json(localResult);
    }

    const aiParsed = JSON.parse(raw) as Partial<{
      category: string;
      priority: string;
      confidence: number;
      summary: string;
      draftReply: string;
    }>;

    const validCats = new Set([
      "network",
      "hardware",
      "software",
      "access",
      "security",
      "communications",
    ]);
    const validPriorities = new Set(["low", "medium", "high", "critical"]);

    return NextResponse.json({
      ...localResult,
      category:
        aiParsed.category && validCats.has(aiParsed.category)
          ? aiParsed.category
          : localResult.category,
      priority:
        aiParsed.priority && validPriorities.has(aiParsed.priority)
          ? aiParsed.priority
          : localResult.priority,
      confidence:
        typeof aiParsed.confidence === "number"
          ? Math.min(0.99, Math.max(0.5, aiParsed.confidence))
          : localResult.confidence,
      summary: aiParsed.summary || localResult.summary,
      draftReply: aiParsed.draftReply || localResult.draftReply,
      provider: "openai",
    });
  } catch {
    return NextResponse.json(
      { error: "خطا در پردازش هوشمند تیکت." },
      { status: 500 }
    );
  }
}
