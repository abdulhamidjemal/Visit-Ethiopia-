# Historical 3D Models Directory

Place optimized `.glb` or `.gltf` historical architecture assets here when ready for Phase 2.

Suggested naming convention:
- `lalibela.glb`
- `aksum.glb`
- `gondar.glb`
- `harar-jugol.glb`
- `tiya.glb`

## Integration Steps
1. Optimize models using `gltf-transform` (Draco mesh compression + KTX2/WebP textures, target < 5 MB per monument).
2. Update `threeConfig.modelUrl` in `src/data/destinations.js` (e.g. `modelUrl: '/models/lalibela.glb'`).
3. `DestinationModelSlot.jsx` and `GltfModelSlot.jsx` will automatically load, normalize bounding scale, center, and render the 3D model in place of the exhibition visual plate.
