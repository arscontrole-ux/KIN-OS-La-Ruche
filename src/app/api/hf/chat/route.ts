// KINŌ OS · NŒUD HF — CONSEIL LLM (chat multi-esprits + vision)
// Chaque IA son travail : math, mémoire, mem0, superviseur, vision, conseil.
import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import {
  hfChatComplete,
  HF_LLM_MODELS,
  HF_ROLE_PERSONAS,
  type HfCouncilRole,
  type HfMessage,
} from "@/lib/kino/hf"

export const dynamic = "force-dynamic"
export const maxDuration = 150

interface CouncilTurn {
  role: "user" | "assistant"
  content: string
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const message = typeof body?.message === "string" ? body.message.trim() : ""
    const role: HfCouncilRole = (["conseil", "math", "memoire", "mem0", "superviseur", "vision"] as const).includes(body?.role)
      ? body.role
      : "conseil"
    const model = typeof body?.model === "string" && HF_LLM_MODELS.some((m) => m.id === body.model) ? body.model : undefined
    const imageUrl = typeof body?.imageUrl === "string" && body.imageUrl.startsWith("data:image/") ? body.imageUrl : null
    const history = Array.isArray(body?.history) ? (body.history as CouncilTurn[]).slice(-10).filter((t) => t?.content) : []

    if (!message) {
      return NextResponse.json({ error: "Message vide — l'esprit attend une question." }, { status: 400 })
    }
    if (imageUrl && !/^data:image\/(png|jpe?g|webp);base64,/.test(imageUrl)) {
      return NextResponse.json({ error: "Image jointe non supportée (PNG/JPG/WebP en data URL)." }, { status: 400 })
    }

    // Résolution du modèle : modèle explicite, sinon le modèle natif du rôle
    const resolvedModel =
      model ?? HF_LLM_MODELS.find((m) => m.role === role && (m.vision || !imageUrl))?.id ?? HF_LLM_MODELS.find((m) => m.role === role)?.id

    const messages: HfMessage[] = [{ role: "system", content: HF_ROLE_PERSONAS[role] }]
    for (const turn of history) {
      messages.push({ role: turn.role, content: turn.content })
    }
    if (imageUrl) {
      messages.push({
        role: "user",
        content: [
          { type: "text", text: message },
          { type: "image_url", image_url: { url: imageUrl } },
        ],
      })
    } else {
      messages.push({ role: "user", content: message })
    }

    const t0 = Date.now()
    const { content, model: usedModel } = await hfChatComplete({
      messages,
      model: resolvedModel,
      maxTokens: role === "math" ? 2048 : 1024,
      temperature: role === "math" ? 0.2 : 0.7,
    })
    const latencyMs = Date.now() - t0

    await db.usageEvent.create({
      data: {
        module: "hf",
        description: `Conseil HF · rôle ${role} · ${HF_LLM_MODELS.find((m) => m.id === usedModel)?.label ?? usedModel}`,
        credits: 1,
      },
    })

    return NextResponse.json({ content, model: usedModel, role, latencyMs })
  } catch (error) {
    console.error("[api/hf/chat POST]", error)
    const message = error instanceof Error ? error.message : "Le Conseil HF est momentanément injoignable."
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
