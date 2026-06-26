import { useState, useEffect, useCallback } from 'react'
import { useThree } from '@react-three/fiber'
import { TransformControls } from '@react-three/drei'
import { DoubleSide } from 'three'
import useMeshStore from '../store/meshStore'

// One mesh entry — handles its own TransformControls
function MeshEntry({ obj }) {
  // Callback ref instead of useRef: React calls this with the Three.js Group
  // object the moment it mounts, which sets state and triggers a re-render.
  // That re-render is what makes the `groupObject &&` guard below actually
  // work — useRef().current is null during the first render and never causes
  // a re-render when it changes, so TransformControls would never appear.
  const [groupObject, setGroupObject] = useState(null)

  const selectedId      = useMeshStore((s) => s.selectedId)
  const transformMode   = useMeshStore((s) => s.transformMode)
  const selectObject    = useMeshStore((s) => s.selectObject)
  const updateTransform = useMeshStore((s) => s.updateTransform)
  const { scene }       = useThree()

  const isSelected = obj.id === selectedId

  // Sync initial transform from store → group once the group is available.
  // Runs again if the group object itself changes (e.g. component remounts).
  useEffect(() => {
    if (!groupObject) return
    groupObject.position.set(...obj.position)
    groupObject.rotation.set(...obj.rotation)
    groupObject.scale.set(...obj.scale)
  }, [groupObject, obj.position, obj.rotation, obj.scale]) // intentionally only on mount — TransformControls owns it after that

  // Write transform back to store when the gizmo stops dragging,
  // and re-enable OrbitControls in the same handler (no more onMouseUp2).
  const onMouseUp = useCallback(() => {
    if (!groupObject) return
    const p = groupObject.position
    const r = groupObject.rotation
    const s = groupObject.scale
    updateTransform(
      obj.id,
      [p.x, p.y, p.z],
      [r.x, r.y, r.z],
      [s.x, s.y, s.z],
    )
    // Re-enable orbit here — not in a separate onMouseUp2 (that prop doesn't exist)
    const orbit = scene.getObjectByName('orbitControls')
    if (orbit) orbit.enabled = true
  }, [groupObject, obj.id, updateTransform, scene])

  const onMouseDown = useCallback(() => {
    const orbit = scene.getObjectByName('orbitControls')
    if (orbit) orbit.enabled = false
  }, [scene])

  return (
    <>
      <group
        ref={setGroupObject}   // callback ref → triggers re-render on mount
        onClick={(e) => { e.stopPropagation(); selectObject(obj.id) }}
      >
        <mesh geometry={obj.renderGeometry} castShadow receiveShadow>
          <meshStandardMaterial
            color={isSelected ? '#5599ff' : '#4477cc'}
            roughness={0.4}
            metalness={0.3}
            side={DoubleSide}
            emissive={isSelected ? '#112244' : '#000000'}
          />
        </mesh>
      </group>

      {/* TransformControls only when selected AND the group is mounted.
          groupObject comes from state, so this condition triggers a proper
          re-render — unlike groupRef.current which would always be stale. */}
      {isSelected && groupObject && (
        <TransformControls
          object={groupObject}
          mode={transformMode}
          onMouseDown={onMouseDown}
          onMouseUp={onMouseUp}
        />
      )}
    </>
  )
}

export default function ImportedObject() {
  const objects      = useMeshStore((s) => s.objects)
  const selectObject = useMeshStore((s) => s.selectObject)

  return (
    // Click on empty scene background → deselect
    <group onClick={(e) => { if (e.object.type === 'Mesh') return; selectObject(null) }}>
      {objects.map((obj) => (
        <MeshEntry key={obj.id} obj={obj} />
      ))}
    </group>
  )
}