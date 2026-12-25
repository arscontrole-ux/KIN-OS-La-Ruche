// KINŌ OS · Clé NVIDIA NIM — connexion / déconnexion (validée par ping réel)
// La clé n'est conservée QUE si le ping NVIDIA réussit.
import { NextRequest, NextResponse } from "next/server"
import { isValidNvidiaKey, maskNvidiaKey, pingNvidia, removeNvidiaKey, saveNvidiaKey } from "@/lib/kino/cores"
import { db } from "@/lib/db"

export const dynamic = "force-dynamic"
export const maxDuration = 120

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const key = typeof body?.key === "string" ? body.key.trim() : ""

    if (!isValidNvidiaKey(key)) {
      return NextResponse.json(
        { error: "Format invalide — une clé NVIDIA commence par nvapi- et fait plus de 20 caractères." },
        { status: 400 }
      )
    }

    // Ping réel avant d'accepter la clé : elle doit parler à NVIDIA
    let ping
    try {
      ping = await pingNvidia(key)
    } catch (e) {
      return NextResponse.json(
        {
          error:
            e instanceof Error
              ? `Clé refusée par NVIDIA — ${e.message}`
              : "Clé refusée par NVIDIA — vérifiez sa validité sur build.nvidia.com.",
        },
        { status: 401 }
      )
    }

    await saveNvidiaKey(key)
    await db.usageEvent.create({
      data: {
        module: "reine",
        description: `Noyau NVIDIA NIM connecté (${maskNvidiaKey(key)}) · ping ${ping.latencyMs} ms`,
        credits: 0,
      },
    })

    return NextResponse.json({
      ok: true,
      maskedKey: maskNvidiaKey(key),
      latencyMs: ping.latencyMs,
      model: ping.model,
    })
  } catch (error) {
    console.error("[api/cores/nvidia/key POST]", error)
    return NextResponse.json({ error: "Connexion du noyau NVIDIA impossible" }, { status: 500 })
  }
}

export async function DELETE() {
  try {
    await removeNvidiaKey()
    await db.usageEvent.create({
      data: { module: "reine", description: "Noyau NVIDIA NIM déconnecté", credits: 0 },
    })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("[api/cores/nvidia/key DELETE]", error)
    return NextResponse.json({ error: "Déconnexion impossible" }, { status: 500 })
  }
}
