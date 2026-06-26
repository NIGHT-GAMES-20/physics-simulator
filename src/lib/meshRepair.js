/**
 * Check whether an indexed BufferGeometry is watertight.
 * Call this after loadMesh() — geometry must already have an index buffer.
 *
 * @param {THREE.BufferGeometry} geometry
 * @returns {{ isWatertight, openEdges, nonManifoldEdges, totalEdges, triangleCount }}
 */
export function checkWatertight(geometry) {
  if (!geometry.index) {
    // Should never happen after normalizeGeometry(), but handle defensively
    return {
      isWatertight: false, openEdges: 0, nonManifoldEdges: 0,
      totalEdges: 0, triangleCount: 0,
      reason: 'No index buffer — run through loadMesh() first',
    }
  }

  const index = geometry.index
  const triangleCount = index.count / 3

  // Map from "edgeKey" → how many triangles share that edge
  const edgeCount = new Map()

  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i)
    const b = index.getX(i + 1)
    const c = index.getX(i + 2)

    // Each triangle contributes 3 edges
    bumpEdge(edgeCount, a, b)
    bumpEdge(edgeCount, b, c)
    bumpEdge(edgeCount, a, c)
  }

  let openEdges = 0        // count = 1 → hole / boundary
  let nonManifoldEdges = 0 // count > 2 → overlapping faces

  for (const count of edgeCount.values()) {
    if (count === 1) openEdges++
    if (count > 2)  nonManifoldEdges++
  }

  return {
    isWatertight: openEdges === 0 && nonManifoldEdges === 0,
    openEdges,
    nonManifoldEdges,
    totalEdges: edgeCount.size,
    triangleCount,
  }
}

// Store edge with the smaller vertex index always first,
// so edge (5, 2) and edge (2, 5) produce the same key.
function bumpEdge(map, a, b) {
  const key = a < b ? `${a}_${b}` : `${b}_${a}`
  map.set(key, (map.get(key) ?? 0) + 1)
}