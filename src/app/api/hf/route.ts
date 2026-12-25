// KINŌ OS · NŒUD HF — état + catalogue du Conseil des IA
import { NextResponse } from "next/server"
import {
  getHfStatus,
  HF_EDIT_MODELS,
  HF_IMAGE_MODELS,
  HF_LLM_MODELS,
  HF_TTS_MODELS,
  HF_VIDEO_MODELS,
} from "@/lib/kino/hf"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const status = await getHfStatus()
    return NextResponse.json({
      ...status,
      llm: HF_LLM_MODELS,
      image: HF_IMAGE_MODELS,
      edit: HF_EDIT_MODELS,
      video: HF_VIDEO_MODELS,
      tts: HF_TTS_MODELS,
    })
  } catch (error) {
    console.error("[api/hf GET]", error)
    return NextResponse.json({ error: "État du NŒUD HF indisponible" }, { status: 500 })
  }
}
