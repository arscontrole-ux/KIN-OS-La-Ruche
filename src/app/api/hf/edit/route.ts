// KINŌ OS · NŒUD HF — IA ÉDITION (image + prompt → image retravaillée)
import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { hfImageEdit, saveHfAsset, HF_EDIT_MODELS } from "@/lib/kino/hf"

export const dynamic = "force-dynamic"
export const maxDuration = 300

const MAX_INPUT_BYTES = 8 * 1024 * 1024 // 8 Mo

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : ""
    const dataUrl = typeof body?.image === "string" ? body.image : ""
    const model = typeof body?.model === "string" && HF_EDIT_MODELS.some((m) => m.id === body.model) ? body.model : undefined

    if (!prompt) {
      return NextResponse.json({ error: "Prompt d'édition vide — dites ce que l'atelier doit transformer." }, { status: 400 })
    }
    const match = dataUrl.match(/^data:(image\/(?:png|jpe?g|webp));base64,([A-Za-z0-9+/=]+)$/)
    if (!match) {
      return NextResponse.json({ error: "Image source manquante ou invalide (PNG/JPG/WebP)." }, { status: 400 })
    }
    const mime = match[1] === "image/jpg" ? "image/jpeg" : match[1]
    const buffer = Buffer.from(match[2], "base64")
    if (buffer.length === 0) return NextResponse.json({ error: "Image source vide." }, { status: 400 })
    if (buffer.length > MAX_INPUT_BYTES) {
      return NextResponse.json({ error: "Image source trop lourde (max 8 Mo) — compressez-la d'abord." }, { status: 400 })
    }

    const t0 = Date.now()
    const inputBlob = new Blob([new Uint8Array(buffer)], { type: mime })
    const { blob, model: usedModel, provider } = await hfImageEdit({ image: inputBlob, prompt, model })
    const durationMs = Date.now() - t0

    const asset = await saveHfAsset({ type: "edition", prompt, model: usedModel, provider, blob, durationMs })
    await db.usageEvent.create({
      data: {
        module: "hf",
        description: `IA ÉDITION · ${HF_EDIT_MODELS.find((m) => m.id === usedModel)?.label ?? usedModel} · ${prompt.slice(0, 60)}`,
        credits: 4,
      },
    })

    return NextResponse.json({
      id: asset.id,
      type: "edition",
      prompt,
      model: usedModel,
      provider,
      mime: asset.mime,
      bytes: asset.bytes,
      durationMs,
    })
  } catch (error) {
    console.error("[api/hf/edit POST]", error)
    const message = error instanceof Error ? error.message : "L'Atelier d'édition est momentanément fermé."
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
