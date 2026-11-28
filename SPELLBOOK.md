# SPELLBOOK: Spell Ideas for a Two-Lane Wizard Duel

A design catalogue of **107 spells (106 new + existing Cascade) in 15 schools** for a 2D side-view wizard duel. Two casters stand on opposite sides of a void and throw spells horizontally across two lanes, the **lower** and the **upper** platform.

Each spell was inspired by a mechanic in wizard and magic pop culture: Harry Potter, D&D 5e, Magic: The Gathering, Elder Scrolls, Final Fantasy, Avatar, Doctor Strange, Lord of the Rings, The Witcher, Diablo, Path of Exile, League of Legends, Dota, Frieren, Fullmetal Alchemist, Naruto, Fairy Tail, Dark Souls, Elden Ring, Magicka, Noita, Wizard of Legend, Discworld, Earthsea, Mistborn, Kingkiller Chronicle, Pokemon and JoJo.

**Every spell name here is original.** The "Inspiration" column names the source and the idea it borrows, so the team can trace the lineage. It never uses the source's trademarked spell name as the game name. Descriptions are my own summaries.

---

## 0. Baseline (existing game, used for balance)

| Spell | Mana | Dmg | Notes |
|---|---|---|---|
| Pulse | 10 | 5 | fast, 1 lane, Small; blocked by Barrier |
| Barrier | 20 | - | 0.5 s active, 2 s cooldown; blocks Small spells (not Fireball) |
| Fireball | 20 | 30 | medium speed, 2 lanes, Large; not blockable by Barrier; countered by Cascade |
| Cascade | 20 | (low) | homing water bolt, counters Fireball, blocked by Barrier |

Players have 100 HP and 100 mana, and mana regenerates. Assume about 8-10 mana/s for the numbers below.

**Balance rules of thumb used in this document:**
- Fireball (1.5 dmg per mana) is the efficiency ceiling, and it has a hard counter. Spells that are harder to answer, such as hitscan, piercing or lobbed spells, sit at about 0.6-1.0 dmg per mana.
- Spells with **no damage** pay for a mechanic. Control spells (stun, silence, forced lane switch) cost 15-30 mana and have cooldowns of 4 s or more.
- **Ultimates** cost 50-70 mana and have a 20-30 s cooldown, and the opponent always gets a warning tell.
- Hard disables (stun, freeze, silence) last at most **2 s**. Root and slow can last up to 3 s.

---

## 1. Counter System

### 1a. Shape classes (the most important layer for a two-lane game)

Every spell has a **shape tag**. The shape decides what can stop it, regardless of element.

| Shape | Examples | Stopped by | Passes through |
|---|---|---|---|
| **Small (S)** bolt | Pulse, Cascade, darts | Barrier, Wind deflect, Reflect, Walls, summons | - |
| **Large (L)** orb / wave | Fireball, Tidal Surge, Boulder | Walls (damaged), elemental counter, Reflect (perfect timing only) | Barrier |
| **Piercing (P)** | Razor Wind, Coin Shot | Walls only | Barrier, summons, clones |
| **Beam (B)** channeled | Inferno Ray, Comet Beam | Barrier (only while it is held), Reflect sends it back, beam clash | - |
| **Lob (A)** arcing from above | Magma Mortar, Dark Matter | lane switch, Gale Lift, Time/Space | Barrier, Walls |
| **Zone / Trap (Z)** placed on a platform | Hailstorm, Bramble Snare | moving or lane switching, Purge Wave, element counter | - |
| **Hex (H)** instant curse/mark on the target | Silence, Doom, Mark | Nullify (during the cast), Purify (afterwards) | Barrier, Walls |
| **Self (Y)** buff / defense / movement | Haste, Blink | - | - |
| **Summon (M)** an entity with HP | Wisp, Gargoyle | damage, Purge Wave, Light (bonus) | - |

### 1b. Element wheel (secondary layer)

```
           TRIANGLE OF MATTER                TRIANGLE OF FORCE
                 FIRE                              STORM
               /      \                          /       \
        melts /        \ douses           arcs  /         \ grounds
             v          ^                through v          ^
          FROST ------> WATER                METAL -------> EARTH
                freezes                           drills/cuts
```

| Element | Strong vs (2x vs zones and walls, or cancels the opposing projectile) | Weak vs | Status it applies |
|---|---|---|---|
| Fire | Frost (melts ice walls and prisons), Nature (burns vines, seeds and spores) | Water | **Burning** (DoT, 2/s) |
| Water | Fire (cancels Fire projectiles, which is the Cascade/Fireball rule generalized) | Frost, Storm | **Wet** (immune to Burning; Storm deals x1.5) |
| Frost | Water (freezes waves into harmless ice), Wind (freezes gusts) | Fire, Metal | **Chilled** (-30% cast speed); Chilled + Wet = **Frozen** (no action, 1.5 s) |
| Storm | Water and Wet targets (x1.5), Metal (arcs through it) | Earth | **Static** (3 stacks = 1 s stun) |
| Earth | Storm (grounds it), Large projectiles (walls) | Metal, Water (erodes walls x1.5) | **Staggered** (interrupts channels) |
| Metal | Earth (drills through walls), Frost (shatters ice) | Storm | **Magnetized** (Metal push/pull reach doubles) |
| Wind | all Small projectiles (deflects them into the other lane) | Earth, Metal (too heavy to move); it also *feeds* Fire (+25% size) | **Off-balance** (knockback +50%) |
| Light | Shadow summons and zones (x1.5), Illusions (reveals them), Hex (Purify) | Shadow lifesteal | **Marked** / **Blinded** |
| Shadow | Light zones (x1.5), Nature heals (blocks healing) | Light | **Drained** / **Rooted** |
| Nature / Poison | Water (drinks it: ends Wet, heals the caster 5), Earth (roots crack walls) | Fire, Frost | **Poisoned** (stacking DoT) |
| Arcane | anything **during its cast** (Nullify), mana | Illusion (decoys bait the counterspell) | **Silenced** |
| Blood / Hex | high-HP or full-mana targets; it ignores Barrier | Light (Purify), Arcane (Nullify) | **Cursed**, **Linked** |
| Time / Space | Lobs and ultimates (portal, slow or stop them) | cheap spam (cooldowns too long) | **Slowed** (projectile and cast speed) |
| Illusion / Summon | Arcane (baits counters), homing (splits target lock) | Light (reveal), Storm (chain-arcs to clones) | **Confused** |

### 1c. Defense trinity (what every player must master)

| Defense | Stops | Fails against |
|---|---|---|
| **Barrier** (existing) | Small, Beam (while held) | Large, Piercing, Lob, Hex |
| **Wall** (Earth/Frost/Light) | Small, Large, Piercing, Beam | Lob, Hex, Metal (drills it), Fire vs ice wall |
| **Reflect / Redirect** (Aegis Mirror, Wind) | anything with a tight 0.3 s window | Lob, Zone, Hex |
| **Movement** (Blink, lane switch) | everything aimed at one lane | 2-lane spells, homing, Hex |
| **Counterspell** (Nullify) | the next enemy cast, if timed right | Illusion bait, cheap spam |

### 1d. Void / ring-out rule (enables knockback gameplay)

Make each platform a **floating ledge with void at the front edge and behind it**.
- *Push* spells shove the enemy away from you, toward their back edge.
- *Pull* spells drag them toward the central void.
- Falling off the **upper** ledge drops the player to the lower lane and costs 10 HP.
- Falling off the **lower** ledge is a **ring-out**: -20 HP, then respawn after 1 s with 1 s of invulnerability.
- Each platform should be about 4-5 "steps" deep. One push moves a player 1-3 steps.

---

## 2. Spellbooks by School

Column key: **Lanes/shape** uses 1L = one lane (the caster's current lane unless noted), 2L = both lanes, and the shape tags from 1a. **Dmg** is the direct hit, with "+" for DoT or bonus effects. **CD/Cast** is the cooldown followed by the cast time; "-" means it uses only the global cooldown, about 0.3 s.

### 2.1 Pyromancy (Fire)

| Name | Inspiration (source) | What it does in this game | Lanes/shape | Mana | Dmg | CD / Cast | Counters / Countered by |
|---|---|---|---|---|---|---|---|
| **Kindle Dart** | D&D *Fire Bolt* cantrip; Dark Souls basic pyromancy | Quick ember that sets **Burning** (2/s for 3 s). Cheap filler that is better than Pulse against non-Wet targets. | 1L, S | 8 | 4 +6 DoT | - / 0.2 s | Counters: Frost walls (1.5x), vines. Countered by: Barrier, any Water (douses it), Wet targets (no burn) |
| **Ember Volley** | D&D *Scorching Ray*; Frieren's multi-blast mana bolts | Three embers fired 0.15 s apart that alternate between lanes (upper, lower, upper). One Barrier can stop at most two. | 2L, 3x S | 22 | 3x6 | 3 s / 0.4 s | Counters: single-lane Barrier timing. Countered by: Wind deflect, Wall, Water |
| **Flame Curtain** | D&D *Wall of Fire*; Witcher *Igni* | Sheet of fire in mid-void in one lane for 4 s. Burns away **Small non-Water** projectiles that pass through it, and Wind passing through becomes Fire (+5 dmg). | 1L, Z (mid-void) | 20 | 0 (5 to summons) | 6 s / 0.3 s | Counters: Pulse spam, Frost bolts, summons. Countered by: Water (douses it instantly), Large projectiles pass through |
| **Magma Mortar** | Avatar lavabending; Elden Ring rock sorceries | Lobs a magma glob onto the enemy's lane. It leaves a **lava pool** for 3 s (4/s while standing in it), which forces a lane switch. | 1L, A + Z | 25 | 12 +12 | 5 s / 0.6 s | Counters: Barrier and Wall campers. Countered by: lane switch, Water (cools the pool to rock, which then acts as a mini wall) |
| **Cinder Hop** | Wizard of Legend fire dash arcana; firebending jet propulsion | Rocket to the other lane and leave a burning patch on the lane you left. Any enemy *Zone* on your origin tile is destroyed. | Y (lane switch) | 15 | 0 (patch 3/s) | 4 s / instant | Counters: Lobs, Zones, single-lane spells. Countered by: 2-lane spells, Night Cage |
| **Inferno Ray** | Diablo *Disintegrate*-style beams; Magicka fire beam | Channeled beam in your lane, up to 3 s, at 9 dmg/s. Costs 5 mana per 0.5 s. You cannot move while channeling. | 1L, B | 5 / 0.5 s | 9/s | 6 s / channel | Counters: summons, walls (melts Frost walls). Countered by: Aegis Mirror (reflects it), Water beam clash, Barrier while held, Quake (interrupts) |
| **Fuse Brand** | D&D *Delayed Blast Fireball*; PoE brand skills | Hex brand on the enemy. It **explodes after 3 s** for 25. Becoming Wet or Purified defuses it, and switching lanes does not. | H | 25 | 25 (delayed) | 8 s / 0.4 s | Counters: turtling. Countered by: Water self-cast (Wet), Purify, Nullify on cast |

### 2.2 Hydromancy (Water and Tide)

| Name | Inspiration (source) | What it does in this game | Lanes/shape | Mana | Dmg | CD / Cast | Counters / Countered by |
|---|---|---|---|---|---|---|---|
| **Cascade** *(existing)* | waterbending; homing water bolts | Homing water bolt that cancels Fire projectiles. Applies **Wet**. | 1L, S, homing | 20 | 8 | - | Counters: Fireball. Countered by: Barrier, Frost (freezes it) |
| **Tidal Surge** | Avatar waterbending wave; D&D *Tidal Wave* | Rolling wave across **both lanes**. Big **push** (2 steps toward the back edge), applies Wet, and puts out Fire zones. | 2L, L | 28 | 8 | 7 s / 0.5 s | Counters: Fire zones, summons, ledge-hugging. Countered by: Frost (freezes the wave into ice), Stone Wall |
| **Undertow** | waterbending water whip; Pokemon *Whirlpool* | Water tendril grabs the enemy and **drags them to the other lane** (forced lane switch), timed into your Lob or Zone. | 1L, S | 18 | 4 | 6 s / 0.3 s | Counters: lane campers; sets up combos. Countered by: Barrier, Crimson Shackles on self (immovable), Frost |
| **Brine Bubble** | Magicka water+shield; Fairy Tail water magic | Self bubble that **absorbs 20 damage** for 4 s. You become Wet, so you are immune to Burning, but Storm deals x1.5. | Y | 20 | 0 | 8 s / 0.2 s | Counters: Fire, poison. Countered by: Storm (pops it at x1.5), Metal piercing |
| **Mist Shroud** | Naruto hidden-mist technique; D&D *Fog Cloud* | Fog over **your** side for 4 s. The enemy can't see your lane or your projectiles until they leave the fog, and homing spells lose lock. | Z (own side) | 15 | 0 | 10 s / 0.3 s | Counters: reaction players, homing. Countered by: Wind (blows it away), Light (Blinding Flare clears it), Seismic Sense |
| **Riptide Snare** | D&D *Maelstrom*; Charybdis myth | Whirlpool zone on the enemy's platform for 3 s. Slows movement by 50% and makes **lane switching take 0.6 s** instead of instant. | 1L, Z | 18 | 2/s | 7 s / 0.4 s | Counters: Blink-happy players. Countered by: Frost (freezes it, removing the slow), Gale Lift |
| **Wellspring** | FF *Cure*; Avatar waterbending healing | Channel to **heal 18 over 3 s**. Taking 10 or more damage interrupts it. | Y, channel | 25 | -18 (heal) | 12 s / channel | Counters: attrition. Countered by: any burst, Quake, Hollow Bolt (blocks healing) |

### 2.3 Cryomancy (Frost)

| Name | Inspiration (source) | What it does in this game | Lanes/shape | Mana | Dmg | CD / Cast | Counters / Countered by |
|---|---|---|---|---|---|---|---|
| **Rime Lance** | PoE / WoW frost bolts; D&D *Ray of Frost* | Fast ice shard. Applies **Chilled** (-30% cast speed, 2 s). | 1L, S | 14 | 9 | - / 0.25 s | Counters: Water, fast casters. Countered by: Barrier, Flame Curtain |
| **Glacier Bulwark** | Fairy Tail static ice-make; LoL ice-wall mages | Ice wall in front of you in one lane, 40 HP, 5 s. Blocks every non-lob projectile. **Fireball breaks it but loses half its damage.** | 1L, wall | 22 | 0 | 8 s / 0.3 s | Counters: Large, Piercing, Beams. Countered by: Fire (2x vs ice), Metal (shatters it), Lobs, Hex |
| **Flash Freeze** | Magicka water+frost; FF *Freeze* | Burst on the enemy's lane. **Wet** targets become **Frozen for 1.5 s**. Others get Chilled. | 1L, S | 20 | 6 | 8 s / 0.3 s | Counters: anyone who is Wet, including from their own Brine Bubble. Countered by: Barrier, Fire self-buffs, not being Wet |
| **Hailfall** | D&D *Ice Storm*; FF *Blizzaga* | Hail falls on the enemy's lane: 6 hits of 3 over 3 s. Passes Barrier and Walls. | 1L, A/Z | 22 | 18 | 6 s / 0.5 s | Counters: turtles. Countered by: lane switch, Cinder Hop (melts the zone) |
| **Rink Slick** | D&D *Grease*; Pokemon icy terrain | Glazes the enemy platform for 4 s. All knockback against them is **doubled** and they slide 1 step whenever they lane-switch. | 2L enemy side, Z | 15 | 0 | 10 s / 0.3 s | Counters: sets up ring-outs with Gust Shove / Tidal Surge. Countered by: Fire anything (melts it), Magma Mortar |
| **Hoarfrost Coffin** | WoW ice block; LoL frozen egg passive | Encase yourself in ice: **invulnerable for 2 s** but unable to act. Mana still regenerates. | Y | 25 | 0 | 18 s / instant | Counters: ultimates, Fuse Brand, Doom Knell. Countered by: Fire (melts it at 1 s), Metal (shatters it and deals 5) |

### 2.4 Tempestry (Lightning and Storm)

| Name | Inspiration (source) | What it does in this game | Lanes/shape | Mana | Dmg | CD / Cast | Counters / Countered by |
|---|---|---|---|---|---|---|---|
| **Fork Arc** | PoE *Arc*; D&D *Chain Lightning* | Near-instant arc to the enemy that **chains** to up to 2 of their summons or clones (60% dmg). x1.5 against Wet. Applies 1 Static. | 1L, S (hitscan) | 15 | 8 | - / 0.2 s | Counters: clones, summons, Wet. Countered by: Barrier, Earth walls (grounded) |
| **Skybolt Javelin** | MTG *Lightning Bolt*; Naruto lightning-blade spear | Very fast lightning spear. Applies 1 Static. | 1L, S | 20 | 16 | 2 s / 0.35 s | Counters: Brine Bubble (x1.5), slow reactions. Countered by: Barrier (tight timing), Arc Recoil, Glacier/Stone walls |
| **Thunderhead** | D&D *Call Lightning*; Skyrim storm spells | Storm cloud over the enemy's lane for 4.5 s. **Strikes 3 times** (1.5 s apart, with a warning glow) for 8 each. Follows them if they lane-switch, with a 1 s delay. | 1L, A/Z | 28 | 3x8 | 9 s / 0.4 s | Counters: Barrier and Wall campers. Countered by: Stone Wall (a grounding rod absorbs 1 strike), Hoarfrost Coffin, timing dodges |
| **Arc Recoil** | Avatar lightning redirection (Iroh's technique) | 0.4 s stance. If a Storm spell hits you during it, it is **sent back at x1.5**. Any other Small spell is absorbed, returning half its mana. | Y (parry) | 12 | (returns) | 4 s / instant | Counters: Storm spam, Pulse. Countered by: Large, Lob, Hex, feints |
| **Rolling Globe** | Naruto spinning-sphere technique; Magicka lightning orb | Slow ball of lightning drifting across a lane. It **zaps 4/s** anything within a short radius and can be **detonated on voice command** for 15. | 1L, L, slow | 25 | 4/s, 15 pop | 7 s / 0.5 s | Counters: summons, zone setups, lane camping. Countered by: Stone Wall (grounded), Gust Shove (pushes it back) |
| **Galvanize** | Mistborn duralumin "flare"; Wizard of Legend lightning buffs | Buff: your next **3 spells** apply +1 Static each. At 3 Static the target is stunned for 1 s. | Y | 15 | 0 | 10 s / instant | Counters: long fights. Countered by: Purify, Earth (grounding removes all Static) |

### 2.5 Geomancy (Earth and Stone)

| Name | Inspiration (source) | What it does in this game | Lanes/shape | Mana | Dmg | CD / Cast | Counters / Countered by |
|---|---|---|---|---|---|---|---|
| **Bedrock Rampart** | Avatar earthbending wall; D&D *Wall of Stone* | Stone wall rises at your ledge in one lane, 60 HP, 5 s. Blocks every non-lob projectile and grounds Storm entirely. | 1L, wall | 25 | 0 | 8 s / 0.4 s | Counters: Fireball (takes the damage), Storm, Beams. Countered by: Metal (drills x2), Water (erodes x1.5), Lobs, Hex |
| **Rumble Boulder** | earthbending boulder toss; Diablo-style rolling rocks | Heavy, slow boulder that rolls across the lane. **Passes Barrier**, pushes 2 steps, and **breaks Ice walls**. | 1L, L | 22 | 18 | 4 s / 0.5 s | Counters: Barrier, ice walls, summons. Countered by: lane switch (it is slow), Metal (Ironpull grabs it), Tidal Surge (stops it) |
| **Tremor Stomp** | D&D *Earthquake*; Magicka earth AoE; Toph's seismic stomps | Shakes the enemy platform (both lanes). **Interrupts channels**, and enemies on the ground are **Staggered** (no cast) for 0.5 s. | 2L, Z (instant) | 20 | 5 | 8 s / 0.3 s | Counters: Beams, Wellspring, any channel. Countered by: being airborne (Gale Lift), Hoarfrost Coffin |
| **Pillar Vault** | earthbending pillar launch | A column launches you **to the other lane** and leaves a 1-hit stone stub that blocks one Small projectile in the lane you left. | Y (lane switch) | 15 | 0 | 5 s / instant | Counters: 1-lane spells. Countered by: 2-lane spells, Night Cage |
| **Grit Cloud** | Pokemon *Sand Attack*; "pocket sand" | Sand burst. For 3 s the enemy's projectiles **lose homing** and their next spell drifts randomly into either lane. | 1L, S | 12 | 2 | 7 s / 0.2 s | Counters: homing (Cascade), aimers. Countered by: Barrier, Wind (clears it) |
| **Stone Sense** | Toph's seismic sense; D&D *True Seeing* | For 5 s, reveals invisible projectiles, clones (they glow) and hidden traps. Your next counterspell costs half. | Y | 10 | 0 | 12 s / instant | Counters: Illusion, Mist Shroud, traps. Countered by: being airborne (Gale Lift hides you from it) |
| **Ledge Breaker** | earthbending terrain shaping; LoL terrain-making mages | Cracks the front step of the enemy's platform. After 1 s that step **collapses for 4 s**, so the platform gets shorter and ring-outs get easier. | 1L, A/Z | 25 | 0 (fall dmg) | 12 s / 0.5 s | Counters: front-ledge campers, sets up pushes. Countered by: moving back, Metal Bridge (Alchemy), lane switch |

### 2.6 Aeromancy (Wind and Air)

| Name | Inspiration (source) | What it does in this game | Lanes/shape | Mana | Dmg | CD / Cast | Counters / Countered by |
|---|---|---|---|---|---|---|---|
| **Gust Shove** | Witcher *Aard*; D&D *Gust of Wind*; HP knockback jinx | Fast gust that **pushes the enemy 2 steps** toward their back edge. It also **deflects** any Small enemy projectile it meets into the *other* lane. | 1L, S (push) | 15 | 2 | 4 s / 0.2 s | Counters: Small projectiles, ledge position. Countered by: Barrier, heavy stance (Iron Stance), Stone walls |
| **Cyclone Mantle** | airbending air shield; wind-wall abilities | 1.5 s wind ring around you. Small projectiles are **bent into the other lane** instead of hitting you. | Y | 18 | 0 | 6 s / instant | Counters: Pulse, Darts, Javelins. Countered by: Large, Piercing, Hex, 2-lane spells |
| **Gale Lift** | airbending air scooter; D&D *Feather Fall*; Fairy Tail wind magic | Updraft: hop to the other lane and **hover for 1 s**, immune to ground Zones, Tremor and slips. | Y (lane switch) | 12 | 0 | 4 s / instant | Counters: Zones, Tremor Stomp, Ledge Breaker. Countered by: Fork Arc (hits airborne targets x1.25), 2-lane |
| **Shear Blade** | Pokemon *Air Cutter*; Fairy Tail wind magic | Thin wind blade that **pierces Barrier** and summons. Low damage. | 1L, P | 12 | 7 | 2 s / 0.2 s | Counters: Barrier spam, summons. Countered by: Walls, Frost (freezes the air) |
| **Suction Vortex** | Magicka / FF vacuum tornado effects | Vortex in mid-void that **pulls** the enemy 1 step toward the void and pulls *all* Small projectiles in that lane into itself (eating them) for 2 s. | 1L, Z (mid-void) | 22 | 0 | 9 s / 0.3 s | Counters: projectile spam, sets up ring-outs. Countered by: Large projectiles (pass through), Iron Stance |
| **Twister Return** | Wizard of Legend wind arcana; Magicka storm tornado | Slow tornado travels down a lane, **catching enemy projectiles** it touches (up to 3) and flinging them back at the caster when it dissipates. | 1L, L slow | 26 | 4 + returned | 10 s / 0.4 s | Counters: Ember Volley, Darts, Javelin. Countered by: Earth/Metal (too heavy, cancels it), Flame Curtain (becomes a firestorm that still returns) |

### 2.7 Radiance (Light and Holy)

| Name | Inspiration (source) | What it does in this game | Lanes/shape | Mana | Dmg | CD / Cast | Counters / Countered by |
|---|---|---|---|---|---|---|---|
| **Dawn Mark** | D&D *Guiding Bolt* | Bolt of light that **Marks** the target. Your next hit within 3 s deals +6. x1.5 against Shadow summons. | 1L, S | 15 | 10 (+6) | 3 s / 0.3 s | Counters: Shadow summons, combo setup. Countered by: Barrier, Mist Shroud |
| **Glare Flash** | HP wand-light charm; Pokemon *Flash*; Gandalf's staff light | Blinding burst. The enemy screen washes out briefly (0.8 s), their homing spells lose lock and **clones are dispelled**. | 2L, H (instant) | 15 | 0 | 10 s / 0.2 s | Counters: Illusion, Mist Shroud, Shadow Veil. Countered by: Nullify, timing (a short window) |
| **Cleansing Chime** | FF *Esuna*; D&D *Dispel Magic*; Frieren's goddess magic | Remove **all** debuffs on yourself: Burning, Poison, Static, Hex, Brand, Doom, Link. | Y | 18 | 0 | 8 s / instant | Counters: Fuse Brand, Doom Knell, Hex school. Countered by: Silence Seal (cast first), mana pressure |
| **Aegis Mirror** | FF *Reflect*; Pokemon *Mirror Coat*; Magicka shield | 0.3 s mirror. **Reflects any non-lob projectile, including Fireball and Beams**, back down the same lane. | Y (parry) | 15 | (returns) | 6 s / instant | Counters: Fireball, Beams, Javelin. Countered by: Lobs, Zones, Hex, feints (Phantom Volley) |
| **Verdict Pillar** | FF *Holy*; D&D *Flame Strike* / *Sunbeam* | A column of light is marked on the enemy's lane, glows for 1.5 s, then strikes for 30. | 1L, A (delayed) | 28 | 30 | 8 s / 0.4 s | Counters: Walls, Barrier. Countered by: lane switch (a fair tell), Portal Pair |
| **Hallowed Ground** | D&D *Sanctuary*; holy healing zones | Zone on your own lane for 4 s: heal 3/s and Hex spells can't land on you. | 1L own, Z | 25 | -12 (heal) | 14 s / 0.3 s | Counters: Hex, attrition. Countered by: Magma Mortar / Hailfall forcing you out, Ledge Breaker |
| **Bridge Warden** | Gandalf on the bridge of Khazad-dum (LotR) | A blazing ward line in mid-void in one lane for 4 s. **Stops the first Large projectile or summon** that reaches it, shattering both. | 1L, Z (mid-void) | 30 | 0 | 14 s / 0.4 s | Counters: Fireball, Boulder, Gargoyle, Meteor (in that lane). Countered by: Small spam passes through, Purge Wave, Lobs |

### 2.8 Umbramancy (Shadow and Necromancy)

| Name | Inspiration (source) | What it does in this game | Lanes/shape | Mana | Dmg | CD / Cast | Counters / Countered by |
|---|---|---|---|---|---|---|---|
| **Hollow Bolt** | D&D *Vampiric Touch*; Skyrim absorb-health spells | Dark bolt. **Heals you for 50%** of the damage dealt and blocks the target's healing for 3 s. | 1L, S | 18 | 12 (heal 6) | 2 s / 0.3 s | Counters: Wellspring, Hallowed Ground. Countered by: Barrier, Light (x1.5 damage to you if Marked) |
| **Grasping Grave** | Diablo bone-prison style; D&D *Hunger of Hadar* | Trap on the enemy's current lane (arms in 0.5 s). Hands **root** the enemy for 1.5 s, so no movement or lane switch (casting still allowed). | 1L, Z trap | 18 | 5 | 7 s / 0.3 s | Counters: Blink-dodgers, sets up Lobs. Countered by: Gale Lift (airborne), Light (x1.5), Cleansing Chime |
| **Shade Step** | shadow-step teleports; LoL / Dota shadow blinks | Melt into shadow: **teleport to the other lane** and be intangible for 0.3 s during the swap. | Y (lane switch) | 14 | 0 | 4 s / instant | Counters: everything single-lane, including mid-flight. Countered by: 2-lane, Night Cage, Glare Flash (stuns if used during the step) |
| **Bound Wisp** | Diablo necromancer skeletal mages; Skyrim conjure familiar | Summon a wisp on your platform (15 HP, 6 s) that fires a 3-dmg dart every 1 s in its lane. Enemy Small spells hit it first. | 1L, M | 22 | 3/s | 10 s / 0.5 s | Counters: Barrier (forces lots of blocks), soaks Pulse. Countered by: Fork Arc (chains), Light, Shear Blade (pierces) |
| **Dusk Veil** | Skyrim invisibility; Elden Ring unseen-blade sorceries | Your **next spell is invisible** until it crosses the middle of the void. | Y (buff) | 12 | 0 | 8 s / instant | Counters: reaction-based defense (Barrier, Mirror). Countered by: Stone Sense, Glare Flash |
| **Gloam Drop** | LoL Veigar's *Dark Matter* | A dark meteorite falls on the enemy's lane after 1.2 s. Hits 1L, ignores Barrier and walls. | 1L, A | 20 | 18 | 4 s / 0.3 s | Counters: turtles. Countered by: lane switch, Portal Pair |
| **Night Cage** | LoL Veigar's *Event Horizon* | Ring of darkness around the enemy for 3 s. If they **leave their lane** (any lane switch or teleport), they are stunned for 1.5 s. | H | 22 | 0 | 12 s / 0.4 s | Counters: Blink, Shade Step, Cinder Hop, Pillar Vault. Countered by: staying put + Barrier, Cleansing Chime, Nullify |
| **Last Rites** | D&D *Power Word Kill*; LoL Veigar's ultimate (scales with missing HP) | Bolt that deals **10 + 40% of the target's missing HP**. It **executes** targets below 12 HP. | 1L, S | 35 | 10-40 | 16 s / 0.6 s | Counters: low-HP finishing. Countered by: Barrier (it is Small), Aegis Mirror (it works on you too!), Hoarfrost Coffin |

### 2.9 Arcana (Arcane and Force)

| Name | Inspiration (source) | What it does in this game | Lanes/shape | Mana | Dmg | CD / Cast | Counters / Countered by |
|---|---|---|---|---|---|---|---|
| **Seeker Darts** | D&D *Magic Missile* (auto-hit, stopped by the *Shield* spell) | 3 homing darts that **always find you**, following lane switches. Barrier stops them, as the D&D shield spell does. | homing, 3x S | 18 | 3x4 | 3 s / 0.3 s | Counters: Blink / teleport dodgers. Countered by: Barrier, Cyclone Mantle, Grit Cloud, Mist Shroud |
| **Nullify** | MTG *Counterspell*; D&D *Counterspell* | 1.2 s listening window. The **next enemy cast is cancelled** and they lose its mana. If it lands, your next spell costs 10 less. | H (reactive) | 25 | 0 | 10 s / instant | Counters: Fireball, ultimates, Hex. Countered by: Phantom Volley (bait), cheap Pulse bait, Silence Seal first |
| **Mimic Thread** | Dota Rubick's spell steal; FF *Mimic*; Pokemon *Mirror Move* | Copy the enemy's **last-cast spell** into your hand. Usable once within 6 s, at its normal mana cost. | Y | 12 | (varies) | 14 s / instant | Counters: big predictable openers. Countered by: Pulse-spamming (copies junk), Nullify |
| **Mana Rend** | FF *Osmose*; Dota *Mana Void*; Diablo mana burn | Bolt that **burns 20 enemy mana** and deals damage equal to half the mana burned. | 1L, S | 15 | up to 10 | 6 s / 0.3 s | Counters: mana-heavy combos, ultimates. Countered by: Barrier, an empty mana pool (no damage) |
| **Kinetic Catch** | HP levitation charm; Doctor Strange / Frieren telekinesis | 0.6 s grab. The first enemy projectile entering your side is **held** and can be **flung back** with the next voice word (up to 2 s). | Y (catch) | 18 | (returns) | 8 s / instant | Counters: Large (it can catch Fireball). Countered by: Piercing, Beams, Lobs, Hex |
| **Hush Seal** | FF *Silence*; HP silencing charm | Seal bolt. **Silences** the enemy for 1.5 s: no new casts, but channels already started continue. | 1L, S | 20 | 2 | 12 s / 0.3 s | Counters: voice-casters in panic, Nullify setups. Countered by: Barrier, Cleansing Chime (pre-cast buff only), Cyclone Mantle |
| **Disarm Flick** | HP disarming charm | Bolt that puts the enemy's **most-recently-used spell on a 4 s lockout**. | 1L, S | 15 | 3 | 8 s / 0.25 s | Counters: one-trick players (Fireball spam). Countered by: Barrier, mixing up spells |
| **Force Bolt** | Frieren's piercing mana bolt (the "standard attack" spell); Dark Souls soul arrows | Plain, efficient arcane bolt. **Pierces summons and clones** (not Barrier). It is the reliable workhorse of a "basic spell" playstyle. | 1L, S | 12 | 9 | - / 0.3 s | Counters: summons, clones. Countered by: Barrier, Walls, "defensive magic" archetypes |

### 2.10 Chronomancy and Spatial Magic (Time and Space)

| Name | Inspiration (source) | What it does in this game | Lanes/shape | Mana | Dmg | CD / Cast | Counters / Countered by |
|---|---|---|---|---|---|---|---|
| **Quicken** | FF *Haste* | For 5 s: +50% mana regen and -30% cast time. | Y | 20 | 0 | 15 s / instant | Counters: mana parity. Countered by: Mana Rend, Silence |
| **Drag Field** | FF *Slow*; Mistborn speed-slowing bubbles | Mid-void bubble in one lane for 4 s. **All projectiles inside move at 40% speed**, both yours and theirs. | 1L, Z (mid-void) | 18 | 0 | 8 s / 0.3 s | Counters: Javelin, Fireball (more time to Cascade), Meteor. Countered by: Lobs, Hex, timing it so your own shots are held back |
| **Phase Step** | D&D *Misty Step*; HP apparition; Skyrim blink mods | Pure instant **lane switch**. It is the cheapest teleport and has no extras. | Y (lane switch) | 10 | 0 | 3 s / instant | Counters: single-lane spells. Countered by: 2-lane, Seeker Darts, Night Cage, Thunderhead |
| **Rift Pair** | Doctor Strange sling-ring portals; Magicka portal magick | Two portals in mid-void for 4 s. Projectiles (either side's) entering the portal in lane A **exit in lane B**. | 2L, Z | 22 | 0 | 10 s / 0.4 s | Counters: Verdict Pillar, Gloam Drop, Fireball, predictable aim. Countered by: Lobs (they go over), Hex, Purge Wave |
| **Rewind Sigil** | Doctor Strange's time relic; LoL Ekko's rewind ultimate | Snap back to your **HP, mana and lane from 3 s ago**. The cost is paid after the rewind. | Y | 35 | (heal up to 3 s of dmg) | 25 s / instant | Counters: burst combos. Countered by: Doom Knell (persists), Mana Rend, baiting it early |
| **Gravity Invert** | D&D *Reverse Gravity*; Doctor Strange's mirror-realm city-folding | **Flips the arena**: both players swap lanes (upper to lower) and all projectiles in flight swap lanes. | 2L, global | 30 | 0 | 15 s / 0.5 s | Counters: Zones and traps (they stay where they were, so now under the enemy). Countered by: Crimson Shackles (rooted players don't flip), reading the cast |
| **Encore Rune** | Noita multicast modifiers; MTG copy spells | Your **next spell is cast twice**; the echo comes 0.7 s later in the other lane. The echo costs nothing. | Y | 20 | (copies) | 12 s / instant | Counters: single Barriers, Mirrors. Countered by: Nullify (cancels both), Silence |
| **Foretell** | Mistborn atium (seeing a moment ahead); Doctor Strange foresight | For 3 s, the UI shows the **lane of the enemy's next spell 0.3 s before it fires**, and you auto-dodge the first hit. | Y | 15 | 0 | 14 s / instant | Counters: Javelin, Dusk Veil. Countered by: 2-lane spells, Hex |

### 2.11 Verdancy (Nature and Poison)

| Name | Inspiration (source) | What it does in this game | Lanes/shape | Mana | Dmg | CD / Cast | Counters / Countered by |
|---|---|---|---|---|---|---|---|
| **Viper Spit** | D&D *Poison Spray*; Pokemon *Toxic*; FF *Bio* | Glob that applies **Poison 3/s for 5 s**. Stacks up to 2. | 1L, S | 12 | 2 +15 DoT | - / 0.3 s | Counters: Wellspring (poison halves healing). Countered by: Barrier, Cleansing Chime, Fire (burns the glob in flight) |
| **Thorn Snare** | D&D *Entangle*; Fairy Tail plant magic | Hidden trap in **the lane the enemy is NOT in**. If they switch into it, they are **rooted for 2 s** and take 10. Lasts 8 s. | 1L, Z trap | 15 | 10 | 8 s / 0.3 s | Counters: Blinkers (makes lane switching risky). Countered by: Stone Sense, Fire (burns it), Gale Lift |
| **Miasma Drift** | D&D *Stinking Cloud* / *Cloudkill* | Slow cloud drifts across a lane. In contact: Poison 3/s and **mana regen -50%**. Lasts 5 s. | 1L, L slow, Z | 20 | ~12 | 8 s / 0.4 s | Counters: mana-reliant players, campers. Countered by: Wind (blows it back at the caster!), Fire (ignites it for an 8 burst on both sides) |
| **Leech Sprout** | Pokemon *Leech Seed* | Seed on the enemy that **drains 2/s for 6 s** and heals you the same amount. | H | 18 | 12 (heal 12) | 10 s / 0.3 s | Counters: long trades. Countered by: Fire (burns the seed), Cleansing Chime |
| **Barkskin Ward** | D&D *Barkskin*; druid defensive spells | 5 s: take **-30% damage**, and attackers who hit you with Small spells take 3 thorns. | Y | 20 | 0 | 14 s / instant | Counters: Pulse spam, Ember Volley. Countered by: Fire (Burning ignores the ward), Hex |
| **Bloom Mine** | Magicka water+shield healing mines; Noita trigger spells | Plant a pod on the enemy's platform. It **bursts after 3 s** for 18 in both lanes unless destroyed (10 HP). | 2L, Z (delayed) | 22 | 18 | 9 s / 0.4 s | Counters: lane-switch dodging. Countered by: Fire (instant fizzle), shooting it, Gust Shove (blows it off the ledge) |
| **Regrowth** | WoW / D&D druid heal-over-time | **Heal 20 over 5 s**. It is not interrupted by damage, but Hollow Bolt and Poison halve it. | Y | 22 | -20 (heal) | 14 s / instant | Counters: attrition. Countered by: Hollow Bolt, Viper Spit, burst |

### 2.12 Hemomancy and Hexcraft (Blood and Curse)

| Name | Inspiration (source) | What it does in this game | Lanes/shape | Mana | Dmg | CD / Cast | Counters / Countered by |
|---|---|---|---|---|---|---|---|
| **Blood Tithe** | PoE blood magic; Dragon Age blood mages | Your **next spell costs HP instead of mana** (1 HP per mana, min 10). Great for an all-in at 0 mana. | Y | 0 | (self-cost) | 10 s / instant | Counters: Mana Rend, mana starvation. Countered by: being low HP, Last Rites |
| **Sympathy Bind** | Kingkiller Chronicle sympathy (energy passing through a link) | Link to the enemy for 5 s: **40% of damage you take is also dealt to them**. Taking a Burn on yourself while linked transfers it. | H | 25 | (mirrored) | 15 s / 0.5 s | Counters: burst on you, Fireball trades. Countered by: Cleansing Chime, Nullify, not attacking while linked |
| **Frailty Curse** | PoE vulnerability curses; Skyrim weakness spells | Hex: the enemy takes **+25% damage for 4 s**. | H | 18 | 0 | 10 s / 0.4 s | Counters: sets up Fireball / Verdict. Countered by: Cleansing Chime, Hallowed Ground, Nullify |
| **Truename Lock** | Earthsea true names (knowing a thing's name gives power over it) | Speak the enemy's name: the **spell they used most this round is locked for 6 s**. | H | 25 | 0 | 18 s / 0.6 s | Counters: one-trick decks. Countered by: Nullify, Cleansing Chime, diverse loadouts |
| **Marionette** | Avatar bloodbending; HP mind-control curse; Witcher *Axii* | For 1 s you **puppet the enemy**: drag them 2 steps toward the void, or force a lane switch (your choice by voice). | H | 30 | 0 (fall dmg) | 18 s / 0.5 s | Counters: ledge positioning. Countered by: Cleansing Chime, Iron Stance, Hoarfrost Coffin |
| **Crimson Shackles** | Doctor Strange's crimson binding bands | Bands bind the enemy for 2.5 s: **no movement, no lane switch, immune to knockback**. They can still cast. | 1L, S | 20 | 0 | 10 s / 0.3 s | Counters: Blink dodgers, sets up Verdict Pillar / Gloam Drop. Countered by: Barrier, Cleansing Chime; it also blocks your own ring-outs |
| **Doom Knell** | FF *Doom* (countdown to death) | Countdown of 8 on the enemy. At 0 they take **35**. They can cleanse it, or land 3 hits on you to break it. | H | 30 | 35 (delayed) | 20 s / 0.6 s | Counters: turtles, healers. Countered by: Cleansing Chime, aggression (3 hits), Hoarfrost Coffin at 0 |

### 2.13 Conjuration and Illusion (Summoning and Mind)

| Name | Inspiration (source) | What it does in this game | Lanes/shape | Mana | Dmg | CD / Cast | Counters / Countered by |
|---|---|---|---|---|---|---|---|
| **Twin Fetch** | Naruto shadow-clone technique; D&D *Mirror Image* | Creates a clone in the other lane for 5 s that **mimics your casts with fake (0 dmg) projectiles**. Enemy homing picks a target at random. | other L, M | 20 | 0 | 12 s / 0.3 s | Counters: Seeker Darts, Cascade, Nullify (baits it). Countered by: Fork Arc (chains), Glare Flash, Stone Sense, Force Bolt |
| **Decoy Log** | Naruto substitution technique | Prepared stance for 2 s. The **next hit is taken by a log** and you teleport to the other lane. | Y (reactive) | 15 | 0 | 10 s / instant | Counters: big single hits (Javelin, Last Rites). Countered by: chip damage triggering it, Night Cage, Hex |
| **Warden Spirit** | HP guardian charm; Elden Ring spirit summons | Spirit hovers in front of you for 6 s and **intercepts up to 2 Small projectiles** (any element). | 1L own, M | 18 | 0 | 10 s / 0.4 s | Counters: Pulse, Darts, Hush Seal. Countered by: Large, Piercing, Lobs, Fork Arc (chains through) |
| **Phantom Volley** | D&D *Phantasmal Force*; illusion schools | Throw **3 illusory Fireball look-alikes plus 1 real Pulse** (the real one is random). Illusions do nothing but trigger reflexive Barriers, Mirrors and Counterspells. | 2L, 4x S | 15 | 5 | 8 s / 0.3 s | Counters: Nullify, Aegis Mirror, Cascade users. Countered by: Glare Flash, Stone Sense, disciplined players |
| **Gargoyle Hurl** | Skyrim conjured familiars; Noita summon projectiles | Summon a stone gargoyle that **flies slowly across** and explodes for 20 on contact. It has 10 HP and can be shot down. | 1L, M (slow) | 24 | 20 | 8 s / 0.5 s | Counters: Barrier (it is not Small). Countered by: any 10 dmg, Bridge Warden, Force Bolt |
| **Mirage Swap** | Pokemon *Confusion*; Witcher *Axii*; Skyrim illusion spells | **Confuses** the enemy for 2.5 s: their "upper" and "lower" commands are swapped and their lane UI flickers. | H | 22 | 0 | 14 s / 0.5 s | Counters: voice-controlled lane commands (very fitting for a voice game). Countered by: Cleansing Chime, Nullify |
| **Turncoat Charm** | Skyrim calm/frenzy spells; D&D *Dominate* | Take control of an **enemy summon or clone** for its remaining duration. | H | 15 | 0 | 10 s / 0.3 s | Counters: Bound Wisp, Gargoyle, Twin Fetch, Warden Spirit. Countered by: not using summons (dead card) |

### 2.14 Metallurgy and Alchemy (Metal and Transmutation)

| Name | Inspiration (source) | What it does in this game | Lanes/shape | Mana | Dmg | CD / Cast | Counters / Countered by |
|---|---|---|---|---|---|---|---|
| **Coin Shot** | Mistborn steel-pushing coins | Fling a metal slug: **pierces Barrier and summons**, and drills through Earth walls (x2 damage to the wall). | 1L, P | 14 | 9 | 2 s / 0.25 s | Counters: Barrier, Bedrock Rampart, Warden Spirit. Countered by: Storm (Arc Recoil magnetizes and returns it), Ice walls, Gust Shove does not deflect it |
| **Steel Shove** | Mistborn steel push | Push **all metal and Large enemy projectiles** in your lane back toward them, and push the enemy 1 step (2 if Magnetized). | 1L, Y/push | 20 | 0 | 8 s / instant | Counters: Fireball (sent back slower), Boulder, Gargoyle. Countered by: Small, Hex, Lobs |
| **Iron Tether** | Mistborn iron pull | Yank the enemy **1 step toward the void** (2 if Magnetized). Combined with Rink Slick or Ledge Breaker it can cause a ring-out. | 1L, S (pull) | 18 | 3 | 8 s / 0.25 s | Counters: back-edge campers. Countered by: Barrier, Iron Stance, Crimson Shackles on self |
| **Iron Stance** | Mistborn pewter; FMA armor | 4 s: **immune to knockback and pull**, +20% damage. Movement 30% slower. | Y | 18 | 0 | 14 s / instant | Counters: Gust, Tidal Surge, Marionette, Iron Tether. Countered by: Lobs and Zones (you are slow to escape), Storm |
| **Even Trade** | FMA equivalent exchange | Transmute **15 HP into 25 mana**, or **25 mana into 12 HP**. | Y | 0 | (self) | 10 s / 0.3 s | Counters: Mana Rend, mana starvation. Countered by: Last Rites when low |
| **Spike Lattice** | FMA ground-spike transmutation; Fairy Tail iron magic | Draw a circle on your platform. A wave of spikes **erupts across the enemy platform from front to back** over 1 s in one lane (15), and Magnetizes them. | 1L enemy, Z sweep | 24 | 15 | 8 s / 0.6 s | Counters: Barrier, Walls. Countered by: lane switch, Gale Lift |
| **Shrapnel Bloom** | Noita split / trigger spells; PoE split projectiles | Metal orb that **splits into 3 shards at mid-void**, spread across both lanes (8 each, only 1-2 can hit). | 2L, S -> 3x S | 20 | 8-16 | 3 s / 0.3 s | Counters: Phase Step dodgers. Countered by: Barrier (per shard), Drag Field, Storm (magnetizes and fizzles it) |
| **Scaffold Mend** | FMA transmuting broken things back | Repair a collapsed step (yours) or make a temporary metal step that extends your ledge for 6 s. | Y | 15 | 0 | 10 s / 0.3 s | Counters: Ledge Breaker, ring-out pressure. Countered by: Storm (shocks you while you stand on the scaffold) |

### 2.15 Ultimates (Grand Spells, 50+ mana, one tell, long cooldown)

| Name | Inspiration (source) | What it does in this game | Lanes/shape | Mana | Dmg | CD / Cast | Counters / Countered by |
|---|---|---|---|---|---|---|---|
| **Starfall** | FF *Meteor*; D&D *Meteor Swarm*; Elden Ring meteor sorceries | A huge meteor appears overhead and lands after 2 s on **both enemy lanes** for 45. | 2L, A | 60 | 45 | 30 s / 1 s | Counters: everything except Time/Space. Countered by: Drag Field (delay), Rift Pair (no effect, it's a lob), Hoarfrost Coffin, Nullify during the 1 s cast |
| **Azure Torrent Beam** | Elden Ring comet sorcery; DBZ charged beams | Channel a massive beam for 3 s in one lane at 15/s. You can't move, and **Barrier only halves it**. | 1L, B | 55 | up to 45 | 30 s / 0.8 s + channel | Counters: Walls (melts them). Countered by: lane switch, Aegis Mirror (reflects it, a high-risk read), Tremor Stomp, Hush Seal |
| **World Pause** | JoJo time stop; FF *Stop*; D&D *Time Stop* | **Freeze all projectiles** in the arena for 2 s while *you* can still cast (your new spells also wait until the pause ends). | global | 50 | 0 | 30 s / instant | Counters: incoming bursts; it sets up a 3-spell stack. Countered by: Nullify, Hoarfrost Coffin (wait it out) |
| **Purge Wave** | MTG *Wrath of God* board wipe | **Erase all summons, clones, walls, zones, traps and projectiles** on the field, on both sides. | global | 40 | 0 | 25 s / 0.5 s | Counters: setup-heavy opponents (Wisps, Zones, Rift Pair). Countered by: having nothing on the field; Nullify |
| **Absolute Rime** | Fairy Tail ice; Wizard of Legend's top frost signature | Freezes the **whole enemy side**: 20 dmg and Frozen for 1.5 s (2 s if Wet). | 2L, H | 60 | 20 | 30 s / 0.8 s | Counters: sets up a free Fireball or Verdict. Countered by: Fire self-buff (Cinder Hop melts you out early), Hoarfrost Coffin, Nullify |
| **Stolen Moment** | MTG *Time Walk* (take an extra turn) | For 4 s, **the enemy's mana regen stops** and yours doubles. | H | 50 | 0 | 30 s / 0.5 s | Counters: mana parity. Countered by: Even Trade, Blood Tithe, Nullify |
| **Eighth Word** | Discworld's book of eight great spells (and its eighth colour of magic); D&D wild magic surges | Speak an unstable word that rolls **1 of 8** random grand effects: free Starfall, full heal, both players' mana drained, Gravity Invert, 3 s invulnerability, the caster turned into a frog for 2 s, Purge Wave, or all cooldowns reset. | varies | 40 | varies | 25 s / 0.6 s | Counters: nothing reliably (that's the point). Countered by: Nullify, luck |
| **Living Mirror Realm** | Doctor Strange's mirror dimension | For 6 s the arena becomes a mirror world: **every projectile that misses wraps around** once and returns from behind its target. | global | 55 | 0 | 35 s / 0.8 s | Counters: dodge-heavy players. Countered by: Barrier and Walls (wrapped projectiles still hit defenses), Purge Wave |

**Total: 107 spells**: 7 + 7 + 6 + 6 + 7 + 6 + 7 + 8 + 8 + 8 + 7 + 7 + 7 + 8 + 8 = 107. One of them is Cascade, already in the game.

---

## 3. Status Effects Glossary (for implementation)

| Status | Effect | Max duration | Removed by |
|---|---|---|---|
| Burning | 2 dmg/s | 3 s | Water / Wet, Cleansing Chime |
| Wet | immune to Burning; Storm x1.5; Frost spells -> Frozen | 4 s | Fire hit (becomes steam: Wet ends), Nature |
| Chilled | -30% cast speed | 2 s | Fire |
| Frozen | cannot act | 1.5-2 s | Fire (instantly), Metal hit (shatters: +5 dmg) |
| Static | at 3 stacks: 1 s stun | 4 s per stack | Earth grounding, Chime |
| Poisoned | 3 dmg/s, healing halved | 5 s (2 stacks) | Chime, Fire (burns it out) |
| Rooted | no movement or lane switch, can cast | 1.5-2.5 s | Chime |
| Silenced | no new casts | 1.5 s | (Chime only if pre-cast) |
| Marked | next hit +6 | 3 s | consumed by a hit |
| Confused | upper/lower commands swapped | 2.5 s | Chime |
| Magnetized | Metal push/pull doubled | 4 s | Storm hit |
| Linked / Cursed / Doomed | see the spell | see the spell | Chime, Nullify on cast |

---

## 4. Top 12 to Implement Next

These were chosen to add **new verbs** to the existing set of Pulse, Barrier, Fireball and Cascade, which today only covers "shoot", "block" and "cancel".

| # | Spell | Why it adds new gameplay |
|---|---|---|
| 1 | **Phase Step** | The first **lane switch**. It makes two lanes meaningful and is the base dodge every other spell is balanced around. |
| 2 | **Gust Shove** | **Knockback and ring-outs** plus Small-projectile deflection. It turns platform position into a resource. |
| 3 | **Aegis Mirror** | A skill-based **reflect** that gives Fireball a second, timing-based answer besides Cascade. |
| 4 | **Bedrock Rampart** | The first **Wall**: it stops Large and Piercing projectiles, which Barrier can't. It completes the defense trinity. |
| 5 | **Gloam Drop** | The first **Lob** from above. It ignores Barrier and Walls, which punishes turtling and rewards lane reads. |
| 6 | **Nullify** | The **counterspell**. In a voice game, hearing the opponent's word and reacting is a fantastic mind game. |
| 7 | **Skybolt Javelin** (+ Wet rule) | Introduces **status combos**: Cascade makes the target Wet, then Storm deals x1.5. It also gives the game a fast, high-skill punish. |
| 8 | **Undertow** | **Forced lane switch**, which creates combos (Undertow into Gloam Drop or Magma Mortar). |
| 9 | **Hollow Bolt** | **Lifesteal / anti-heal** changes the HP economy cheaply, so it is easy to implement. |
| 10 | **Mana Rend** | **Mana pressure** makes the 100-mana pool part of the fight instead of a background meter. |
| 11 | **Twin Fetch** | **Decoys**: it breaks Cascade's homing and baits Nullify, which adds deception. |
| 12 | **Gravity Invert** | A spectacular, cheap-to-build **arena flip** that turns lanes and traps upside down. |

Strong runners-up: Rift Pair (portals), Thorn Snare (lane-denial trap), Starfall (first ultimate), Mirage Swap (made for voice control), Drag Field (bullet time).

### Voice-friendly incantation words

Guidelines:
- Use **2-3 syllables** with a **distinct first consonant** for each word.
- Avoid English homophones and common filler words such as "so", "go" and "no".
- Avoid near-rhymes with the existing words "Pulse", "Barrier", "Fireball" and "Cascade".
- Prefer hard stops (k, t, p, v, z) for speed-critical defensive words.

| Spell | Incantation | Notes |
|---|---|---|
| Phase Step | **"Vanta"** | Hard V; doesn't collide with "Fireball" |
| Gust Shove | **"Tempest"** | Avoid "Gale"/"Gail" (homophones) |
| Aegis Mirror | **"Mirra"** | 2 syllables; distinct from "Barrier" (both end in -r, but the onsets differ) |
| Bedrock Rampart | **"Bastion"** | Plosive B; unique |
| Gloam Drop | **"Umbra"** | Vowel onset; distinct |
| Nullify | **"Negate"** | Clear N + G; not a homophone |
| Skybolt Javelin | **"Voltaro"** | 3 syllables; avoid "bolt" alone (vs "bowl") |
| Undertow | **"Riptide"** | Common word, but rarely spoken by accident |
| Hollow Bolt | **"Sanguis"** | Latin flavor; no common homophone |
| Mana Rend | **"Siphon"** | Avoid "drain" (vs "rain/train") |
| Twin Fetch | **"Doppel"** | Distinct from the "Double" filler word |
| Gravity Invert | **"Inversa"** | 3 syllables |
| *Lane commands* | **"Rise" / "Sink"** | Avoid "up"/"down" (short and easily misheard) and "high"/"low" ("hi") |
| *Detonate (Rolling Globe)* | **"Kaboom"** | Very distinct |
| *Fling (Kinetic Catch)* | **"Return"** | Clear R and T |

Words to **avoid**: "Bolt" (bowl), "Gale" (Gail), "Flare" (flair), "Hex" (hacks/X), "Rain" (rein/reign), "Seal" (ceiling), "Shield" (could be confused with "Barrier"), "Fire" (it is a prefix of "Fireball").

---

## 5. Sources

These pages were found and consulted through web search (snippets and summaries). Mechanics are summarized in my own words, and all spell names above are original.

- Harry Potter: https://harrypotter.fandom.com/wiki/List_of_spells ; https://www.harrypotter.com/features/a-handy-guide-to-the-lesser-known-spells-in-the-wizarding-world ; https://en-academic.com/dic.nsf/enwiki/11591248
- D&D 5e: https://dnd-wiki.org/wiki/SRD5:Spells ; https://www.aidedd.org/dnd-filters/spells-5e.php ; https://www.dndbeyond.com/sources/basic-rules/spells ; https://new.dnd-wiki.org/wiki/SRD5:Sorcerer/Spell
- Magic: The Gathering: https://draftsim.com/mtg-iconic-cards/ ; https://blog.cardkingdom.com/top-20-counterspells-in-magic-the-gathering/ ; https://magic.wizards.com/en/news/card-image-gallery/30th-anniversary-edition
- Elder Scrolls / Skyrim: https://en.uesp.net/wiki/Skyrim:Destruction_Spells ; https://en.uesp.net/wiki/Skyrim:Magic_Overview
- Final Fantasy: https://www.strategywiki.org/wiki/Final_Fantasy_V/Magic_and_skills ; https://samurai-gamers.com/final-fantasy-12-zodiac-age-ffxii/time-magick-list/ ; https://www.rpgsite.net/feature/11511-final-fantasy-1-magic-list-all-ff1-spells-their-effects-how-to-get-more-magic
- Avatar: https://winteriscoming.net/posts/every-type-of-sub-bending-in-avatar-the-last-airbender/2 ; https://www.cbr.com/avatar-history-of-lightning-bending/ ; https://www.slashfilm.com/1526194/avatar-the-last-airbender-powers-explained
- Doctor Strange: https://www.sideshow.com/blog/doctor-strange-spells-the-best-and-most-popular-spells-from-the-sorcerer-supreme/ ; https://comicbook.com/marvel/news/avengers-infinity-war-doctor-strange-spells-used ; https://www.looper.com/597569/all-of-doctor-stranges-powers-and-abilities-explained/
- Lord of the Rings: https://www.cbr.com/lord-of-rings-gandalf-staff-magic-explained/ ; https://www.looper.com/2285917/why-gandalf-forbidden-use-full-power-lord-of-the-rings/
- The Witcher: https://witcher.fandom.com/wiki/Sign ; https://thewitcher3.wiki.fextralife.com/Signs ; https://gamerant.com/witcher-3-what-are-alternate-signs/
- Path of Exile / Diablo: https://pathofexile.fandom.com/wiki/List_of_skill_gems_dealing_spell_damage ; https://www.poewiki.net/wiki/Spells ; https://www.poe2wiki.net/wiki/List_of_skill_gems
- League of Legends: https://www.leagueoflegends.com/en-us/champions/veigar ; https://nexus.leagueoflegends.com/en-us/champion/veigar
- Frieren: https://comicbook.com/anime/news/best-frieren-spells ; https://fictionhorizon.com/frieren-what-is-zoltraak-how-powerful-is-it/ ; https://breezewiki.discard.no/frieren/wiki/Spells
- Fullmetal Alchemist: https://fma.fandom.com/wiki/Alchemy ; https://www.cbr.com/fullmetal-alchemist-most-powerful-alchemy-ranked/
- Naruto: https://comicbook.com/anime/news/naruto-best-ninjutsu-rasengan-chidori ; https://www.watchmojo.com/articles/top-20-jutsu-in-the-naruto-series
- Fairy Tail: https://fairytail.fandom.com/wiki/Dragon_Slayer ; https://fairytail.fandom.com/wiki/Gray_Fullbuster
- Elden Ring / Dark Souls: https://eldenring.wiki.fextralife.com/Sorcery ; https://eldenring.wiki.gg/wiki/Sorceries ; https://darksouls3.wiki.fextralife.com/Sorceries ; https://darksouls3.wiki.fextralife.com/Great+Heavy+Soul+Arrow
- Magicka: https://strategywiki.org/wiki/Magicka/Elements ; https://magicka.fandom.com/wiki/Magicks_(Magicka_1) ; https://www.gameskinny.com/tips/complete-magicka-2-master-spell-combination-guide/
- Noita: https://noita.wiki.gg/wiki/Spells ; https://noita.wiki.gg/wiki/Modifier ; https://noita.wiki.gg/wiki/Spell_Information_Table
- Wizard of Legend: https://wizardoflegend.fandom.com/wiki/Wizard_of_Legend_Wiki ; https://www.en.magicgameworld.com/wizard-of-legend-chaos-arcana-guide/
- Discworld: https://wiki.lspace.org/Octavo ; https://discworld.fandom.com/wiki/Octarine ; https://wiki.lspace.org/Magic
- Earthsea: https://en.wikipedia.org/wiki/Earthsea_(universe) ; https://www.litcharts.com/lit/a-wizard-of-earthsea/symbols/true-names
- Mistborn: https://coppermind.net/wiki/Mistborn_(allomancer) ; https://beyondhogwarts.com/cosmere/books/the-16-allomancer-types-ranked-mistborn
- Kingkiller Chronicle: https://medium.com/electric-thoughts/the-mechanics-of-sympathetic-magic-8f12d4e075c8 ; https://kingkiller.fandom.com/wiki/Magic
- Also drawn from general knowledge (not separately searched): Pokemon moves (Leech Seed, Mirror Coat, Confusion, Sand Attack, Air Cutter), Dota (Rubick, Anti-Mage), JoJo (time stop), Dragon Age (blood magic), WoW (Frostbolt, Ice Block, Regrowth).
