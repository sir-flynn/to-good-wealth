import { CanvasTexture, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, type Texture } from 'three'
import { uniforms } from '../../environment/atmosphere'
import { wetGlobe } from '../../environment/rainwater/wetProp'
import { wetten } from '../../environment/rainwater/wetten'
import { addToShader } from '../../scene/patchShader'

const WORDS = 'TO GOOD WEALTH'
const FACE = '"Krona One"'
/** How often the name goes round the band, so that it can be read from anywhere. */
const TIMES = 3
const PATIENCE_MS = 3000

/** The name of the game in white on black, with a small sunrise between one and the next. */
export async function letterBand(): Promise<Texture> {
  await Promise.race([document.fonts.load(`400 100px ${FACE}`, WORDS), new Promise(resolve => setTimeout(resolve, PATIENCE_MS))])
  const canvas = Object.assign(document.createElement('canvas'), { width: 2048, height: 300 })
  const { width, height } = canvas
  const pen = canvas.getContext('2d')!
  pen.fillRect(0, 0, width, height)
  pen.fillStyle = '#fff'
  pen.textAlign = 'center'
  pen.font = `400 100px ${FACE}`
  const size = Math.min(190, (100 * width * 0.84) / pen.measureText(WORDS).width)
  pen.font = `400 ${size}px ${FACE}`
  pen.fillText(WORDS, width / 2, height / 2 + size * 0.355)
  pen.translate(0, height / 2 + 40)
  pen.scale(1, 1.2)
  for (const x of [0, width]) sunrise(pen, x)
  const texture = new CanvasTexture(canvas)
  texture.wrapS = RepeatWrapping
  texture.repeat.set(TIMES, 1)
  texture.offset.set(0.5, 0)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 16
  return texture
}

function sunrise(pen: CanvasRenderingContext2D, x: number) {
  pen.save()
  pen.translate(x, 0)
  for (let i = -4; i <= 4; i++) {
    const [out, long] = i % 2 ? [78, 42] : [96, 60]
    pen.save()
    pen.rotate(i * 0.36)
    pen.fillRect(-3.4, -out, 6.8, long)
    pen.restore()
  }
  pen.beginPath()
  pen.arc(0, 0, 25, Math.PI, 0)
  pen.fill()
  pen.fillRect(-92, 8, 184, 6)
  pen.restore()
}

/** By day the band is still lit, but not so that it outshines the sun. */
const BY_DAY = 0.4

const LIT = `totalEmissiveRadiance+=vec3(.20,.055,.10);totalEmissiveRadiance*=mix(${BY_DAY.toFixed(2)},1.,lamps);`

/** Letters that shine, on enamel that glows a little behind them. Both go down with the lamps of the terrace. */
export function createBandMaterial(words: Texture): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color: '#2a123c', roughness: 0.25, emissive: '#ffb469', emissiveMap: words, emissiveIntensity: 3.7 })
  material.customProgramCacheKey = () => 'lit band'
  material.onBeforeCompile = shader => {
    shader.uniforms.lamps = uniforms.lamps
    const head = addToShader(shader.fragmentShader, '#include <common>', 'uniform float lamps;')
    shader.fragmentShader = addToShader(head, '#include <emissivemap_fragment>', LIT)
  }
  return wetten(material, wetGlobe)
}

export const createGold = () => wetten(new MeshStandardMaterial({ color: '#e2a765', roughness: 0.26, metalness: 1 }), wetGlobe)
