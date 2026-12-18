# Explore Ethiopia — Interactive 3D Historical & Cultural Experience

An editorial, scroll-choreographed 3D documentary and cultural archive built with React, Vite, Three.js (`@react-three/fiber` & `@react-three/drei`), GSAP ScrollTrigger, Framer Motion, and Tailwind CSS.

## Key Features

- **Scroll-Driven 3D Historical Journey:** Continuous Catmull-Rom camera arcs, directional shadows, HDRI lighting, and dynamic atmospheric fog across five Ethiopian heritage destinations:
  1. **Lalibela** — Bete Giyorgis monolithic cruciform sanctuary & sunken volcanic courtyard
  2. **Aksum** — Carved multi-story Aksumite granite stelae & fallen Great Stele plaza
  3. **Gondar** — Fasil Ghebbi basalt castle keep with egg-domed corner towers & battlements
  4. **Harar Jugol** — Fortified coral-stone Jugol gatehouse & pigmented *Ge Gar* alleyway
  5. **Tiya** — Megalithic basalt stelae carved with ceremonial sword & geometric reliefs
- **Draco-Compressed GLB Asset Pipeline:** Custom historically informed architectural GLB models generated via Three.js & `@gltf-transform` (`scripts/`) using CC0 PBR stone, granite, coral, and highland terrain textures from Poly Haven (`public/models/CREDITS.md`).
- **Destination Explorer & Historical Dossier Modal:** Circuit filters, editorial exhibition grid, and detailed provenance dossiers with direct 3D & map jumps.
- **Ethiopian Cultural Heritage Showcase:** Six-chapter living culture exhibition covering *Buna* coffee ceremonies, *Shemma & Tibeb* textiles, *Krar & Eskista*, *Timkat & Meskel*, *Injera & Mesob* cuisine, and *Ge'ez Branna* manuscripts.
- **Interactive Geography Map:** Projected SVG map of Ethiopia and the Great Rift Valley with coordinate markers and circuit filtering, prepared for future 3D DEM terrain integration.

## Scripts

```bash
npm install
npm run dev      # Start Vite development server
npm run build    # Build production bundle
npm run preview  # Preview production build
```

To regenerate the Draco-compressed GLB models from the procedural build scripts (requires cached Poly Haven CC0 textures via `node scripts/fetch-polyhaven-assets.mjs`):

```bash
node scripts/fetch-polyhaven-assets.mjs
node scripts/build-all-models.mjs
```
