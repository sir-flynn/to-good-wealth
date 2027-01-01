const LIGHTS = [
  { position: [-0.6, 1.15, -1.7], intensity: 7, distance: 8 },
  { position: [4.7, 0.9, -0.83], intensity: 1.8, distance: 7 },
  { position: [-3.4, 1.25, -1.9], intensity: 4.5, distance: 9 },
] as const

/** Warm light falling from the rooms onto the terrace, pool and nearest spaces. */
export function LampSpill({ lamps }: { lamps: number }) {
  return LIGHTS.map(({ position, intensity, distance }) => (
    <pointLight key={position.join()} name={`lamp at ${position.join()}`} position={position} color="#ffa552" intensity={intensity * lamps} distance={distance} decay={1.8} />
  ))
}
