import { useRef, useMemo, useEffect } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Float, MeshDistortMaterial } from '@react-three/drei'
import * as THREE from 'three'

// ─── Robot Fox Body Parts ─────────────────────────────────────
function RobotFox({ mousePos, celebrate }) {
  const groupRef = useRef()
  const headRef  = useRef()
  const tailRef  = useRef()
  const eyeLeftRef  = useRef()
  const eyeRightRef = useRef()
  const { viewport } = useThree()

  // Colors
  const bodyColor  = '#7c5cf2'
  const bodyColor2 = '#5b8af5'
  const accentColor = '#a78bfa'
  const eyeColor    = '#22d3ee'

  useFrame((state) => {
    if (!groupRef.current) return
    const t = state.clock.elapsedTime

    // Idle float
    groupRef.current.position.y = Math.sin(t * 1.2) * 0.08
    groupRef.current.rotation.z = Math.sin(t * 0.8) * 0.03

    // Mouse tracking for head
    if (headRef.current) {
      const targetX = (mousePos.current.x / window.innerWidth - 0.5) * 0.6
      const targetY = -(mousePos.current.y / window.innerHeight - 0.5) * 0.4
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, targetX, 0.05)
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, targetY, 0.05)
    }

    // Tail wag
    if (tailRef.current) {
      tailRef.current.rotation.z = Math.sin(t * 2.5) * 0.4
    }

    // Eye glow pulse
    if (eyeLeftRef.current && eyeRightRef.current) {
      const intensity = 0.8 + Math.sin(t * 3) * 0.2
      eyeLeftRef.current.material.emissiveIntensity = intensity
      eyeRightRef.current.material.emissiveIntensity = intensity
    }

    // Celebrate bounce
    if (celebrate) {
      groupRef.current.position.y += Math.abs(Math.sin(t * 10)) * 0.3
      groupRef.current.rotation.y += 0.05
    }
  })

  return (
    <group ref={groupRef}>
      {/* Body */}
      <mesh position={[0, -0.15, 0]} castShadow>
        <boxGeometry args={[0.55, 0.65, 0.45, 3, 3, 3]} />
        <meshStandardMaterial color={bodyColor} roughness={0.2} metalness={0.6} />
      </mesh>

      {/* Chest panel */}
      <mesh position={[0, -0.1, 0.23]}>
        <planeGeometry args={[0.3, 0.35]} />
        <meshStandardMaterial color={bodyColor2} roughness={0.1} metalness={0.8} />
      </mesh>

      {/* Chest light */}
      <mesh position={[0, -0.05, 0.245]}>
        <circleGeometry args={[0.06, 8]} />
        <meshStandardMaterial color={eyeColor} emissive={eyeColor} emissiveIntensity={1} />
      </mesh>

      {/* Head */}
      <group ref={headRef} position={[0, 0.35, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.5, 0.45, 0.45, 3, 3, 3]} />
          <meshStandardMaterial color={bodyColor} roughness={0.15} metalness={0.65} />
        </mesh>

        {/* Snout */}
        <mesh position={[0, -0.08, 0.22]}>
          <boxGeometry args={[0.2, 0.15, 0.1]} />
          <meshStandardMaterial color={accentColor} roughness={0.3} metalness={0.4} />
        </mesh>

        {/* Eyes */}
        <mesh ref={eyeLeftRef} position={[-0.14, 0.07, 0.23]}>
          <circleGeometry args={[0.07, 8]} />
          <meshStandardMaterial color={eyeColor} emissive={eyeColor} emissiveIntensity={1} />
        </mesh>
        <mesh ref={eyeRightRef} position={[0.14, 0.07, 0.23]}>
          <circleGeometry args={[0.07, 8]} />
          <meshStandardMaterial color={eyeColor} emissive={eyeColor} emissiveIntensity={1} />
        </mesh>

        {/* Ears */}
        <mesh position={[-0.22, 0.28, 0]} rotation={[0, 0, -0.3]}>
          <coneGeometry args={[0.1, 0.22, 4]} />
          <meshStandardMaterial color={bodyColor2} roughness={0.2} metalness={0.7} />
        </mesh>
        <mesh position={[0.22, 0.28, 0]} rotation={[0, 0, 0.3]}>
          <coneGeometry args={[0.1, 0.22, 4]} />
          <meshStandardMaterial color={bodyColor2} roughness={0.2} metalness={0.7} />
        </mesh>

        {/* Antenna */}
        <mesh position={[0, 0.35, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.25, 6]} />
          <meshStandardMaterial color={accentColor} metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh position={[0, 0.48, 0]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshStandardMaterial color={eyeColor} emissive={eyeColor} emissiveIntensity={2} />
        </mesh>
      </group>

      {/* Arms */}
      <mesh position={[-0.36, -0.1, 0]} rotation={[0, 0, 0.3]}>
        <capsuleGeometry args={[0.07, 0.3, 4, 8]} />
        <meshStandardMaterial color={bodyColor2} roughness={0.3} metalness={0.5} />
      </mesh>
      <mesh position={[0.36, -0.1, 0]} rotation={[0, 0, -0.3]}>
        <capsuleGeometry args={[0.07, 0.3, 4, 8]} />
        <meshStandardMaterial color={bodyColor2} roughness={0.3} metalness={0.5} />
      </mesh>

      {/* Legs */}
      <mesh position={[-0.16, -0.6, 0]}>
        <capsuleGeometry args={[0.09, 0.18, 4, 8]} />
        <meshStandardMaterial color={bodyColor} roughness={0.2} metalness={0.6} />
      </mesh>
      <mesh position={[0.16, -0.6, 0]}>
        <capsuleGeometry args={[0.09, 0.18, 4, 8]} />
        <meshStandardMaterial color={bodyColor} roughness={0.2} metalness={0.6} />
      </mesh>

      {/* Tail */}
      <group ref={tailRef} position={[0, -0.15, -0.3]}>
        <mesh position={[0, 0, -0.18]} rotation={[0.8, 0, 0]}>
          <capsuleGeometry args={[0.1, 0.4, 4, 8]} />
          <meshStandardMaterial color={accentColor} roughness={0.3} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.05, -0.5]} rotation={[0.5, 0, 0]}>
          <sphereGeometry args={[0.12, 8, 8]} />
          <meshStandardMaterial color="#f0f0ff" roughness={0.5} metalness={0.1} />
        </mesh>
      </group>

      {/* Shadow plane */}
      <mesh position={[0, -0.78, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.45, 16]} />
        <meshStandardMaterial color="#7c5cf2" transparent opacity={0.15} />
      </mesh>
    </group>
  )
}

// ─── Particle Field ───────────────────────────────────────────
function Particles() {
  const mesh = useRef()
  const count = 40

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      arr[i * 3]     = (Math.random() - 0.5) * 4
      arr[i * 3 + 1] = (Math.random() - 0.5) * 4
      arr[i * 3 + 2] = (Math.random() - 0.5) * 2
    }
    return arr
  }, [])

  useFrame((state) => {
    if (mesh.current) mesh.current.rotation.y = state.clock.elapsedTime * 0.05
  })

  return (
    <points ref={mesh}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#7c5cf2" size={0.025} transparent opacity={0.6} />
    </points>
  )
}

// ─── Exported Canvas Component ────────────────────────────────
export default function PetMascot({ celebrate = false, className = '' }) {
  const mousePos = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const handler = (e) => { mousePos.current = { x: e.clientX, y: e.clientY } }
    window.addEventListener('mousemove', handler)
    return () => window.removeEventListener('mousemove', handler)
  }, [])

  return (
    <div className={`${className}`} style={{ background: 'transparent' }}>
      <Canvas
        camera={{ position: [0, 0, 2.8], fov: 35 }}
        style={{ background: 'transparent' }}
        gl={{ alpha: true, antialias: true }}
      >
        <ambientLight intensity={0.5} />
        <pointLight position={[3, 3, 3]} intensity={1.5} color="#7c5cf2" />
        <pointLight position={[-3, -2, 2]} intensity={0.8} color="#5b8af5" />
        <pointLight position={[0, -3, 0]} intensity={0.3} color="#a78bfa" />

        <Float speed={1.5} rotationIntensity={0.3} floatIntensity={0.5}>
          <RobotFox mousePos={mousePos} celebrate={celebrate} />
        </Float>

        <Particles />
      </Canvas>
    </div>
  )
}
