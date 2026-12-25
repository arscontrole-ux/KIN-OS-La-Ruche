// KINŌ OS · NŒUD HF — service binaire d'une génération (image/vidéo/audio)
// Support Range pour le lecteur <video>.
import { NextRequest, NextResponse } from "next/server"
import { deleteHfAsset, readHfAsset } from "@/lib/kino/hf"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id") ?? ""
    if (!/^[a-z0-9-]{8,64}$/.test(id)) {
      return NextResponse.json({ error: "Identifiant d'actif invalide" }, { status: 400 })
    }
    const asset = await readHfAsset(id)
    if (!asset) {
      return NextResponse.json({ error: "Actif introuvable" }, { status: 404 })
    }

    const total = asset.buffer.length
    const range = req.headers.get("range")

    // Partial content (lecteur vidéo : seek + streaming)
    if (range) {
      const match = range.match(/bytes=(\d*)-(\d*)/)
      if (match) {
        const start = match[1] ? parseInt(match[1], 10) : 0
        const end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1
        if (start <= end && start < total) {
          const chunk = asset.buffer.subarray(start, end + 1)
          return new NextResponse(new Uint8Array(chunk), {
            status: 206,
            headers: {
              "Content-Type": asset.mime,
              "Content-Length": String(chunk.length),
              "Content-Range": `bytes ${start}-${end}/${total}`,
              "Accept-Ranges": "bytes",
              "Cache-Control": "public, max-age=31536000, immutable",
            },
          })
        }
      }
    }

    return new NextResponse(new Uint8Array(asset.buffer), {
      status: 200,
      headers: {
        "Content-Type": asset.mime,
        "Content-Length": String(total),
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    })
  } catch (error) {
    console.error("[api/hf/asset GET]", error)
    return NextResponse.json({ error: "Lecture de l'actif impossible" }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id") ?? ""
    if (!/^[a-z0-9-]{8,64}$/.test(id)) {
      return NextResponse.json({ error: "Identifiant d'actif invalide" }, { status: 400 })
    }
    const ok = await deleteHfAsset(id)
    if (!ok) return NextResponse.json({ error: "Actif introuvable" }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("[api/hf/asset DELETE]", error)
    return NextResponse.json({ error: "Suppression impossible" }, { status: 500 })
  }
}
