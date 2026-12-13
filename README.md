# Kartu Takdir

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/yologie/roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/yologie/roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder in a three-floor Javanese temple tower. Rara, the
card dancer, climbs room by room — guardians, generals, a pasar, campfires,
treasure chests and strange events — building her deck one chosen card at a
time, until she faces the Raja Arca on the summit and takes his crown.

![Combat: a hand of cards, the energy orb, and guardians showing their intents](screenshots/1-combat.jpg)

## How to play

- **Map:** click a glowing room to enter it. The gold road behind you is the
  climb so far; the boss waits at the top of floor 3.
- **Combat:** you have 3 energy and draw 5 cards each turn. Click a card to
  play it (or press its number key); targeted cards then ask you to click a
  guardian. Every guardian shows its **intent** above its head — the exact
  damage, block, buff or curse coming next turn — so each turn is a plan.
- **Statuses:** Racun (poison) ticks through block, Lemah (weak) softens
  attacks, Rentan (vulnerable) amplifies them, Kuat (strength) and Lincah
  (dexterity) grow your numbers for the fight.
- **After a win:** choose 1 of 3 reward cards, or skip to keep the deck lean.
  Elites also drop a relic. The pasar sells cards and relics and removes a
  card; the api unggun heals you or upgrades a card.
- **Keys:** `1`–`9` play cards, `E` ends the turn, `D` views the deck,
  `M` mutes, `R` climbs again after a run ends.

Every run is seeded (`?seed=` in the URL), all art is canvas-drawn and every
sound is synthesised with WebAudio — no files, no network, just open
`game/index.html` from any static server.

## Layout

- `game/` — the static game (`index.html` + ES modules in `game/src/`:
  cards, enemies, map, combat, run, art, render, input, audio, shots).
- `screenshots/` — four renders of the game itself (`?shot=1..4` poses them).
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
