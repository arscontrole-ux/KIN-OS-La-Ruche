// KINŌ OS · LA FABRIQUE — ouverture et lecture de chaînes de fabrication
// GET  (sans id)  : les 8 dernières chaînes (résumé, sans artefacts lourds)
// GET  (?id=)     : une chaîne complète avec les 12 nœuds et leurs artefacts
// POST            : nouvelle chaîne — titre + brief créateur
import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { freshNodeStates, type FabriqueNodeState } from "@/lib/kino/fabrique"

export const dynamic = "force-dynamic"

function parseNodes(raw: string): FabriqueNodeState[] {
  try {
    const parsed = JSON.parse(raw) as FabriqueNodeState[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id")

    if (id) {
      const scene = await db.fabriqueScene.findUnique({ where: { id } })
      if (!scene) {
        return NextResponse.json({ error: "Chaîne introuvable — elle a peut-être purgée." }, { status: 404 })
      }
      return NextResponse.json({
        id: scene.id,
        title: scene.title,
        brief: scene.brief,
        status: scene.status,
        nodes: parseNodes(scene.nodes),
        createdAt: scene.createdAt,
        updatedAt: scene.updatedAt,
      })
    }

    const scenes = await db.fabriqueScene.findMany({
      orderBy: { updatedAt: "desc" },
      take: 8,
    })
    return NextResponse.json({
      scenes: scenes.map((s) => {
        const nodes = parseNodes(s.nodes)
        return {
          id: s.id,
          title: s.title,
          status: s.status,
          delivered: nodes.filter((n) => n.status === "livré").length,
          total: nodes.length,
          updatedAt: s.updatedAt,
        }
      }),
    })
  } catch (error) {
    console.error("[api/fabrique/scene GET]", error)
    return NextResponse.json({ error: "La Fabrique n'a pas pu relire ses chaînes." }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const title = typeof body?.title === "string" ? body.title.trim() : ""
    const brief = typeof body?.brief === "string" ? body.brief.trim() : ""

    if (!title) {
      return NextResponse.json({ error: "Titre vide — la chaîne a besoin d'un nom de film." }, { status: 400 })
    }
    if (!brief) {
      return NextResponse.json({ error: "Brief vide — nourrissez la chaîne avec une intention de film." }, { status: 400 })
    }
    if (brief.length > 2000) {
      return NextResponse.json({ error: "Brief trop long (2000 caractères maximum)." }, { status: 400 })
    }

    const scene = await db.fabriqueScene.create({
      data: {
        title: title.slice(0, 120),
        brief: brief.slice(0, 2000),
        nodes: JSON.stringify(freshNodeStates()),
        status: "en chaîne",
      },
    })
    await db.usageEvent.create({
      data: {
        module: "fabrique",
        description: `Chaîne ouverte · « ${title.slice(0, 50)} » · 12 départements armés`,
        credits: 1,
      },
    })

    return NextResponse.json({
      id: scene.id,
      title: scene.title,
      brief: scene.brief,
      status: scene.status,
      nodes: freshNodeStates(),
      createdAt: scene.createdAt,
      updatedAt: scene.updatedAt,
    })
  } catch (error) {
    console.error("[api/fabrique/scene POST]", error)
    return NextResponse.json({ error: "La Fabrique n'a pas pu ouvrir la chaîne." }, { status: 500 })
  }
}
