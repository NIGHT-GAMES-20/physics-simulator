import * as THREE from 'three'
import { STLLoader }  from 'three/examples/jsm/loaders/STLLoader.js'
import { OBJLoader }  from 'three/examples/jsm/loaders/OBJLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { mergeVertices, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// All imported models are normalized to fit inside a sphere of this radius (metres).
// This prevents the "this model is 10x bigger than the teapot" problem.
const NORMALIZE_RADIUS = 2.0

export async function loadMesh(file) {
  const ext = file.name.split('.').pop().toLowerCase()
  const url = URL.createObjectURL(file)

  try {
    let raw

    switch (ext) {
      case 'stl':               raw = await loadSTL(url);  break
      case 'obj':               raw = await loadOBJ(url);  break
      case 'glb': case 'gltf': raw = await loadGLTF(url); break
      default: throw new Error(`Unsupported format: .${ext}`)
    }

    return normalizeGeometry(raw)

  } finally {
    URL.revokeObjectURL(url)
  }
}

function loadSTL(url) {
  return new Promise((resolve, reject) =>
    new STLLoader().load(url, resolve, undefined, reject)
  )
}

async function loadOBJ(url) {
  const group = await new Promise((resolve, reject) =>
    new OBJLoader().load(url, resolve, undefined, reject)
  )
  return extractFromGroup(group)
}

async function loadGLTF(url) {
  const gltf = await new Promise((resolve, reject) =>
    new GLTFLoader().load(url, resolve, undefined, reject)
  )
  return extractFromGroup(gltf.scene)
}

function extractFromGroup(group) {
  const geometries = []
  group.updateWorldMatrix(true, true)

  group.traverse((node) => {
    if (!node.isMesh || !node.geometry) return
    const geo = node.geometry.clone()
    geo.applyMatrix4(node.matrixWorld)
    const posOnly = new THREE.BufferGeometry()
    posOnly.setAttribute('position', geo.getAttribute('position'))
    if (geo.index) posOnly.setIndex(geo.index)
    geometries.push(posOnly)
  })

  if (geometries.length === 0) throw new Error('No mesh geometry found in this file.')
  if (geometries.length === 1) return geometries[0]

  const merged = mergeGeometries(geometries, false)
  if (!merged) throw new Error('Failed to merge geometry parts.')
  return merged
}

function normalizeGeometry(geometry) {
  let geo = mergeVertices(geometry, 1e-4)
  geo.computeVertexNormals()
  geo.center()
  geo.computeBoundingSphere()

  // Scale so the bounding sphere radius == NORMALIZE_RADIUS
  const r = geo.boundingSphere.radius
  if (r > 1e-10) {
    const scale = NORMALIZE_RADIUS / r
    geo.scale(scale, scale, scale)
  }

  geo.computeBoundingBox()
  geo.computeBoundingSphere()
  return geo
}