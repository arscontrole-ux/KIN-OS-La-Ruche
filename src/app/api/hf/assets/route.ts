// KINŌ OS · NŒUD HF — galerie des générations (filtre par type)
import { NextRequest, NextResponse } from "next/server"
import { listHfAssets } from "@/lib/kino/hf"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  try {
    const type = req.nextUrl.searchParams.get("type") ?? undefined
    const valid = ["image", "edition", "video", "audio"]
    const rows = await listHfAssets(type && valid.includes(type) ? type : undefined, 60)
    return NextResponse.json({
      assets: rows.map((a) => ({
        id: a.id,
        type: a.type,
        prompt: a.prompt,
        model: a.model,
        provider: a.provider,
        mime: a.mime,
        bytes: a.bytes,
        durationMs: a.durationMs,
        createdAt: a.createdAt.toISOString(),
      })),
    })
  } catch (error) {
    console.error("[api/hf/assets GET]", error)
    return NextResponse.json({ error: "Galerie HF indisponible" }, { status: 500 })
  }
}
