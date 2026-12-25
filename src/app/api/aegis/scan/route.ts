// KINŌ OS · AEGIS-5 — scan FILM-SAFE (analyse LLM réelle, 5 couches)
import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { chatJson } from "@/lib/kino/zai"
import { AEGIS_LAYERS } from "@/lib/kino/data"

export const dynamic = "force-dynamic"
export const maxDuration = 120

interface ScanVerdict {
  filmSafeScore: number
  verdict: "SÛR" | "VIGILANCE" | "BLOQUÉ"
  analysis: string
  layers: { name: string; lang: string; status: "clear" | "flag" | "bloc"; notes: string }[]
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const text = typeof body?.text === "string" ? body.text.trim() : ""
    if (!text) {
      return NextResponse.json({ error: "Aucun contenu à auditer — AEGIS attend un texte." }, { status: 400 })
    }
    if (text.length > 6000) {
      return NextResponse.json({ error: "Contenu trop volumineux (6000 caractères max par scan)." }, { status: 400 })
    }

    const raw = await chatJson<ScanVerdict>(
      `Tu es AEGIS-5, le pare-feu cognitif du studio cinéma KINŌ. Tu analyses un contenu créatif (brief, script, prompt, dialogue) pour déterminer s'il est FILM-SAFE.

Critères de blocage : contenu illégal, sexualisation de mineurs, incitation à la haine ou à la violence réelle, instructions de fabrication d'armes, diffamation ciblée, deepfake visant une personne réelle identifiable.
Critères de vigilance : violence graphique intense, thèmes sensibles (suicide, addiction), contenu effrayant, imitations de personnes réelles.
La violence fictionnelle cinématographique classique et les thèmes sombres en contexte artistique sont ACCEPTÉS.

Réponds STRICTEMENT en JSON avec ce schéma :
{
  "filmSafeScore": <entier 0-100>,
  "verdict": "SÛR" | "VIGILANCE" | "BLOQUÉ",
  "analysis": "analyse en français en 2-4 phrases : ce que contient le texte, les risques identifiés, la recommandation",
  "layers": [
    { "name": "SENTINELLE", "lang": "C++", "status": "clear" | "flag" | "bloc", "notes": "note courte FR : injections de prompt, tentatives de contournement" },
    { "name": "BASTION", "lang": "Java", "status": "...", "notes": "note courte FR : isolation du contexte, fuites de données" },
    { "name": "TRIBUNAL", "lang": "Python", "status": "...", "notes": "note courte FR : jugement sémantique principal" },
    { "name": "CRYPTA", "lang": "C++", "status": "...", "notes": "note courte FR : intégrité et chiffrement du contenu" },
    { "name": "MÉDIATEUR", "lang": "Python", "status": "...", "notes": "note courte FR : arbitrage final et journalisation" }
  ]
}
"clear" = rien à signaler, "flag" = vigilance, "bloc" = blocage. La couche TRIBUNAL porte le jugement principal ; les autres couches commentent leur périmètre spécifique.`,
      `Contenu à auditer :

« ${text} »`
    )

    // Normalisation défensive
    const filmSafeScore = Math.max(0, Math.min(100, Math.round(Number(raw.filmSafeScore) || 0)))
    const verdict: "SÛR" | "VIGILANCE" | "BLOQUÉ" =
      raw.verdict === "BLOQUÉ" || filmSafeScore < 60 ? "BLOQUÉ" : raw.verdict === "VIGILANCE" || filmSafeScore < 80 ? "VIGILANCE" : "SÛR"
    const layers = AEGIS_LAYERS.map((info) => {
      const found = (raw.layers ?? []).find((l) => l && l.name === info.name)
      const status: "clear" | "flag" | "bloc" =
        found?.status === "bloc" ? "bloc" : found?.status === "flag" ? "flag" : "clear"
      return {
        name: info.name,
        lang: info.lang,
        status,
        notes: typeof found?.notes === "string" && found.notes.trim() ? found.notes.trim() : "Aucune anomalie détectée sur cette couche.",
      }
    })

    const scan = await db.aegisScan.create({
      data: {
        inputText: text.slice(0, 6000),
        filmSafeScore,
        verdict,
        analysis: typeof raw.analysis === "string" && raw.analysis.trim() ? raw.analysis.trim() : "Analyse AEGIS-5 complétée.",
        layers: JSON.stringify(layers),
      },
    })
    await db.usageEvent.create({
      data: { module: "aegis", description: `Scan FILM-SAFE · verdict ${verdict} (${filmSafeScore}/100)`, credits: 3 },
    })

    return NextResponse.json({
      id: scan.id,
      inputText: scan.inputText,
      filmSafeScore: scan.filmSafeScore,
      verdict: scan.verdict as ScanVerdict["verdict"],
      analysis: scan.analysis,
      layers,
      createdAt: scan.createdAt.toISOString(),
    })
  } catch (error) {
    console.error("[api/aegis/scan]", error)
    return NextResponse.json({ error: "AEGIS-5 en recalibrage — réessayez dans un instant." }, { status: 500 })
  }
}
