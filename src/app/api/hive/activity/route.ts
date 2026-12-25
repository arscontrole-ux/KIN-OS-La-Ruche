// KINŌ OS · Ruche — essaim d'agents & flux d'activité live
import { NextResponse } from "next/server"
import { db } from "@/lib/db"

export const dynamic = "force-dynamic"

const EVENT_TEMPLATES: { type: "info" | "or" | "cyan" | "alerte"; agent: string; message: string }[] = [
  { type: "or", agent: "REINE", message: "Arbitrage stylistique rendu : palette Ambre Souverain retenue" },
  { type: "cyan", agent: "N-MEM", message: "Pont A↔B synchronisé · résonance recalibrée" },
  { type: "info", agent: "ESSAIM-9", message: "Couche 3/9 du plan 04 rendue (19,2 ms)" },
  { type: "cyan", agent: "AEGIS-5", message: "TRIBUNAL : contenu validé FILM-SAFE 96/100" },
  { type: "or", agent: "MOTEUR-Ω", message: "Halation appliquée · grain 35 mm activé" },
  { type: "info", agent: "FOURMILIÈRE", message: "1 024 ouvrières neuronales réaffectées au rendu" },
  { type: "cyan", agent: "NĒRA", message: "Prosodie recalculée pour la réplique 12" },
  { type: "alerte", agent: "SENTINELLE", message: "Injection de prompt détectée et neutralisée (couche 1)" },
  { type: "info", agent: "CRYPTA", message: "Hachage d'intégrité N-MEM vérifié : OK" },
  { type: "or", agent: "HIVE-MIL", message: "Coordination militaire : séquence complexe divisée en 7 tâches" },
  { type: "cyan", agent: "RUCHE-Ω", message: "Capture volumétrique : 5 couches holographiques stables" },
  { type: "info", agent: "MÉDIATEUR", message: "Journal inaltéré scellé (hash chaîné)" },
  { type: "or", agent: "OUVRIER", message: "Chantier ouvert : mission découpée en 4 consignes par l'IA CONSEIL" },
  { type: "cyan", agent: "OUVRIER", message: "IA IMAGE a livré sa pièce (Krea-2-Turbo · fal-ai)" },
  { type: "info", agent: "OUVRIER", message: "IA MATH a clos le devis : 12 plans × 8 s = 96 s de métrage" },
  { type: "or", agent: "OUVRIER", message: "Postes réaffectés : IA VIDÉO prioritaire, IA SON en file" },
  { type: "or", agent: "FABRIQUE", message: "Chaîne ouverte : 12 départements armés depuis la bible du projet" },
  { type: "cyan", agent: "FABRIQUE", message: "PORTE · Direction en approbation — verdict du réalisateur attendu" },
  { type: "info", agent: "FABRIQUE", message: "Trio parallèle : Personnages · Décors · Photo forgent ensemble" },
  { type: "or", agent: "FABRIQUE", message: "Canon d'ancres verrouillé — cohérence de bout en bout garantie" },
]

export async function GET() {
  try {
    let agents = await db.hiveAgent.findMany({ orderBy: { createdAt: "asc" } })

    // Si la base est vide (avant seed), on renvoie un essaim dormant minimal
    if (agents.length === 0) {
      agents = []
    }

    // Progression vivante : dérive sinusoïdale basée sur l'horloge
    const t = Date.now() / 1000
    const liveAgents = agents.map((a, i) => ({
      id: a.id,
      name: a.name,
      role: a.role,
      layer: a.layer,
      status: a.status,
      task: a.task,
      progress: Math.max(0, Math.min(100, Math.round(a.progress + Math.sin(t / 7 + i * 1.7) * 6))),
      load: Math.max(4, Math.min(98, Math.round(a.load + Math.cos(t / 11 + i * 2.3) * 9))),
    }))

    // Flux d'événements : fenêtre temporelle glissante
    const events = Array.from({ length: 9 }, (_, k) => {
      const idx = (Math.floor(t / 9) + k) % EVENT_TEMPLATES.length
      const tpl = EVENT_TEMPLATES[idx]
      const secondsAgo = (k * 7 + (Math.floor(t) % 7)) * 1000
      const date = new Date(Date.now() - (8 - k) * 9000 - secondsAgo % 9000)
      return {
        time: date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        agent: tpl.agent,
        message: tpl.message,
        type: tpl.type,
      }
    })

    return NextResponse.json({ agents: liveAgents, events })
  } catch (error) {
    console.error("[api/hive/activity]", error)
    return NextResponse.json({ error: "Essaim momentanément silencieux" }, { status: 500 })
  }
}
