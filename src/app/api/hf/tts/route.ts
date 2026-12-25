// KINŌ OS · NŒUD HF — IA SON (texte → voix, fal-ai Kokoro / deepinfra Audio8)
import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { hfTextToSpeech, saveHfAsset, HF_TTS_MODELS } from "@/lib/kino/hf"

export const dynamic = "force-dynamic"
export const maxDuration = 200

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const text = typeof body?.text === "string" ? body.text.trim() : ""
    const model = typeof body?.model === "string" && HF_TTS_MODELS.some((m) => m.id === body.model) ? body.model : undefined

    if (!text) {
      return NextResponse.json({ error: "Texte vide — la Pulpe sonore a besoin de paroles." }, { status: 400 })
    }

    const t0 = Date.now()
    const { blob, model: usedModel, provider } = await hfTextToSpeech({ text, model })
    const durationMs = Date.now() - t0

    if (blob.size < 512) {
      throw new Error("Le moteur vocal a renvoyé un silence — réessayez ou changez de voix.")
    }

    const asset = await saveHfAsset({ type: "audio", prompt: text, model: usedModel, provider, blob, durationMs })
    await db.usageEvent.create({
      data: {
        module: "hf",
        description: `IA SON · ${HF_TTS_MODELS.find((m) => m.id === usedModel)?.label ?? usedModel} · « ${text.slice(0, 60)} »`,
        credits: 2,
      },
    })

    return NextResponse.json({
      id: asset.id,
      type: "audio",
      prompt: text,
      model: usedModel,
      provider,
      mime: asset.mime,
      bytes: asset.bytes,
      durationMs,
    })
  } catch (error) {
    console.error("[api/hf/tts POST]", error)
    const message = error instanceof Error ? error.message : "La Pulpe sonore est momentanément muette."
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
