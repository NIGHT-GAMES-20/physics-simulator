import * as THREE from 'three'

// ── Triangle budgets ──────────────────────────────────────────────────────────
// Tune these if needed. Render budget only matters for meshes above 50k tris.
// Physics budget directly affects Step 0.4 (mass props) and 0.5 (decomposition)
// speed — lower is faster but less accurate. 2000–4000 is the practical sweet spot.

export const RENDER_BUDGET  = 50_000
export const PHYSICS_BUDGET = 3_000

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Split one geometry into two LOD copies.
 *
 * @param {THREE.BufferGeometry} geometry   Indexed, normalized (from loadMesh())
 * @returns {{ renderGeo, physicsGeo, stats }}
 *   renderGeo   — for ImportedObject visual display
 *   physicsGeo  — for mass-property calc and convex decomposition
 *   stats       — triangle counts for the debug panel
 */
export function createMeshLODs(geometry) {
  if (!geometry.index) {
    throw new Error('createMeshLODs requires an indexed geometry — run loadMesh() first.')
  }

  const originalCount = geometry.index.count / 3

  // Render mesh —
  // If already under budget, just clone (clone is necessary so render and
  // physics meshes are independent objects with their own dispose() lifecycle).
  const renderGeo = originalCount > RENDER_BUDGET
    ? decimateByVertexClustering(geometry, RENDER_BUDGET)
    : geometry.clone()

  // Physics mesh —
  // Always decimate from the *original* (not from renderGeo) so that
  // shape information lost in the render decimation doesn't cascade down.
  const physicsGeo = decimateByVertexClustering(geometry, PHYSICS_BUDGET)

  return {
    renderGeo,
    physicsGeo,
    stats: {
      original: originalCount,
      render:   renderGeo.index.count  / 3,
      physics:  physicsGeo.index.count / 3,
    },
  }
}

// ── Vertex-clustering decimation ──────────────────────────────────────────────
//
// Algorithm in plain English:
//   1. Divide the mesh's bounding box into an N×N×N grid of cells.
//   2. Every original vertex gets assigned to the cell it falls inside.
//   3. Each cell contributes exactly one output vertex (the centroid of all
//      original vertices that landed in it).
//   4. Rebuild the triangle index buffer using these cell representatives.
//   5. Discard any triangle where two or more corners landed in the same cell
//      (degenerate — would have zero area).
//
// The grid resolution N is derived from the target triangle count:
//   On a manifold mesh, V ≈ T/2  (Euler characteristic for a closed surface).
//   We want N³ cells ≈ T/2,  so  N = ⌈∛(T/2)⌉.
//
// Time complexity:  O(V + T)  — linear, very fast.
// Quality:          Lower than QEM (Quadric Error Metrics), but topology is
//                   cleaner for convex decomposition, which is what matters here.

function decimateByVertexClustering(geometry, targetTriangles) {
  const currentTriangles = geometry.index.count / 3

  // Already small enough — clone and return early.
  if (currentTriangles <= targetTriangles) return geometry.clone()

  const pos = geometry.attributes.position
  const idx = geometry.index

  // ── Bounding box ──────────────────────────────────────────────────────────
  geometry.computeBoundingBox()
  const bbox = geometry.boundingBox
  const size = new THREE.Vector3()
  bbox.getSize(size)

  // ── Grid resolution ───────────────────────────────────────────────────────
  const N = Math.max(2, Math.ceil(Math.cbrt(targetTriangles / 2)))

  // Safe cell dimensions — guard against flat/degenerate bounding boxes
  // (e.g. a perfectly flat plane has size.y = 0).
  const dx = size.x > 1e-10 ? size.x / N : 1
  const dy = size.y > 1e-10 ? size.y / N : 1
  const dz = size.z > 1e-10 ? size.z / N : 1

  // ── Pass 1 — assign vertices to cells ─────────────────────────────────────
  // cellData: cellKey  →  { sx, sy, sz, count, newIdx }
  //   sx/sy/sz  accumulate for centroid averaging
  //   count     how many original vertices landed in this cell
  //   newIdx    assigned in Pass 2

  const cellData   = new Map()
  const vtxToCell  = new Uint32Array(pos.count)  // original vertex i → cell key
  const vtx        = new THREE.Vector3()

  for (let i = 0; i < pos.count; i++) {
    vtx.fromBufferAttribute(pos, i)

    // Clamp to [0, N-1] to handle vertices exactly on the max boundary.
    const cx = Math.min(Math.floor((vtx.x - bbox.min.x) / dx), N - 1)
    const cy = Math.min(Math.floor((vtx.y - bbox.min.y) / dy), N - 1)
    const cz = Math.min(Math.floor((vtx.z - bbox.min.z) / dz), N - 1)

    // Flatten 3D cell coordinate into a single integer key.
    // Safe up to N=1290 before overflowing a 32-bit int (N³ < 2³²).
    const key = cx + cy * N + cz * N * N

    let cell = cellData.get(key)
    if (!cell) {
      cell = { sx: 0, sy: 0, sz: 0, count: 0, newIdx: -1 }
      cellData.set(key, cell)
    }

    cell.sx += vtx.x
    cell.sy += vtx.y
    cell.sz += vtx.z
    cell.count++

    vtxToCell[i] = key
  }

  // ── Pass 2 — assign output indices and build position array ───────────────

  const newPositions = []
  let   nextIdx      = 0

  for (const cell of cellData.values()) {
    cell.newIdx = nextIdx++
    newPositions.push(
      cell.sx / cell.count,
      cell.sy / cell.count,
      cell.sz / cell.count,
    )
  }

  // ── Pass 3 — rebuild triangles, discard degenerates ───────────────────────

  const newIndices = []

  for (let i = 0; i < idx.count; i += 3) {
    const a = cellData.get(vtxToCell[idx.getX(i    )]).newIdx
    const b = cellData.get(vtxToCell[idx.getX(i + 1)]).newIdx
    const c = cellData.get(vtxToCell[idx.getX(i + 2)]).newIdx

    // Two corners in the same cell → triangle collapses to a line or point.
    // Drop it — it would break the winding order and produce zero-area faces.
    if (a === b || b === c || a === c) continue

    newIndices.push(a, b, c)
  }

  // ── Assemble output geometry ───────────────────────────────────────────────

  const out = new THREE.BufferGeometry()

  out.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(newPositions, 3),
  )

  // Use Uint32 if vertex count exceeds the Uint16 limit (65535).
  out.setIndex(
    nextIdx > 65535
      ? new THREE.Uint32BufferAttribute(newIndices, 1)
      : new THREE.Uint16BufferAttribute(newIndices, 1),
  )

  out.computeVertexNormals()
  out.computeBoundingBox()
  out.computeBoundingSphere()

  return out
}