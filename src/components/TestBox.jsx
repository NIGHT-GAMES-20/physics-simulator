import { RigidBody } from '@react-three/rapier'

export default function TestBox() {
  return (
    <RigidBody position={[0, 6, 0]} colliders="cuboid">
      <mesh castShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="orange" />
      </mesh>
    </RigidBody>
  )
}