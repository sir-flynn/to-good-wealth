import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { useGame } from '../net/store'
import { Cards } from '../ui/table/stages/dealt'
import { momentOf, YOU } from './moments'
import { Scene } from './Scene'
import { type Beat, SCENES } from './script'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})
vi.mock('./frame', async (original) => {
  const frame = await original<typeof import('./frame')>()
  return { ...frame, useFrame: () => frame.frameOf(1366, 768) }
})

beforeAll(Cards.fetch) // which the reel does as it opens
const begun = { ...useGame.getInitialState() }
afterEach(() => { Object.assign(useGame.getInitialState(), begun) })

const everyBeat = (beats: Beat[]): Beat[] => beats.flatMap((beat) => [beat, ...Object.values(beat.ask?.answers ?? {}).flatMap(everyBeat)])
const LAID = SCENES.flatMap(everyBeat).filter(({ table }) => table)
const draw = (beat: Beat) => {
  Object.assign(useGame.getInitialState(), { state: momentOf(beat.show), myId: YOU, status: 'open' })
  return renderToStaticMarkup(<Scene beat={beat} said={beat.words} live={beat.ask && 'all'} pressing={undefined} gestures={{} as never} onTouch={() => {}} />)
}

it.each(LAID)('has what "$words" is about on the table', (beat) => {
  const page = draw(beat)
  expect(page).toMatch(/aria-label="Bank book, £[\d,]+"/)
  const { card, phase } = momentOf(beat.show)
  if (beat.table === 'things') expect(page).not.toContain('id="current-move"')
  else if (phase === 'roll') expect(page).toMatch(/Roll the di(e|ce)/)
  else expect(page).toContain(card?.title ?? 'An opportunity')
})

it('has nothing to press but the move, as nothing on the table opens there', () => {
  const buttons = (beat: Beat) => (draw(beat).match(/<button[^]*?<\/button>/g) ?? []).map((button) => button.replace(/<[^>]+>/g, ' ').trim())
  for (const beat of LAID.filter(({ table }) => table === 'things')) expect(buttons(beat)).toEqual([])
  expect(buttons(SCENES[1][0])).toEqual(['Roll the die'])
})

it('says nothing of cash that came while nobody was looking', () => {
  for (const beat of LAID) expect(draw(beat)).not.toMatch(/Repaid|A second site/)
})
