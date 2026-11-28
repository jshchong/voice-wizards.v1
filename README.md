# Voice Wizards

A 2D wizard duel across a void, controlled by spoken incantations. Wizards don't walk: they teleport between platforms.

**Play online:** https://jshchong.github.io/voice-wizards.v1/ (Chrome or Edge; uses the browser's speech recognition).

**Run locally** (needed for the Inworld recognizer):

```
npm install
npm start        # http://localhost:3000
```

Click **Start voice** and allow the microphone.

## Speech recognizers
- **Browser** (default): Chrome or Edge built-in speech recognition. No setup.
- **Inworld**: streams your mic through this server to Inworld's speech-to-text, biased toward the incantations.
  1. Copy `.env.example` to `.env` and set `INWORLD_API_KEY` (the Base64 key from the Inworld Portal, unchanged).
  2. Restart the server, then pick **Inworld** under *Recognizer*.

## Incantations (longer word = stronger spell)
| Say | Tier | Effect |
|---|---|---|
| **Pulse** | 1 syllable | 15 mana, 7.5 dmg, fast, your lane only. |
| **Shield** | 1 syllable | 20 mana, absorbs the next 30 damage within 2 s (any spell; overflow gets through), 2 s cooldown. |
| **Cascade** | 2 syllables | 35 mana, 15 dmg, homing, puts out Pyrokinesis. |
| **Pyrokinesis** | big spell | 40 mana, 30 dmg fireball covering 2 lanes. |

Mana: 100 max, regenerates 8 per second.
| **Up** / **Down** | | Teleport between your ledges: low, high, top. "Up" also rescues you from the void. |
| **Restart** | | New duel after a KO. |

## Arena and objective
Each wizard has three ledges on their own side (low, high, top), giving three lanes across the void. Falling into the void costs nothing; you're recalled to your low ledge.

Every 12 s a **rune** with 35 HP appears in the middle of the void in a random lane. Spells that hit it are spent on it. Whoever lands the **last hit** claims it: a **mana crystal** (every spell costs 10 less mana for 10 s), +15 HP, or an empowered next spell (+50% damage).

## CPU difficulty
- **Novice**: Pulse only, slow reactions, never dodges.
- **Warlock**: Pulse + Pyrokinesis, sometimes Shields or teleports away, sometimes shoots for the rune.
- **Grandmaster**: every spell, counters Pyrokinesis with Cascade when it can afford it (otherwise Shields or dodges), Shields or dodges almost everything, holds big spells while your Shield is up, keeps a mana reserve, contests every rune and times its finishing blow.

**Voice calibration** (panel under the game): say a word 3 times and the game learns how your recognizer spells it. Sound-alike matching is always on.

## Files
- `server.js`: static server, plus the `/stt` WebSocket relay to Inworld
- `public/commands.js`: words → actions, incantations, sound-alike matching
- `public/voice.js` / `public/inworld-voice.js`: the two recognizers, which share one interface
- `public/pcm-worklet.js`: converts mic audio to 16 kHz PCM16 for Inworld
- `public/calibrate.js`: voice calibration
- `public/stage.js`: the arena (layout and art, including the centre platform)
- `public/game.js`: wizards, spells, mana, CPU, rendering
- `SPELLBOOK.md`: 107 spell ideas for later
