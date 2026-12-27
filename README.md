# pixel-loop

A shareable agent skill for building low-resolution **pixel-art / voxel 3D** web animations in Three.js — featuring stepped cel shading, a pure white void, soft fading floor reflections, a continuously orbiting camera, and a looping cherry-blossom particle choreography (shed → spiral tornado vortex → radial burst → hollow sphere → floor trail → wand-sweep reform).

Inspired by Aditya Induraj's *"carried away"* pixel-3D loop.

## Install

Unzip `pixel-loop.zip` and place the `pixel-loop/` folder in your agent's skills directory:

- **Cursor**: `~/.cursor/skills/pixel-loop/`
- **Claude Code**: `~/.claude/skills/pixel-loop/`
- **Codex**: `~/.codex/skills/pixel-loop/`
- **Generic / project-local**: `./.agents/skills/pixel-loop/` or anywhere your agent reads `SKILL.md`

## Quickstart (run the starter directly)

No npm install or bundler required — Three.js (MIT) is vendored in `starter/vendor/`.

```bash
python3 pixel-loop/scripts/new-project.py my-carried-away --title "Carried Away"
cd my-carried-away
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

### Keyboard & URL controls (zero visible UI)
- `Space`: pause / resume
- `ArrowLeft` / `ArrowRight`: step backward / forward by 0.25s
- `?t=5.5`: open frozen at an exact timestamp (seconds)

## Verify with headless Chrome

Requires Python Playwright and Chrome/Chromium:

```bash
python3 pixel-loop/scripts/screenshot.py my-carried-away --out shots
```

Captures 9 key animation phases and fails on any console or page error.

## Contents

- `SKILL.md` — Agent instructions and workflow
- `starter/` — Working offline Three.js recreation of the 32s seamless loop
- `scripts/new-project.py` — Scaffolds a new project from `starter/`
- `scripts/screenshot.py` — Headless Chrome verification & side-by-side comparison generator
- `reference/` — Technical notes on the pixel-3D pipeline, particle choreography, and voxel/character design
- `LICENSE` — MIT License (vendored Three.js license is in `starter/vendor/three-LICENSE.txt`)
