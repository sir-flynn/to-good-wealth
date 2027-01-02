import { BufferAttribute, BufferGeometry } from 'three'
import { fromGeometry, type Shape } from '../shape'
import { heightAt, type Survey } from './survey'

/** The surveyed ground as triangles. */
export function layGround(survey: Survey): Shape {
  const { cx, cz } = survey
  const position = new Float32Array(cx.length * cz.length * 3)
  const index: number[] = []
  cz.forEach((z, j) => cx.forEach((x, i) => {
    const n = j * cx.length + i
    position.set([x, heightAt(survey, i, j), z], n * 3)
    if (i < cx.length - 1 && j < cz.length - 1) index.push(n, n + cx.length, n + 1, n + 1, n + cx.length, n + cx.length + 1)
  }))
  const ground = new BufferGeometry().setAttribute('position', new BufferAttribute(position, 3)).setIndex(index)
  ground.computeVertexNormals()
  return fromGeometry(ground)
}
