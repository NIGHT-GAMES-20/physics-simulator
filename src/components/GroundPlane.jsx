import { RigidBody } from '@react-three/rapier'

export default function GroundPlane() {
  return (
    <RigidBody type="fixed" colliders="cuboid">
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[50, 50]} />
        <meshStandardMaterial color="#444455" />
      </mesh>
    </RigidBody>
  )
}