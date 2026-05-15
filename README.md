# VECTRIX — Cybersecurity Company Website

A premium, editorial-style website for a fictional cybersecurity company built with vanilla HTML/CSS/JS and Three.js.

## Features

- **Three.js Particle Network** — Interactive 3D threat visualization with pulsing threat nodes, connection lines, and mouse-reactive camera
- **Live Threat Feed** — Auto-updating simulated threat intelligence stream with severity classifications
- **Scroll Animations** — Intersection Observer-based reveal animations
- **Custom Cursor** — Radial glow cursor effect
- **Responsive Design** — Fully responsive across all breakpoints
- **Zero Dependencies** — Pure vanilla stack, Three.js loaded via CDN

## Design Approach

Deliberately avoids typical AI-generated cybersecurity aesthetics:
- Warm color palette (vermillion accent) instead of blue/cyan/neon
- Editorial typography using Space Grotesk + DM Mono
- Asymmetric layouts with visual tension
- Dense, opinionated copywriting
- Brutalist-meets-premium aesthetic

## Tech Stack

- HTML5
- Vanilla CSS (custom properties, grid, flexbox)
- Vanilla JavaScript (ES6+)
- Three.js r128 (CDN)

## Run Locally

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`
