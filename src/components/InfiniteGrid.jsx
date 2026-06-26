import { useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Grid, Html, Line } from '@react-three/drei'

const LABEL_COUNT    = 8
const MIN_CAM_HEIGHT = 0.5
const AXIS_LENGTH    = 1000

function pickInterval(h) {
  if (h < 2)   return 1
  if (h < 5)   return 2
  if (h < 15)  return 5
  if (h < 40)  return 10
  if (h < 100) return 20
  if (h < 300) return 50
  return 100
}

function DistanceLabel({ position, text }) {
  return (
    <Html position={position} center style={{ pointerEvents: 'none' }}>
      <span style={{
        color: 'rgba(255,255,255,0.45)',
        fontSize: 10,
        fontFamily: 'monospace',
        whiteSpace: 'nowrap',
        userSelect: 'none',
      }}>
        {text}
      </span>
    </Html>
  )
}

export default function InfiniteGrid() {
  const { camera } = useThree()
  const [labelData, setLabelData] = useState([])
  const lastSnap = useRef({ cx: null, cz: null, interval: null })

  useFrame(() => {
    const h        = camera.position.y
    const interval = pickInterval(Math.abs(h))

    // Snap to nearest grid line — determines WHICH labels appear, not where they sit
    const cx = Math.round(camera.position.x / interval) * interval
    const cz = Math.round(camera.position.z / interval) * interval

    const prev = lastSnap.current
    if (cx === prev.cx && cz === prev.cz && interval === prev.interval) return
    lastSnap.current = { cx, cz, interval }

    if (Math.abs(h) < MIN_CAM_HEIGHT) { setLabelData([]); return }

    const next = [{ key: 'origin', position: [0, 0.02, 0], text: '0' }]

    for (let i = -LABEL_COUNT; i <= LABEL_COUNT; i++) {
      if (i === 0) continue

      const wx = cx + i * interval
      const wz = cz + i * interval
      const fmt = (v) => v.toFixed(v % 1 === 0 ? 0 : 1) + 'm'

      // X axis labels — always pinned to Z=0 (the world X axis line)
      next.push({ key: `x${i}`, position: [wx, 0.02, 0], text: fmt(wx) })

      // Z axis labels — always pinned to X=0 (the world Z axis line)
      next.push({ key: `z${i}`, position: [0, 0.02, wz], text: fmt(wz) })
    }
    setLabelData(next)
  })

  return (
    <>
      <Grid
        args={[1, 1]} cellSize={1} cellThickness={0.4} cellColor="#2a2a3a"
        sectionSize={5} sectionThickness={0.8} sectionColor="#3a3a5a"
        fadeDistance={120} fadeStrength={2} infiniteGrid followCamera
      />
      <Grid
        args={[1, 1]} cellSize={10} cellThickness={0.3} cellColor="#1e1e30"
        sectionSize={50} sectionThickness={0.6} sectionColor="#282840"
        fadeDistance={500} fadeStrength={1.5} infiniteGrid followCamera
      />

      {/* World axis lines through origin */}
      <Line points={[[-AXIS_LENGTH, 0.003, 0], [AXIS_LENGTH, 0.003, 0]]}
            color="#ff4444" lineWidth={1} transparent opacity={0.35} />
      <Line points={[[0, 0.003, -AXIS_LENGTH], [0, 0.003, AXIS_LENGTH]]}
            color="#4488ff" lineWidth={1} transparent opacity={0.35} />

      {/* Origin dot */}
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.04, 0.08, 16]} />
        <meshBasicMaterial color="#ffffff" opacity={0.4} transparent />
      </mesh>

      {labelData.map(({ key, position, text }) => (
        <DistanceLabel key={key} position={position} text={text} />
      ))}
    </>
  )
}