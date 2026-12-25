// KINŌ OS · Noyaux cognitifs — état des providers (Z.ai + NVIDIA NIM + LM Studio)
import { NextResponse } from "next/server"
import { listCores, NVIDIA_MODELS } from "@/lib/kino/cores"
import { LMS_CLOUD_MODELS, LMS_LOCAL_RESERVE } from "@/lib/kino/lms"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const state = await listCores()
    return NextResponse.json({
      cores: state.cores,
      nvidia: state.nvidia,
      lms: state.lms,
      models: NVIDIA_MODELS,
      lmsModels: LMS_CLOUD_MODELS,
      lmsReserve: LMS_LOCAL_RESERVE,
    })
  } catch (error) {
    console.error("[api/cores]", error)
    return NextResponse.json({ error: "Noyaux cognitifs injoignables" }, { status: 500 })
  }
}
