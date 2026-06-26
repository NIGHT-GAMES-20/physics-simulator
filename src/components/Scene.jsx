import { Suspense } from 'react'
import { Canvas }        from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Physics }       from '@react-three/rapier'
import GroundPlane       from './GroundPlane'
import ImportedObject    from './importedObject'
import DropZone          from './DropZone'
import ObjectList        from './ObjectList'
import InfiniteGrid      from './InfiniteGrid'
import useMeshStore      from '../store/meshStore'

// Keyboard shortcuts for transform mode
import { useEffect } from 'react'

function KeyboardShortcuts() {
  const setTransformMode = useMeshStore((s) => s.setTransformMode)
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT') return
      if (e.key === 'w' || e.key === 'W') setTransformMode('translate')
      if (e.key === 'e' || e.key === 'E') setTransformMode('rotate')
      if (e.key === 'r' || e.key === 'R') setTransformMode('scale')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setTransformMode])
  return null
}

export default function Scene() {
  return (
    <>
      <DropZone />
      <ObjectList />
      <KeyboardShortcuts />

      <Canvas
        shadows
        camera={{ position: [6, 5, 10], fov: 60 }}
        style={{ width: '100vw', height: '100vh', background: '#0e0e1a' }}
      >
        <ambientLight intensity={0.35} />
        <directionalLight
          position={[10, 14, 6]}
          intensity={1.6}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-far={200}
          shadow-camera-left={-30}
          shadow-camera-right={30}
          shadow-camera-top={30}
          shadow-camera-bottom={-30}
        />

        <InfiniteGrid />

        <Suspense fallback={null}>
          <Physics gravity={[0, -9.81, 0]}>
            <GroundPlane />
            <ImportedObject />
          </Physics>
        </Suspense>

        <OrbitControls
          name="orbitControls"
          makeDefault
          minDistance={0.5}
          maxDistance={500}
        />
      </Canvas>
    </>
  )
}