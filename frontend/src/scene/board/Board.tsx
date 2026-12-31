import { useGame } from '../../net/store'
import { useQuality } from '../../settings/quality'
import { Globe } from '../globe/Globe'
import { useBoard } from '../store'
import { ActiveSpace } from './ActiveSpace'
import { BoardSplashes } from './BoardSplashes'
import { Causeways } from './Causeways'
import { CrazeLabel } from './CrazeLabel'
import { DreamPlots } from './DreamPlots'
import { useBoardMaterials } from './materials'
import { DreamSpace } from './DreamSpace'
import { Landmark } from './Landmark'
import { OwnerMarks } from './OwnerMarks'
import { PlainBillMarks } from './PlainBillMarks'
import { SpaceLabel } from './SpaceLabel'
import { SpacePicker } from './SpacePicker'
import { StampSpaces } from './StampSpaces'
import { Terrace } from './Terrace'

export function Board({ playing }: { playing: boolean }) {
  const { detail, surface } = useQuality()
  const materials = useBoardMaterials(surface)
  const turnId = useGame(s => s.state?.turnId)
  const legacy = useGame(s => s.state?.legacy)
  const active = useBoard(s => (turnId ? s.marked[turnId] : undefined))

  return (
    <>
      <Terrace materials={materials} detail={detail} surface={surface} />
      <Causeways materials={materials} detail={detail} surface={surface} />
      <BoardSplashes />
      <Globe materials={materials} />
      <DreamPlots />
      <ActiveSpace spot={playing ? active : undefined} materials={materials} />
      {playing && (
        <>
          <StampSpaces materials={materials} />
          <DreamSpace />
          <OwnerMarks />
          <SpacePicker />
          <SpaceLabel />
          <CrazeLabel />
          {legacy && <><Landmark legacy={legacy} /><PlainBillMarks /></>}
        </>
      )}
    </>
  )
}
