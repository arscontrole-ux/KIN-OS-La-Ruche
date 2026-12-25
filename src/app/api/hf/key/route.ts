// KINŌ OS · Clé Hugging Face — connexion / déconnexion (validée par whoami réel)
// Le token n'est conservé QUE si huggingface.co l'accepte.
import { NextRequest, NextResponse } from "next/server"
import { isValidHfKey, maskHfKey, pingHf, removeHfKey, saveHfKey } from "@/lib/kino/hf"
import { db } from "@/lib/db"

export const dynamic = "force-dynamic"
export const maxDuration = 60

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const key = typeof body?.key === "string" ? body.key.trim() : ""

    if (!isValidHfKey(key)) {
      return NextResponse.json(
        { error: "Format invalide — un token HF commence par hf_ et fait plus de 20 caractères (hf.co/settings/tokens)." },
        { status: 400 }
      )
    }

    // Whoami réel avant d'accepter la clé : Hugging Face doit la reconnaître
    let ping
    try {
      ping = await pingHf(key)
    } catch (e) {
      return NextResponse.json(
        {
          error:
            e instanceof Error
              ? `Token refusé par Hugging Face — ${e.message}`
              : "Token refusé par Hugging Face — vérifiez sa validité sur hf.co/settings/tokens.",
        },
        { status: 401 }
      )
    }

    await saveHfKey(key)
    await db.setting.upsert({
      where: { key: "hf_username" },
      update: { value: ping.username },
      create: { key: "hf_username", value: ping.username },
    })
    await db.usageEvent.create({
      data: {
        module: "hf",
        description: `NŒUD HF connecté (${ping.username} · ${maskHfKey(key)}) · whoami ${ping.latencyMs} ms`,
        credits: 0,
      },
    })

    return NextResponse.json({
      ok: true,
      maskedKey: maskHfKey(key),
      username: ping.username,
      latencyMs: ping.latencyMs,
    })
  } catch (error) {
    console.error("[api/hf/key POST]", error)
    return NextResponse.json({ error: "Connexion du NŒUD HF impossible" }, { status: 500 })
  }
}

export async function DELETE() {
  try {
    await removeHfKey()
    await db.setting.deleteMany({ where: { key: "hf_username" } })
    await db.usageEvent.create({ data: { module: "hf", description: "NŒUD HF déconnecté", credits: 0 } })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("[api/hf/key DELETE]", error)
    return NextResponse.json({ error: "Déconnexion impossible" }, { status: 500 })
  }
}
