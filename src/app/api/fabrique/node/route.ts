// KINŌ OS · LA FABRIQUE — forge d'un département
// POST {sceneId, nodeId} : le créateur du nœud travaille sur le dossier amont
// et livre son artefact. Les portes (direction · QC design) passent en
// «approbation» jusqu'à verdict humain.
// Les écritures fusionnent l'état frais en transaction : le trio parallèle
// (personnages · décors · photo) ne perd jamais un livrable.
import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getHfKey, hfChatComplete } from "@/lib/kino/hf"
import { allDelivered, buildContext, getNodeDef, isReady, reconcile, type FabriqueNodeState } from "@/lib/kino/fabrique"

export const dynamic = "force-dynamic"
export const maxDuration = 200

// Le forgeur de documents : Qwen3.8-27B OBLITERATED (pensée retirée) —
// tout le budget de tokens va au livrable, jamais au raisonnement.
const FORGE_MODEL = "OBLITERATUS/Qwen3.8-27B-OBLITERATED:featherless-ai"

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

    if (!sceneId || !nodeId) {
      return NextResponse.json({ error: "Chaîne ou département manquant." }, { status: 400 })
    }

    const def = getNodeDef(nodeId)
    if (!def) {
      return NextResponse.json({ error: `Département inconnu : ${nodeId}.` }, { status: 400 })
    }

    const scene = await db.fabriqueScene.findUnique({ where: { id: sceneId } })
    if (!scene) {
      return NextResponse.json({ error: "Chaîne introuvable." }, { status: 404 })
    }

    const nodes = parseNodes(scene.nodes)
    const current = nodes.find((n) => n.id === nodeId)
    if (!current) {
      return NextResponse.json({ error: "Le graphe de cette chaîne est corrompu." }, { status: 500 })
    }
    if (current.status === "en forge") {
      return NextResponse.json({ error: "Ce département forge déjà." }, { status: 409 })
    }
    if (current.status === "approbation") {
      return NextResponse.json({ error: "Porte en attente d'approbation humaine." }, { status: 409 })
    }
    if (!isReady(def, nodes)) {
      return NextResponse.json(
        { error: `Département verrouillé — amont non livré (${def.needs.join(", ")}).` },
        { status: 409 }
      )
    }

    // La forge exige le NŒUD HF (pas de repli : un document de production ne s'improvise pas)
    const key = await getHfKey()
    if (!key) {
      return NextResponse.json(
        { error: "NŒUD HF débranché — connectez la clé Hugging Face (module NŒUD HF ou OUVRIER)." },
        { status: 503 }
      )
    }

    // 1. Marquage «en forge» (fusion de l'état frais — trio parallèle sécurisé)
    const stamp = Date.now()
    const forging = await db.$transaction(async (tx) => {
      const fresh = await tx.fabriqueScene.findUnique({ where: { id: sceneId } })
      const base = fresh ? parseNodes(fresh.nodes) : nodes
      return reconcile(
        base.map((n) => (n.id === nodeId ? { ...n, status: "en forge" as const, error: undefined } : n))
      )
    })
    await db.fabriqueScene.update({
      where: { id: sceneId },
      data: { nodes: JSON.stringify(forging), status: "en chaîne" },
    })

    try {
      const { content } = await hfChatComplete({
        messages: [
          { role: "system", content: def.persona },
          { role: "user", content: buildContext(scene.title, scene.brief, def, nodes) },
        ],
        model: FORGE_MODEL,
        maxTokens: 3200,
        temperature: 0.55,
      })

      const artifact = content.trim()
      if (artifact.length < 80) {
        throw new Error("Le département a rendu un document trop maigre — relancez la forge.")
      }

      const status = def.gate ? "approbation" : "livré"
      const deliveredNode: FabriqueNodeState = {
        id: nodeId,
        status,
        artifact: artifact.slice(0, 20000),
        durationMs: Date.now() - stamp,
      }

      // 2. Fusion transactionnelle du livrable dans l'état frais
      const finalNodes = await db.$transaction(async (tx) => {
        const fresh = await tx.fabriqueScene.findUnique({ where: { id: sceneId } })
        const base = fresh ? parseNodes(fresh.nodes) : forging
        return reconcile(base.map((n) => (n.id === nodeId ? { ...n, ...deliveredNode } : n)))
      })
      const done = allDelivered(finalNodes)
      await db.fabriqueScene.update({
        where: { id: sceneId },
        data: { nodes: JSON.stringify(finalNodes), status: done ? "livré" : "en chaîne" },
      })
      await db.usageEvent.create({
        data: {
          module: "fabrique",
          description: `Département ${status === "approbation" ? "en porte" : "livré"} · ${def.owner} · ${def.label} · « ${scene.title.slice(0, 40)} »`,
          credits: 2,
        },
      })

      return NextResponse.json({
        sceneId,
        node: finalNodes.find((n) => n.id === nodeId),
        nodes: finalNodes,
        sceneStatus: done ? "livré" : "en chaîne",
      })
    } catch (error) {
      // Échec propre : le nœud redevient prêt, l'erreur est persistée
      const failed = await db.$transaction(async (tx) => {
        const fresh = await tx.fabriqueScene.findUnique({ where: { id: sceneId } })
        const base = fresh ? parseNodes(fresh.nodes) : forging
        return base.map((n) =>
          n.id === nodeId
            ? {
                ...n,
                status: "prêt" as const,
                error: error instanceof Error ? error.message.slice(0, 300) : "Forge interrompue.",
              }
            : n
        )
      })
      await db.fabriqueScene.update({ where: { id: sceneId }, data: { nodes: JSON.stringify(failed) } })
      const message = error instanceof Error ? error.message : "La forge du département a échoué."
      return NextResponse.json({ error: message }, { status: 502 })
    }
  } catch (error) {
    console.error("[api/fabrique/node POST]", error)
    return NextResponse.json({ error: "La Fabrique n'a pas pu forger ce département." }, { status: 500 })
  }
}
