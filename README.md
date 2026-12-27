# Build Your First PC — 3D Interactive Learning Game

A relaxing, arcade-style 3D web app that teaches how a PC works by letting you build one step by step—no timers, no failure states, just click-to-snap satisfaction and clear beginner explanations.

## Screenshots

### Guided Step-by-Step Building
Each part floats in with a glowing ghost target and a beginner-friendly explanation card.

![Guided step-by-step building](screenshots/01-building.png)

### Power On!
Once everything is connected, press the power button to watch the fans spin, RGB light up, and confetti drop.

![Powered-on PC with RGB lighting and confetti](screenshots/02-powered-on.png)

### Explore & Explode Mode
Pull every part apart in 3D to see how it all fits together, and click any component to re-read its explanation.

![Explode mode view](screenshots/03-explode-mode.png)

## Features

- **10 guided steps:** Motherboard → CPU → Thermal Paste → CPU Cooler → RAM → M.2 SSD → Graphics Card (GPU) → Power Supply (PSU) → Power Cables → Power ON
- **Detailed procedural 3D hardware** built with Three.js (no external 3D models or build step required)
- **Beginner-friendly explanations** for every part: what it is, a real-life analogy, what it does, why it goes in at that step, and a helpful tip
- **Relaxing feedback:** Soft Web Audio sounds (mute toggle included), glowing ghost targets, shockwave rings, particles, and power-on confetti
- **Explore & Explode Mode:** Click any installed part to inspect it again, or explode the PC apart to see how everything fits together

## How to Run Locally

Just open `index.html` in any modern web browser—everything (including Three.js) is self-contained in that single file.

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

