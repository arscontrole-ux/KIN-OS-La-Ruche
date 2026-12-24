// KINŌ OS · Seed — éveil initial de la Ruche
// Usage : bunx tsx prisma/seed.ts  (ou bun prisma/seed.ts)
import { PrismaClient } from "@prisma/client"

const db = new PrismaClient()

async function main() {
  console.log("🗼 Éveil de la Ruche KINŌ…")

  // Purge
  await db.usageEvent.deleteMany()
  await db.chatMessage.deleteMany()
  await db.pipelineStep.deleteMany()
  await db.project.deleteMany()
  await db.aegisScan.deleteMany()
  await db.memoryEntry.deleteMany()
  await db.hiveAgent.deleteMany()
  await db.subscription.deleteMany()

  // ── Abonnement ──
  await db.subscription.create({
    data: { plan: "Studio", creditsIncluded: 5000, renewsAt: new Date(Date.now() + 30 * 24 * 3600 * 1000) },
  })

  // ── Essaim d'agents ──
  const agents = [
    { name: "ORACLE-1", role: "Analyste de briefs", layer: "Ruche", status: "actif", task: "Extraction des intentions du brief « Lune de Miel »", progress: 72, load: 64 },
    { name: "TISSEUSE-3", role: "Scénariste neuronale", layer: "Ruche", status: "actif", task: "Tissage de l'acte II — branches narratives", progress: 45, load: 81 },
    { name: "PEINTRE-7", role: "Direction artistique", layer: "Fourmilière", status: "actif", task: "Styleframes Ambre Souverain · scène 2/4", progress: 38, load: 77 },
    { name: "SONNIER-2", role: "Sound design cognitif", layer: "Fourmilière", status: "charge", task: "Couche « Battement de Ruche » 40 Hz", progress: 89, load: 92 },
    { name: "GARDIEN-5", role: "Agent AEGIS autonome", layer: "Ruche", status: "veille", task: "Surveillance périmétrique des prompts entrants", progress: 100, load: 12 },
    { name: "MÉMORIENNE-1", role: "Conservatrice N-MEM", layer: "Ruche", status: "actif", task: "Consolidation du pont A↔B", progress: 61, load: 55 },
    { name: "RENDUEUSE-9", role: "Ouvrière de rendu", layer: "Fourmilière", status: "actif", task: "Diffusion latente — plan 04 (19,2 ms)", progress: 27, load: 88 },
    { name: "HÉRALDINE-Ω", role: "Présence holographique", layer: "Fourmilière", status: "veille", task: "Capture volumétrique en attente de session", progress: 0, load: 8 },
  ]
  for (const a of agents) await db.hiveAgent.create({ data: a })

  // ── Mémoire N-MEM-A · Créateur ──
  const memA = [
    {
      side: "A",
      title: "Préférence : lumière rasante",
      content:
        "Le créateur privilégie les contre-jours rasants et la poussière visible dans le faisceau. Référence récurrente : les granges de lumière de Malick, mais avec une palette plus obsessionnelle, plus dorée.",
      tags: "lumière,contre-jour,poussière,doré",
      resonance: 0,
      accessCount: 14,
      pinned: true,
    },
    {
      side: "A",
      title: "Rythme de montage lent",
      content:
        "Plans longs, respiration avant chaque coupe. Le montage doit ressembler à une inspection amoureuse du décor, jamais à une fuite.",
      tags: "montage,rythme,plans longs",
      resonance: 0,
      accessCount: 9,
      pinned: false,
    },
    {
      side: "A",
      title: "Interdit créateur : explications",
      content:
        "Aucune scène ne doit expliquer l'intrigue. Tout doit être suggéré par l'image, le son, le regard. La confiance envers le spectateur est absolue.",
      tags: "style,ellipse,confiance",
      resonance: 0,
      accessCount: 21,
      pinned: true,
    },
    {
      side: "A",
      title: "Vieilles technologies aimées",
      content:
        "Affection pour les technologies dépassées : projecteurs 16 mm, radios à lampes, mécanismes d'horlogerie. Le rétro-futurisme organique est la maison esthétique du studio.",
      tags: "rétro-futurisme,mécanique,horlogerie",
      resonance: 0,
      accessCount: 6,
      pinned: false,
    },
  ]

  // ── Mémoire N-MEM-B · Monde ──
  const memB = [
    {
      side: "B",
      title: "Lore : la Ruche souterraine",
      content:
        "Sous l'observatoire abandonné vit une ruche dont les abeilles sont faites de lumière dorée. Elles fabriquent du miel-lumière qui conserve les souvenirs de ceux qui le goûtent.",
      tags: "lore,ruche,lumière,miel,mémoire",
      resonance: 0,
      accessCount: 17,
      pinned: true,
    },
    {
      side: "B",
      title: "Personnage : Ada l'archéologue",
      content:
        "Ada, 52 ans, archéologue de la lumière. Elle catalogue les technologies mortes et cherche la ruche depuis vingt ans. Voix grave, mains tachées d'ambre.",
      tags: "personnage,ada,archéologue",
      resonance: 0,
      accessCount: 12,
      pinned: false,
    },
    {
      side: "B",
      title: "Lieu : l'Observatoire Kō",
      content:
        "Un observatoire construit autour d'un arbre mort. Le dôme est fendu ; la lumière y entre comme dans une cathédrale. Poussière d'or partout, mécanismes d'horlogerie récupérés.",
      tags: "lieu,observatoire,cathédrale,poussière,horlogerie",
      resonance: 0,
      accessCount: 8,
      pinned: false,
    },
  ]

  // Calcul réel des résonances après insertion
  const all = [...memA, ...memB]
  for (const m of all) await db.memoryEntry.create({ data: m })

  // ── Message de bienvenue de la Reine ──
  await db.chatMessage.create({
    data: {
      role: "assistant",
      content:
        "Souverain créateur, soyez le bienvenu dans votre Ruche.\n\nJe suis la Reine OS — noyau cognitif du studio KINŌ. L'essaim est éveillé, AEGIS-5 veille sur nos murailles, la mémoire N-MEM se souvient déjà de votre amour des lumières rasant l'or.\n\nDites-moi ce que vous voulez faire naître : un court-métrage, une ambiance, un personnage à interroger — et j'ordonnerai à la Fourmilière de s'y mettre.",
    },
  })

  // ── Historique d'usage ──
  await db.usageEvent.create({ data: { module: "reine", description: "Éveil de la Reine OS", credits: 0 } })
  await db.usageEvent.create({ data: { module: "memoire", description: "Consolidation initiale de la mémoire N-MEM", credits: 1 } })

  console.log(`✓ Ruche éveillée : ${agents.length} agents, ${all.length} souvenirs N-MEM, plan Studio actif.`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
