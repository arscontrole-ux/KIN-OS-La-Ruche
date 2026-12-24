## KINŌ OS · La Ruche — https://github.com/arscontrole-ux/KIN-OS-La-Ruche
> Système d'exploitation cognitif pour studio cinéma — 14 modules, une Reine, un essaim d'agents.

KINŌ OS transforme un brief en film. Une ruche cognitive couvre toute la chaîne de
production — scénario, direction, personnages, décors, photographie, storyboard,
découpage, prompts, son, montage — avec dispatch parallèle vers les noyaux génératifs
(images, vidéo, voix) et une mémoire fédérée qui se souvient du réalisateur.

Tout l'OS vit dans une console unique (`/`), en français, autour d'une métaphore
d'essaim : la Reine commande, les ouvrières tissent, AEGIS veille, la mémoire grave.

## Architecture

- **Next.js 16** (App Router) · **TypeScript 5** · **Tailwind CSS 4** + shadcn/ui (style New York)
- **Prisma + SQLite** — 13 modèles : projets, pipeline, mémoire N-MEM, Aegis, ruche, SaaS, Toile…
- **z-ai-web-dev-sdk** (serveur uniquement) — LLM, TTS, ASR, vision, génération d'images
- **HF Router** (`fal-ai` · `wavespeed`) — générations images / vidéo / édition / audio
- **NVIDIA NIM** — noyaux cognitifs de raisonnement (Nemotron, DeepSeek-R1, Llama…)
- **NEUROFORG** — gestion du LM Studio maison (modèles locaux)
- **Mini-service `hive-pulse`** (Bun + socket.io) — battement temps réel de la ruche

## Les 14 modules

| Module | Rôle |
|---|---|
| **Commandement** | Salle de commandement — vue système live |
| **Reine OS** | Console souveraine : conversation multi-noyaux, clés, streaming |
| **Studio Film** | Pipeline film : brief → scénario → scènes → rendus |
| **NŒUD HF · Conseil des IA** | Générations images, vidéo, édition, audio — persistées en réserve |
| **NEUROFORG · LM Studio maison** | Catalogue et connexion des modèles locaux |
| **OUVRIER · Atelier** | Chantiers du chef d'atelier — 4 postes : image, vidéo, son, math |
| **FABRIQUE · Chaîne cinéma** | 12 nœuds-départements : bible → scénario → direction → canon → prompts → son |
| **LA TOILE · Vidéo araignée** | 12 ouvrières T2I / T2V / I2V — tissage parallèle, tableau araignée SVG |
| **Ruche** | Essaim d'agents en activité temps réel |
| **AEGIS-5** | Pare-feu cognitif — analyse des prompts en couches |
| **Mémoire N-MEM** | Mémoire fédérée Créateur ↔ Monde (pont A/B, résonances) |
| **Hologramme Ω** | HÉRALDINE-Ω — présence vocale, écoute et parole |
| **MONOLITH** | Noyau système — télémétrie & feuille de route |
| **Abonnement** | SaaS : Découverte 0 € · Pro 29 € · Studio 99 € · Souverain sur devis |

## Installation

```bash
bun install            # installe les dépendances (régénère bun.lock)
cp .env.example .env   # renseigner DATABASE_URL, HF_TOKEN, NVIDIA_API_KEY
bun run db:push        # crée la base SQLite (db/custom.db)
bunx tsx prisma/seed.ts # éveil initial de la Ruche (agents, mémoire, Reine)
bun run dev            # démarre sur le port 3000
```

## Arborescence essentielle

```
prisma/schema.prisma     # le système nerveux (13 modèles)
src/app/page.tsx         # registre des modules — la console unique
src/app/api/             # routes API (reine, hf, toile, fabrique, aegis, mémoire…)
src/components/kino/     # les 14 modules + vues NEUROFORG
src/lib/kino/            # moteurs : cores (noyaux), hf, toile, fabrique, lms, oracle…
mini-services/hive-pulse/ # battement temps réel (Bun + socket.io)
db/seed-*.js            # seeds de démonstration par module
```

## Notes

- Le fichier `bun.lock` n'est pas versionné : `bun install` le régénère.
- Les données binaires (base SQLite, caches de modèles, médias générés) ne sont pas
  versionnées — voir `.gitignore`.
- Développé en français, dans l'esprit : *la Reine commande, la ruche produit.*

## Licence

Voir [LICENSE](LICENSE).
