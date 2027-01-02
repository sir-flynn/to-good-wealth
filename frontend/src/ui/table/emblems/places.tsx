import type { CSSProperties, ReactNode } from 'react'
import { Mark, type MarkName } from '../../passport/Mark'
import type { EmblemGroup } from './group'

/** What everything stands on. */
const COUNTER = <path d="M0 168H440V200H0Z" fill="#7a4353" />

/** The mark of the stamp that it brings, so that a card and the passport show the same. */
const marked = (name: MarkName, ink: string, cut: string, around: ReactNode = COUNTER) => (
  <>{around}<svg x="148" y="24" width="144" height="144" viewBox="0 0 40 40" style={{ color: ink, '--ground': cut } as CSSProperties}><Mark name={name} /></svg></>
)

/** Where people go out and stay, and what they give to. A dream is never drawn flat: see `DreamEmblem`. */
export const places: EmblemGroup = {
  plate: marked('plate', '#f4e9ef', '#cdb9d0', <path d="M0 0H440V200H0Z" fill="#7a4353" />),
  bell: marked('bell', '#bc9a66', '#fbf6ea', <><path d="M12 40H37V81H12ZM55 40H80V81H55ZM360 40H385V81H360ZM403 40H428V81H403Z" fill="#ffb469" />{COUNTER}</>),
  glass: marked('glass', '#f4e9ef', '#ffb469', <><circle cx="220" cy="100" r="76" fill="#4a2f63" />{COUNTER}</>),
  mask: marked('mask', '#fbf6ea', '#2e1a47', <path d="M0 0H92C92 76 62 140 0 160ZM440 0H348c0 76 30 140 92 160Z" fill="#7a4353" />),
  anchor: marked('anchor', '#bc9a66', '#53336d', <path d="M0 148c28-14 46-14 73 0s46 14 74 0 46-14 73 0 46 14 73 0 46-14 74 0 46 14 73 0v52H0Z" fill="#7fa3c9" />),
  plane: marked('plane', '#f4e9ef', '#53336d', <circle cx="348" cy="52" r="30" fill="#ffb469" />),
  bag: marked('bag', '#ffb469', '#53336d'),
  arch: marked('arch', '#f4e9ef', '#53336d', <><circle cx="220" cy="116" r="34" fill="#ffb469" /><path d="M0 160H440V200H0Z" fill="#a183a6" /></>),
  jar: marked('jar', '#bc9a66', '#ffb469'),
}
