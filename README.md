# Physics Engine

A web-based 3D physics simulation built with **React Three Fiber**, **Rapier Physics**, and **Vite**. Import 3D models (STL, OBJ, GLB/GLTF) and simulate them with realistic physics including gravity, collisions, and rigid body dynamics.

## Features

- **Mesh Import**: Drag & drop or click to load STL, OBJ, GLB, GLTF files
- **Automatic LOD Generation**: Creates optimized render & physics meshes via vertex clustering decimation
- **Watertightness Validation**: Checks mesh topology for physics suitability
- **Real-time Physics**: Powered by Rapier (WASM) via `@react-three/rapier`
- **Interactive Controls**: Transform gizmos (translate/rotate/scale) with keyboard shortcuts (W/E/R)
- **Infinite Grid**: Adaptive grid with distance labels that follow the camera
- **Debug Overlay**: Triangle counts, watertight status, decimation stats

## Tech Stack

| Layer | Technology |
|-------|------------|
| Rendering | React Three Fiber (Three.js) |
| Physics | Rapier (via @react-three/rapier) |
| UI/Helpers | @react-three/drei |
| State | Zustand |
| Build | Vite |
| Language | JavaScript (ESM) |

## Project Structure

```
physics-engine/
├── public/
├── src/
│   ├── components/
│   │   ├── Scene.jsx           # Main canvas, lights, physics world
│   │   ├── DropZone.jsx        # File drag-drop + load button
│   │   ├── ImportedObject.jsx  # Renders loaded meshes + transform gizmos
│   │   ├── GroundPlane.jsx     # Static physics ground
│   │   ├── InfiniteGrid.jsx    # Adaptive grid with axis labels
│   │   ├── ObjectList.jsx      # Sidebar: object list + transform mode buttons
│   │   ├── DebugOverlay.jsx    # (Empty - placeholder for debug UI)
│   │   └── TestBox.jsx         # Demo dynamic rigid body
│   ├── engine/
│   │   ├── convexDecomposition.js  # (Empty - placeholder for V-HACD)
│   │   ├── meshProperties.js       # (Empty - placeholder for mass props)
│   │   └── rigidBodyFactory.js     # (Empty - placeholder for body creation)
│   ├── lib/
│   │   ├── loadMesh.js         # Loads STL/OBJ/GLTF → normalized BufferGeometry
│   │   ├── meshDecimate.js     # Vertex-clustering decimation (render + physics LODs)
│   │   └── meshRepair.js       # Watertightness check (edge manifoldness)
│   ├── store/
│   │   └── meshStore.js        # Zustand store: objects, selection, transform mode
│   ├── modules/                # (Empty)
│   ├── App.jsx                 # Root component
│   ├── main.jsx                # Entry point
│   └── index.css / App.css     # Global styles
├── index.html
├── package.json
├── vite.config.js
└── eslint.config.js
```

## Getting Started

### Prerequisites
- Node.js 18+
- npm / pnpm / yarn

### Install & Run

```bash
# Install dependencies
npm install

# Start dev server (http://localhost:5173)
npm run dev

# Production build
npm run build

# Preview production build
npm run preview

# Lint
npm run lint
```

## Usage

1. **Load a mesh**: Click "📂 Add object" or drag a `.stl`, `.obj`, `.glb`, `.gltf` file anywhere on the canvas
2. **Select object**: Click a mesh in the viewport or the sidebar list
3. **Transform**: Press **W** (translate), **E** (rotate), **R** (scale) — then drag gizmo handles
4. **Physics**: Objects fall onto the ground plane with gravity (9.81 m/s²)
5. **Camera**: OrbitControls — left drag = orbit, right drag = pan, scroll = zoom

## Mesh Processing Pipeline

```
File (STL/OBJ/GLTF)
       │
       ▼
loadMesh.js          →  Load, merge, center, normalize to 2m radius sphere
       │
       ▼
checkWatertight()    →  Count open/non-manifold edges
       │
       ▼
createMeshLODs()     →  Vertex-clustering decimation
       │
       ├─ renderGeo  →  ≤ 50,000 triangles (visual)
       └─ physicsGeo →  ≤ 3,000 triangles (collision/mass props)
```

### Decimation Algorithm (meshDecimate.js)

- **Vertex Clustering**: Divides bounding box into N×N×N grid, averages vertices per cell
- **Target triangles → Grid resolution**: `N = ceil(cbrt(targetTris / 2))`
- **Degenerate removal**: Drops triangles where ≥2 corners map to same cell
- **Output**: New indexed BufferGeometry with recomputed normals/bounds

## Physics Architecture (Current State)

| Component | Status |
|-----------|--------|
| Ground plane (static) | ✅ Implemented in `GroundPlane.jsx` |
| Imported mesh physics | ⚠️ **Missing** — `rigidBodyFactory.js` & `convexDecomposition.js` are empty |
| TestBox (dynamic cube) | ✅ Works as reference |

> **Note**: Imported objects currently have **visual meshes only** — no collision bodies are created. The `physicsGeometry` is generated but not used. See `ImportedObject.jsx` — it renders `<mesh>` without a `<RigidBody>` wrapper.

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| **W** | Translate mode |
| **E** | Rotate mode |
| **R** | Scale mode |
| Click empty space | Deselect object |

## Known Issues / TODOs

- [ ] **Physics for imported meshes** — Implement `rigidBodyFactory.js` to create Rapier colliders from `physicsGeometry` (trimesh or convex decomposition)
- [ ] **Convex decomposition** — Implement `convexDecomposition.js` (V-HACD) for concave shapes
- [ ] **Mass properties** — Implement `meshProperties.js` (volume, inertia tensor, center of mass)
- [ ] **Loader stuck fix** — ✅ Fixed: `setLoading(false)` added to success path in `DropZone.jsx`
- [ ] **DebugOverlay** — Add real-time physics stats (contacts, velocity, etc.)

## License

MIT
