// KINŌ OS · NŒUD HF — IA IMAGE (texte → image, fal-ai / replicate)
import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { hfTextToImage, saveHfAsset, HF_IMAGE_MODELS } from "@/lib/kino/hf"

export const dynamic = "force-dynamic"
export const maxDuration = 300

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : ""
    const model = typeof body?.model === "string" && HF_IMAGE_MODELS.some((m) => m.id === body.model) ? body.model : undefined
    const aspect = ["1:1", "16:9", "9:16"].includes(body?.aspect) ? (body.aspect as "1:1" | "16:9" | "9:16") : undefined

    if (!prompt) {
      return NextResponse.json({ error: "Prompt vide — la Forge a besoin d'une vision." }, { status: 400 })
    }

    const t0 = Date.now()
    const { blob, model: usedModel, provider } = await hfTextToImage({ prompt, model, aspect })
    const durationMs = Date.now() - t0

    const asset = await saveHfAsset({ type: "image", prompt, model: usedModel, provider, blob, durationMs })
    await db.usageEvent.create({
      data: {
        module: "hf",
        description: `IA IMAGE · ${HF_IMAGE_MODELS.find((m) => m.id === usedModel)?.label ?? usedModel} · ${prompt.slice(0, 60)}`,
        credits: 4,
      },
    })

    return NextResponse.json({
      id: asset.id,
      type: "image",
      prompt,
      model: usedModel,
      provider,
      mime: asset.mime,
      bytes: asset.bytes,
      durationMs,
    })
  } catch (error) {
    console.error("[api/hf/image POST]", error)
    const message = error instanceof Error ? error.message : "La Forge IMAGE est momentanément éteinte."
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
