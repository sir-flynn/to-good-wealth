import { useState } from 'react'
import { useGame } from '../../../src/net/store'
import { Controls } from '../../../src/reel/Controls'
import { Ending } from '../../../src/reel/Ending'
import { useFrame } from '../../../src/reel/frame'
import { momentOf, YOU } from '../../../src/reel/moments'
import reel from '../../../src/reel/Reel.module.css'
import { Scene } from '../../../src/reel/Scene'
import { type Beat, SCENES } from '../../../src/reel/script'
import { Segments } from '../../../src/reel/Segments'
import { tableForm } from '../../../src/ui/table/places'
import type { Drawn } from '../moment'

const nothing = () => {}

/** The introduction at one beat, as somebody has it who goes at their own pace, without the board behind it. */
function Film({ beat }: { beat: Beat | null }) {
  useState(() => useGame.setState({ myId: YOU }))
  const { inner } = useFrame()
  return (
    <section className={reel.reel} data-form={tableForm(inner.width, inner.height)}>
      {beat ? <Scene beat={beat} said={beat.words} live="all" pressing={undefined} gestures={{} as never} onTouch={nothing} /> : <Ending onAgain={nothing} />}
      <div className={reel.top}>
        <Segments total={SCENES.length} scene={1} progress={0.5} />
        <Controls paused={false} playing={false} over={!beat} onPause={nothing} onBack={nothing} onNext={nothing} onClose={nothing} />
      </div>
    </section>
  )
}

const everyBeat = (beats: Beat[]): Beat[] => beats.flatMap((beat) => [beat, ...Object.values(beat.ask?.answers ?? {}).flatMap(everyBeat)])

export const moments: Drawn[] = [
  ...SCENES.flatMap(everyBeat).filter((beat, i, all) => beat.table && all.findIndex(({ words }) => words === beat.words) === i)
    .map((beat): Drawn => ({ name: `o ${beat.words}`, state: momentOf(beat.show), show: () => <Film beat={beat} /> })),
  { name: 'o the last card', state: momentOf('won'), show: () => <Film beat={null} /> },
]
