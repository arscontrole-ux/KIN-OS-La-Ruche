// KINŌ OS · LA FABRIQUE — verdict humain sur une porte
// POST {sceneId, nodeId, approved} :
//   true  → la porte s'ouvre, le nœud est «livré», l'aval se déverrouille
//   false → le créateur reprendra le travail (nœud «prêt», brouillon conservé)
import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { allDelivered, getNodeDef, reconcile, type FabriqueNodeState } from "@/lib/kino/fabrique"

export const dynamic = "force-dynamic"

function parseNodes(raw: string): FabriqueNodeState[] {
  try {
    const parsed = JSON.parse(raw) as FabriqueNodeState[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const sceneId = typeof body?.sceneId === "string" ? body.sceneId : ""
    const nodeId = typeof body?.nodeId === "string" ? body.nodeId : ""
    const approved = body?.approved === true

    if (!sceneId || !nodeId) {
      return NextResponse.json({ error: "Chaîne ou département manquant." }, { status: 400 })
    }

    const def = getNodeDef(nodeId)
    if (!def?.gate) {
      return NextResponse.json({ error: `${def?.label ?? nodeId} n'est pas une porte d'approbation.` }, { status: 400 })
    }

    const scene = await db.fabriqueScene.findUnique({ where: { id: sceneId } })
    if (!scene) {
      return NextResponse.json({ error: "Chaîne introuvable." }, { status: 404 })
    }

    const nodes = parseNodes(scene.nodes)
    const current = nodes.find((n) => n.id === nodeId)
    if (!current || current.status !== "approbation") {
      return NextResponse.json({ error: "Cette porte n'attend pas de verdict." }, { status: 409 })
    }

    const updated = reconcile(
      nodes.map((n) => (n.id === nodeId ? { ...n, status: approved ? ("livré" as const) : ("prêt" as const) } : n))
    )
    const done = allDelivered(updated)

    await db.fabriqueScene.update({
      where: { id: sceneId },
      data: { nodes: JSON.stringify(updated), status: done ? "livré" : "en chaîne" },
    })
    await db.usageEvent.create({
      data: {
        module: "fabrique",
        description: `Porte ${approved ? "APPROUVÉE" : "RENVOYÉE en révision"} · ${def.label} · « ${scene.title.slice(0, 40)} »`,
        credits: 1,
      },
    })

    return NextResponse.json({
      sceneId,
      node: updated.find((n) => n.id === nodeId),
      nodes: updated,
      sceneStatus: done ? "livré" : "en chaîne",
      approved,
    })
  } catch (error) {
    console.error("[api/fabrique/approve POST]", error)
    return NextResponse.json({ error: "Le verdict n'a pas pu être scellé." }, { status: 500 })
  }
}
