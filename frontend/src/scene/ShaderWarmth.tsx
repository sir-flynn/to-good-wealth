import { useThree } from '@react-three/fiber'
import { useLayoutEffect } from 'react'
import type { Object3D } from 'three'
import { dreamStandIn } from '../models/dreams/load/standIn'
import { useQuality } from '../settings/quality'
import { showLevel, useSettings } from '../settings/store'
import { shadowsFor } from './change/look'
import { gate, Newcomers } from './change/newcomers'
import { IN_A_HURRY, Preparation } from './change/preparation'
import { type Drawn, isDrawn, materialsOf, understudy } from './change/understudy'
import { coming, elsewhere, nextTask } from './compile'
import { finishing } from './effects/finishing'
import { meetShaders } from './meetShaders'
import { backlog } from './pace/backlog'
import { holdJudgement } from './pace/FrameTimes'

/** How often to look for what has joined the scene since it was begun. Whatever comes later still has to pass the gate. */
const ROUNDS = 4

function drawnIn(scene: Object3D): Drawn[] {
  const found: Drawn[] = []
  scene.traverse(thing => { if (isDrawn(thing)) found.push(thing) })
  return found
}

/**
 * Has the graphics card prepare the shaders, textures and shapes of a new scene or level. Drawing before they are ready would freeze the whole
 * page, panels included. The first picture waits for it, and at a change of level the understudy plays meanwhile.
 */
export function ShaderWarmth({ onHold }: { onHold: (holding: boolean) => void }) {
  const level = useSettings(s => s.drawnQuality)
  const quality = useQuality()
  const gl = useThree(s => s.gl)
  const scene = useThree(s => s.scene)
  const get = useThree(s => s.get)

  useLayoutEffect(() => {
    let wanted = true
    const first = !understudy.now
    const camera = () => get().camera
    const dreams = dreamStandIn(quality)
    const preparation = new Preparation(gl, scene, quality, first ? IN_A_HURRY : undefined)
    const met = new Set(gl.info.programs)
    const judgeAgain = holdJudgement()
    // Whoever asks the card about a shader waits for every picture that it has still to draw, and the whole page with them, so there is never more than one.
    const keepUp = first ? () => {} : backlog.watch(gl.getContext() as WebGL2RenderingContext, 1)
    understudy.now?.settle()
    Object.assign(coming, { look: quality, gently: !first })
    if (first) onHold(true)

    const show = () => {
      const all = drawnIn(scene)
      for (const material of new Set(all.flatMap(materialsOf))) material.needsUpdate = true // has three look for the shader of this level, which is there
      Object.assign(coming, { look: null, gently: false })
      Object.assign(gl.shadowMap, shadowsFor(quality)) // the canvas does so too, but a little later
      showLevel(level)
      understudy.now?.end()
      understudy.now = null
      gate.now = new Newcomers(scene, camera, preparation)
      gate.now.welcome(all)
      onHold(false)
      keepUp()
      judgeAgain()
    }
    const prepare = async () => {
      try {
        // every material's shader depends on the sky's light map
        while (wanted && !scene.environment) await nextTask()
        const finished = finishing.next?.compile(camera(), elsewhere)
        for (let round = 0; wanted && round < ROUNDS; round++) {
          const fresh = [...drawnIn(scene), ...drawnIn(dreams.models)].filter(thing => !preparation.isKnown(thing))
          if (!fresh.length) break
          await preparation.make(fresh, camera(), () => wanted)
        }
        await finished
        await meetShaders(gl, () => wanted, met)
      } finally {
        if (wanted) show()
      }
    }
    void prepare()
    return () => {
      wanted = false
      keepUp()
      judgeAgain()
      gate.now?.end()
      gate.now = null
      preparation.dispose()
      dreams.dispose()
    }
  }, [level, quality, gl, scene, get, onHold])

  useLayoutEffect(() => () => {
    understudy.now?.end()
    understudy.now = gate.now = null
    Object.assign(coming, { look: null, gently: false })
  }, [])

  return null
}
