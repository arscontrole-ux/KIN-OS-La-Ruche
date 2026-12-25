// KINŌ OS · Historique des scans AEGIS-5
import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { AEGIS_LAYERS } from "@/lib/kino/data"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const scans = await db.aegisScan.findMany({ orderBy: { createdAt: "desc" }, take: 20 })
    return NextResponse.json({
      scans: scans.map((s) => {
        let layers: { name: string; lang: string; status: "clear" | "flag" | "bloc"; notes: string }[] = []
        try {
          layers = JSON.parse(s.layers)
        } catch {
          layers = AEGIS_LAYERS.map((l) => ({ name: l.name, lang: l.lang, status: "clear" as const, notes: "—" }))
        }
        return {
          id: s.id,
          inputText: s.inputText,
          filmSafeScore: s.filmSafeScore,
          verdict: s.verdict as "SÛR" | "VIGILANCE" | "BLOQUÉ",
          analysis: s.analysis,
          layers,
          createdAt: s.createdAt.toISOString(),
        }
      }),
    })
  } catch (error) {
    console.error("[api/aegis/scans]", error)
    return NextResponse.json({ error: "Journal AEGIS injoignable" }, { status: 500 })
  }
}
