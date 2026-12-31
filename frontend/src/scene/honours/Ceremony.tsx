import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, BoxGeometry, type BufferGeometry, CircleGeometry, type Group, type Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry } from 'three'
import { useGame } from '../../net/store'
import { useSettings } from '../../settings/store'
import { celebrate } from '../celebrations/celebrate'
import { RINGS } from '../layout'
import { keepMoving } from '../pace/leases'
import { live } from '../pieces/live'
import { slotOf, standingAt } from '../pieces/standing'
import { pathPose } from '../pieces/travel'
import { useBoard } from '../store'
import { endRoom, useCeremony } from './room'
import { LASTS_S, poseAt, STILL, TOUCHES } from './plan'

const STILL_S = 4
const CUSHION = 0.13 // its height
const SHOULDER = 0.22 // of a piece, above the cushion
const REACH = 0.27 // from the middle of a piece to its side

/** A box blown up like a cushion: full in the middle, pinched at the corners. */
function cushionShape(): BufferGeometry {
  const box = new BoxGeometry(1, 1, 1, 14, 4, 14)
  const { position } = box.attributes
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i) * 2, position.getY(i) * 2, position.getZ(i) * 2]
    const full = 0.35 + 0.65 * Math.sqrt((1 - x ** 4) * (1 - z ** 4))
    const pinch = 1 - 0.1 * (1 - (x * z) ** 2)
    position.setXYZ(i, x * 0.35 * pinch, (y * full + 1) * CUSHION / 2, z * 0.35 * pinch)
  }
  box.computeVertexNormals()
  return box
}

/** The sword lies along x with its point towards -x, and its flat faces down. */
function useProps() {
  const props = useMemo(() => {
    const blade = new BoxGeometry(0.95, 0.022, 0.085)
    const { position } = blade.attributes
    for (let i = 0; i < position.count; i++) if (position.getX(i) < 0) position.setZ(i, position.getZ(i) * 0.3)
    blade.translate(-0.475, 0, 0)
    return {
      cushion: cushionShape(), blade,
      guard: new BoxGeometry(0.05, 0.05, 0.3), grip: new BoxGeometry(0.2, 0.045, 0.045).translate(0.12, 0, 0), knob: new SphereGeometry(0.036, 12, 8), glow: new CircleGeometry(1, 32),
      velvet: new MeshStandardMaterial({ color: '#7a2452', roughness: 0.85 }),
      steel: new MeshStandardMaterial({ color: '#dfe6ee', roughness: 0.22, metalness: 0.9, emissive: '#c4d2ea', emissiveIntensity: 0.7 }),
      gold: new MeshStandardMaterial({ color: '#e0b050', roughness: 0.35, metalness: 0.8, emissive: '#8a5a10', emissiveIntensity: 0.4 }),
      light: new MeshBasicMaterial({ color: '#ffcf80', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }),
    }
  }, [])
  useEffect(() => () => { for (const prop of Object.values(props)) prop.dispose() }, [props])
  return props
}

/** A few seconds on the board: the piece on a cushion, and a sword that touches one side and then the other. It gives way to a piece that sets off. */
export default function Ceremony({ playerId, onEnd }: { playerId: string; onEnd: () => void }) {
  const props = useProps()
  const all = useRef<Group>(null)
  const cushion = useRef<Group>(null)
  const sword = useRef<Group>(null)
  const glow = useRef<Mesh>(null)
  const begun = useRef(0)
  const still = useSettings((s) => s.reducedMotion)
  const place = useMemo(() => {
    const { players = [] } = useGame.getState().state ?? {}
    const player = players.find(({ id }) => id === playerId)
    if (!player) return null
    const { ring, pos } = player
    return { ring, pos, at: standingAt(player, players), yaw: pathPose(ring, pos).yaw, size: slotOf(player, players).scale * RINGS[ring].pitch }
  }, [playerId])

  useEffect(() => {
    if (!place) return onEnd()
    const rest = keepMoving('honours')
    useCeremony.setState({ playerId })
    const light = setTimeout(() => celebrate({ kind: 'bell', spot: place, mine: playerId === useGame.getState().myId }), still ? 0 : TOUCHES[0] * 1000)
    return () => {
      rest()
      endRoom()
      clearTimeout(light)
      live.raised = { id: '', by: 0 }
    }
  }, [place, playerId])

  useFrame(() => {
    if (!all.current || !cushion.current || !sword.current || !glow.current) return
    begun.current ||= performance.now()
    const elapsed = (performance.now() - begun.current) / 1000 // by the clock, so that a slow device is done as soon as any other
    if (useBoard.getState().moving.includes(playerId) || elapsed >= (still ? STILL_S : LASTS_S)) {
      live.raised = { id: '', by: 0 }
      return onEnd()
    }
    const { here, side, above, lean, light } = still ? STILL : poseAt(elapsed)
    all.current.visible = here > 0.01
    cushion.current.scale.set(here, here, here)
    live.raised = { id: playerId, by: CUSHION * 0.92 * here * (place?.size ?? 1) }
    // Point up while it waits, and laid across a shoulder as it comes down.
    sword.current.position.set(side * REACH, CUSHION + SHOULDER + above, 0.5 * lean)
    sword.current.rotation.set(0, -Math.PI / 2 * lean, -Math.PI / 2 * (1 - lean))
    sword.current.scale.setScalar(Math.max(0.001, here))
    props.light.opacity = light * 0.5 * here
    glow.current.scale.setScalar(0.35 + light * 0.4)
  })

  if (!place) return null
  return (
    <group ref={all} position={place.at} rotation={[0, place.yaw, 0]} scale={place.size} visible={false}>
      <group ref={cushion}>
        <mesh geometry={props.cushion} material={props.velvet} castShadow receiveShadow />
        {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, z]) => <mesh key={`${x}${z}`} geometry={props.knob} material={props.gold} position={[x * 0.34, CUSHION / 2, z * 0.34]} castShadow />)}
      </group>
      <group ref={sword}>
        <mesh geometry={props.blade} material={props.steel} castShadow />
        <mesh geometry={props.guard} material={props.gold} castShadow />
        <mesh geometry={props.grip} material={props.velvet} />
        <mesh geometry={props.knob} material={props.gold} position={[0.24, 0, 0]} />
      </group>
      <mesh ref={glow} geometry={props.glow} material={props.light} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} />
    </group>
  )
}
