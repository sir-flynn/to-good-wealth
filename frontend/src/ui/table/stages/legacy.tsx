import { LegacyNews } from '../../craze/LegacyNews'
import type { StageProps } from './props'

export const LegacyMoment = ({ me, legacy, onCarryOn }: StageProps) => legacy && <LegacyNews legacy={legacy} me={me} onCarryOn={onCarryOn} />
