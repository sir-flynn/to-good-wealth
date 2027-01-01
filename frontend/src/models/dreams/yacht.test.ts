import { ShaderLib, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { half, halfBeam, LENGTH, MAIN, PLATFORM, QUARTER, raked, RISE, sheer, waveEdge, WAVES, WINDOW } from '../../world/places/built/aqualot/lines'
import { createSolidMaterial } from '../materials/solid'
import { buildModel } from '../sculpt/model'
import { Sculptor } from '../sculpt/Sculptor'
import { loadDream } from './load/loadDream'
import { sideInTheLight } from './sideInTheLight'
import { HULL } from './yachtHull'
import { sculptYacht } from './yachtSculpture'
import { withShore } from './shore/withShore'

const every = (from: number, to: number, step: number) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step)

describe('the lines of Aqualot', () => {
  it('give her a fine bow that flares, a stem that leans forward and sides without a dent', () => {
    expect(half(60, 9)).toBeGreaterThan(7)
    for (const x of every(88, 108, 2)) expect(half(x, 10), `at ${x}`).toBeGreaterThan(half(x, 0) * 1.25)
    expect(halfBeam(104)).toBeLessThan(1.5) // no box
    expect(raked(LENGTH, 11) - raked(LENGTH, 0)).toBeGreaterThan(2)
    for (const x of every(QUARTER, LENGTH, 1)) for (const y of every(0, 10, 1)) expect(half(x, y + 1)).toBeGreaterThanOrEqual(half(x, y))
  })
  it('sweep up in one line from the platform, and down again only under the window of the bow', () => {
    for (const x of every(QUARTER, WINDOW - 1, 0.5)) expect(sheer(x + 0.5), `at ${x}`).toBeGreaterThanOrEqual(sheer(x))
    expect(sheer(LENGTH)).toBeLessThan(sheer(WINDOW) - 2.5)
  })
  it('hold every wave of the stern within her side', () => {
    for (let n = 0; n < WAVES; n++) {
      const top = PLATFORM + (n + 1) * RISE
      expect(sheer(waveEdge(n, 1)), `wave ${n}`).toBeGreaterThan(top)
      for (const s of every(0, 1, 0.05)) if (n + 1 < WAVES) expect(waveEdge(n + 1, s)).toBeGreaterThan(waveEdge(n, s) + 1)
    }
    expect(PLATFORM + WAVES * RISE).toBeCloseTo(MAIN)
  })
})

describe('Aqualot on the board', () => {
  const count = (fine: 'high' | 'low' | 'far') => {
    const parts = [new Sculptor(), new Sculptor()] as const
    sculptYacht(...parts, fine)
    return parts.map(({ soFar }) => soFar.corners.length / 3)
  }
  it('is plainer on the lowest level, and plainest from afar, where nothing of her is glass', () => {
    const [high, low, far] = [count('high'), count('low'), count('far')]
    expect(high[1]).toBeGreaterThan(300)
    expect([low[1], far[1]]).toEqual([0, 0])
    expect(low[0]).toBeLessThan(high[0] / 2)
    expect(far[0]).toBeLessThan(3000)
  })
  it('has nothing that sticks out through her side, but her tender beside her', () => {
    const solid = new Sculptor()
    sculptYacht(solid, new Sculptor(), 'high')
    const { points } = solid.soFar
    for (let i = 0; i < points.length; i += 3) {
      const [x, y, z] = [points[i], points[i + 1], Math.abs(points[i + 2])]
      if (y < 0.5 || y > 9) continue // her long roofs reach out over her side
      const station = every(Math.max(0, x - 0.1), LENGTH, 0.25).find((at) => raked(at, y) >= x) ?? LENGTH
      expect(z, `${x.toFixed(1)}, ${y.toFixed(1)}`).toBeLessThan(half(station, y) + 0.35)
    }
  })
  it.each(['high', 'low', 'far'] as const)('has a way to face at every point that is drawn, %s', (fine) => {
    const parts = [new Sculptor(), new Sculptor()] as const
    sculptYacht(...parts, fine)
    for (const { index, attributes: { position, normal } } of parts.filter(({ isEmpty }) => !isEmpty).map((part) => part.build())) {
      const lost: string[] = []
      const [a, b, c] = Array.from({ length: 3 }, () => new Vector3())
      for (let i = 0; i < index!.count; i += 3) {
        const ids = [0, 1, 2].map((n) => index!.getX(i + n))
        ;[a, b, c].forEach((each, n) => each.fromBufferAttribute(position, ids[n]))
        if (b.sub(a).cross(c.sub(a)).length() < 1e-6) continue // drawn on no dot
        for (const id of ids) if (Math.hypot(normal.getX(id), normal.getY(id), normal.getZ(id)) < 0.9) lost.push(`${position.getX(id)}, ${position.getY(id)}, ${position.getZ(id)}`)
      }
      expect(lost).toEqual([])
    }
  })
  it('is the same afar on every level, where she lies, and without an island', async () => {
    const build = await loadDream('aqualot-afar')
    expect(withShore('aqualot-afar', build)).toBe(build)
    const [low, high] = (['low', 'high'] as const).map((detail) => buildModel(build, detail).solid)
    expect(low.index!.count).toBe(high.index!.count)
    low.computeBoundingBox()
    expect(low.boundingBox!.min.y).toBeLessThan(-0.05)
    expect(low.boundingBox!.max.x - low.boundingBox!.min.x).toBeCloseTo(HULL, 0)
  })
  it('has no shade worked out for her side, wherever there is any', () => {
    const fragment = (shade: number) => {
      const { material } = createSolidMaterial('high', 'fine', 1, shade)
      const before = material.customProgramCacheKey()
      sideInTheLight(material)
      const shader = { uniforms: {}, vertexShader: ShaderLib.standard.vertexShader, fragmentShader: ShaderLib.standard.fragmentShader }
      material.onBeforeCompile(shader as never, null as never)
      return { own: material.customProgramCacheKey() !== before, text: shader.fragmentShader }
    }
    expect(fragment(8).own).toBe(true)
    expect(fragment(8).text).toMatch(/onHerSide\(vLocal, .*\) \? 1\. : sunReaches\(/)
    expect(fragment(8).text.indexOf('bool onHerSide')).toBeLessThan(fragment(8).text.indexOf('void main()'))
    expect(fragment(0)).toMatchObject({ own: false, text: expect.not.stringContaining('onHerSide') })
  })
})
