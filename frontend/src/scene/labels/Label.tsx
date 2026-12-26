import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useId } from 'react'
import { Vector3 } from 'three'
import type { Vec3 } from '../layout'
import { dropLabel, labelElements, useLabels } from './anchors'

const AFTER_CAMERA = -0.5
const EDGE_PX = 8
const point = new Vector3()

interface Props { at: Vec3; title: string; more?: string | null; lit?: boolean }

/** Ordinary text on the page, pinned to a point in the scene. */
export function Label({ at: [x, y, z], title, more = null, lit = false }: Props) {
  const id = useId()
  const { width, height } = useThree(s => s.size)

  useEffect(() => {
    useLabels.setState({ [id]: { at: [x, y, z], title, more, lit } })
  }, [id, x, y, z, title, more, lit])
  useEffect(() => () => dropLabel(id), [id])

  useFrame(({ camera }) => {
    const element = labelElements.get(id)
    if (!element) return
    point.set(x, y, z).project(camera)
    const half = element.offsetWidth / 2 + EDGE_PX
    const left = Math.min(width - half, Math.max(half, ((point.x + 1) / 2) * width))
    const top = Math.max(element.offsetHeight + EDGE_PX, ((1 - point.y) / 2) * height)
    element.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px) translate(-50%, -100%)`
    element.style.visibility = point.z < 1 ? 'visible' : 'hidden'
  }, AFTER_CAMERA)

  return null
}
