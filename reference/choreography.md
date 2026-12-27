# 32-Second Seamless Loop & Particle Choreography

## 1. Synchronized camera orbit

The full loop is `LOOP_DURATION = 32.0` seconds, composed of two identical `16.0s` narrative cycles while the camera completes **3 full 360° revolutions** (`orbitAngle = (t / 32) * 3 * 2π`). Because `3` revolutions and `2` animation cycles both land back at `0` at `t = 32.0s`, the loop is mathematically seamless.

Camera framing:
- `fov = 27°`, `radius = 13.8`, eye-level `y = 1.08`, looking at `(0, 1.50, 0)`.
- Keeping `camera.position.y` low makes the floor carpet at `t = 9.00s` read flat and wide while keeping the tall canopy well framed.

## 2. Beat-by-beat timeline (16s cycle, `u = t % 16`)

| Time (`u`) | Beat | Canopy / Petals | Character |
|---|---|---|---|
| `0.00–3.00s` | Opening & walk | Full quantized voxel-shell blossom canopy at `home` positions | Walks from `x = 2.8` toward the tree (`x = 1.48`) with alternating leg/arm swing |
| `3.00–4.55s` | Directional shedding | Voxels detach in `shedOrder` (right-to-left wave) and arc in a clear stream toward the character | Halts, looks up, braces as petals stream past |
| `4.55–7.05s` | Tornado vortex | 3 bold swirling spiral ribbons form a dense funnel of square cubes around `charX`, compressing slightly before the burst | Lifted off the ground, tumbling inside the funnel; red cap detaches and orbits above |
| `7.05–7.45s` | Radial dandelion burst | Camera-aligned flat pink `CircleGeometry` core (`r = 0.94`) behind character + 68 spaced radial cube ray streaks starting outside `r = 0.88` (cleanly separated from the bare tree), tinted toward `pinkBurstDeep` | Suspended in center, facing the camera directly with both arms raised in a wide V-pose |
| `7.45–8.28s` | Hollow spherical ring | Petals expand onto a thin spherical shell (`r = 1.62`) around the bare tree; every 4th petal hides for an airy ring silhouette | Drops to `y = 0` and enters a deep crouch by `7.90s`; red cap floats at the top apex (`t = 8.00s`) before landing back on head |
| `8.28–9.38s` | Petal rain & floor carpet | Staggered rain settles ~85% of petals onto a wide flat floor carpet (`y = 0.032`, `x ∈ [-2.3, 3.45]`, narrow `z`) by `9.00s`, leaving ~15% gentle stragglers | Stands upright inside the petal carpet, turns toward tree |
| `9.38–12.00s` | Wand sweep & reform | Tight cohesive upward fan originates from the raised wand tip and sweeps petals back to their exact voxel `home` coordinates; instance colors restore cleanly to pastel canopy shades | Kneels/lunges low casting a billowing plume rising from the floor up into the bare branches, then stands as the canopy restores |
| `12.00–16.00s` | Restored hold & walk-out | Complete voxel canopy at rest | Walks back to starting position for the next cycle |

## 3. Deterministic `?t=<seconds>` scrubbing

Because every transform (camera orbit, character pose, cap parenting, petal positions, and burst color restoration) is computed purely as a function of `t` with no frame-to-frame accumulator drift, jumping directly to `?t=7.25` or `?t=12.00` renders the exact same frame as real-time playback. Always restore `mesh.setColorAt(i, m.color)` whenever `burstTint <= 0.001` so jumping past the burst never leaves stale deep-rose tint on the canopy.
