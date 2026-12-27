# Build Your First PC — 3D Interactive Learning Game

A relaxing, arcade-style 3D web app that teaches how a PC works by letting you build one step by step—no timers, no failure states, just click-to-snap satisfaction and clear beginner explanations.

## Screenshots

### Guided Step-by-Step Building
Each part floats in with a glowing ghost target and a beginner-friendly explanation card. Features procedural PBR motherboard PCB traces, SMD chips, brushed gunmetal heatsinks, a warm oak workbench, and an anti-static green cutting mat.

![Guided step-by-step building](screenshots/01-building.png)

### Power On!
Once everything is connected, press the power button to watch the fans spin, soft RGB glow halos light up, and confetti drop. Includes a realistic 750W 80+ Gold PSU spec sticker, perforated mesh vents, and tempered glass reflections.

![Powered-on PC with RGB lighting and confetti](screenshots/02-powered-on.png)

### Explore & Explode Mode
Pull every part apart in 3D to see how it all fits together, and click any component to re-read its explanation.

![Explode mode view](screenshots/03-explode-mode.png)

## Features

- **10 guided steps:** Motherboard → CPU → Thermal Paste → CPU Cooler → RAM → M.2 SSD → Graphics Card (GPU) → Power Supply (PSU) → Power Cables → Power ON
- **Procedural PBR materials:** Albedo, bump, and roughness maps for the PCB, brushed aluminum/gunmetal, powder-coated steel, oak workbench, and anti-static cutting mat—zero external image downloads
- **Beginner-friendly explanations** for every part: what it is, a real-life analogy, what it does, why it goes in at that step, and a helpful tip
- **Relaxing feedback:** Soft Web Audio sounds (mute toggle included), glowing ghost targets, RGB halos, shockwave rings, particles, and power-on confetti
- **Explore & Explode Mode:** Click any installed part to inspect it again, or explode the PC apart to see how everything fits together

## Project Structure

Zero build step required—native ES modules run directly on GitHub Pages or any local static server.

```text
├── index.html                  # Minimal shell + HUD markup
├── styles/
│   └── main.css                # Theme tokens, responsive layout, animations
├── src/
│   ├── main.js                 # App bootstrap & animation loop
│   ├── config/
│   │   ├── partsInfo.js        # Beginner explanations (ready for localization)
│   │   └── steps.js            # Build order, camera presets, coordinates
│   ├── core/
│   │   ├── scene.js            # Renderer, studio lighting, environment, camera
│   │   ├── audio.js            # Synthesized Web Audio sound effects
│   │   ├── tween.js            # Promise-based tween & easing helpers
│   │   └── particles.js        # Sparks, shockwave ring, confetti
│   ├── materials/
│   │   ├── textures.js         # Procedural PBR canvas texture generators
│   │   └── materials.js        # Shared PBR materials & RGB halo registry
│   ├── models/
│   │   ├── primitives.js       # Shared geometry & 9-blade RGB fan builder
│   │   ├── workbench.js        # Oak desk, cutting mat, screw tray, screwdriver
│   │   ├── case.js             # PC case, mesh vents, glass panel, power button
│   │   ├── motherboard.js      # ATX motherboard with PBR PCB & VRM heatsinks
│   │   ├── cpuAndCooling.js    # CPU, thermal paste, syringe, tower cooler
│   │   ├── memoryAndStorage.js # DDR5 RAM sticks & M.2 NVMe SSD
│   │   ├── gpu.js              # Triple-fan GPU with PCB, backplate & RGB bar
│   │   ├── psu.js              # 750W 80+ Gold PSU with rail spec sticker
│   │   └── cables.js           # Animated 24-pin, CPU 8-pin, GPU power cables
│   └── game/
│       ├── ui.js               # Info card, step list, progress bar, toasts
│       └── controller.js       # State machine, raycasting, explore & explode
└── vendor/
    └── three/                  # Vendored Three.js r147 (works offline)
```

## How to Run Locally

Because the app uses ES modules, serve the folder with any static HTTP server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Controls

- **Click** the floating part (or press the main button / `Space` / `Enter`) to install it
- **Drag** to rotate · **Scroll / pinch** to zoom
- **🎥** Reset camera · **🔊** Toggle sound · **💥 Explode** (available after completing the build)

## Future Vision

This prototype is the first step toward a full **PC Builder Simulator** focused on deep, stress-free learning. Planned ideas include:

- **More detailed 3D models** (importing higher-detail `.glb` assets created in Blender)
- **More hardware choices** (different cases, motherboards, GPUs, coolers, and storage types)
- **Cause-and-effect experiments** (seeing what happens if you forget thermal paste, mismatch parts, or change airflow)
- **Additional learning modules** beyond PCs (such as an animated 4-stroke car engine)
