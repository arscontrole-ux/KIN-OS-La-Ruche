// KINŌ OS · NŒUD HF — IA VIDÉO (texte → vidéo, wavespeed / fal-ai)
// ATTENTION : file provider + polling — comptez 1 à 6 minutes de sablier.
import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { hfTextToVideo, saveHfAsset, HF_VIDEO_MODELS } from "@/lib/kino/hf"

export const dynamic = "force-dynamic"
export const maxDuration = 600

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : ""
    const model = typeof body?.model === "string" && HF_VIDEO_MODELS.some((m) => m.id === body.model) ? body.model : undefined

    if (!prompt) {
      return NextResponse.json({ error: "Prompt vide — le Laboratoire a besoin d'une scène." }, { status: 400 })
    }

    const t0 = Date.now()
    const { blob, model: usedModel, provider } = await hfTextToVideo({ prompt, model })
    const durationMs = Date.now() - t0

    if (blob.size < 1024) {
      throw new Error("Le provider a renvoyé un clip vide — réessayez ou changez de modèle vidéo.")
    }

    const asset = await saveHfAsset({ type: "video", prompt, model: usedModel, provider, blob, durationMs })
    await db.usageEvent.create({
      data: {
        module: "hf",
        description: `IA VIDÉO · ${HF_VIDEO_MODELS.find((m) => m.id === usedModel)?.label ?? usedModel} · ${prompt.slice(0, 60)}`,
        credits: 20,
      },
    })

    return NextResponse.json({
      id: asset.id,
      type: "video",
      prompt,
      model: usedModel,
      provider,
      mime: asset.mime,
      bytes: asset.bytes,
      durationMs,
    })
  } catch (error) {
    console.error("[api/hf/video POST]", error)
    const message = error instanceof Error ? error.message : "Le Laboratoire VIDÉO est momentanément éteint."
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
