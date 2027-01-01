import type { ReactNode } from 'react'
import type { Holding } from '../../net/protocol'

export type PictureName = Holding['kind'] | 'home' | 'pot' | 'envelope' | 'bill'

const PAPER = '#f4e9ef'
const WALL = 'M12 32h48v32H12Z'
const DOOR = <path d="M31 46h10v18H31Z" fill="#53336d" />

/** Flat shapes of 72 square, in the colours of the brand. */
const DRAWN: Record<PictureName, ReactNode> = {
  shares: <><path d="M5.5 5.5h61v61h-61Z" fill={PAPER} stroke="#a183a6" /><path d="M15 55V42h5v13ZM24 55V37h5v18ZM33 55V40h5v15ZM42 55V30h5v25Z" fill="#a183a6" /><path d="M51 55V18h5v37ZM13 57h46v2H13Z" fill="#53336d" /></>,
  business: <><path d="M6 8h60v14H6Z" fill="#7a4353" /><path d="M18 8h12v14H18ZM42 8h12v14H42Z" fill={PAPER} /><path d="M10 22h4v44h-4ZM58 22h4v44h-4Z" fill="#66564b" /><path d="M6 44h60v18H6Z" fill="#bc9a66" /><path d="M20 34h12v10H20ZM38 36h14v8H38Z" fill="#ffb469" /></>,
  property: <><path d="M6 32 36 10l30 22Z" fill="#7a4353" /><path d={WALL} fill="#bc9a66" /><path d="M17 38h9v9h-9ZM46 38h9v9h-9Z" fill="#ffb469" />{DOOR}</>,
  home: <><path d="M6 32 36 10l30 22Z" fill="#53336d" /><path d={WALL} fill="#a183a6" /><path d="M17 38h9v9h-9ZM46 38h9v9h-9Z" fill="#ffb469" />{DOOR}</>,
  hotel: <><path d="M16 8h40v56H16Z" fill="#a183a6" /><path d="M12 6h48v6H12Z" fill="#53336d" /><path d="M22 18h7v8h-7ZM43 18h7v8h-7ZM32 32h7v8h-7ZM22 32h7v8h-7Z" fill="#ffb469" /><path d="M32 18h7v8h-7ZM43 32h7v8h-7Z" fill={PAPER} />{DOOR}</>,
  pot: <><path d="M20 18h32v8H20Z" fill="#7a4353" /><path d="M14 28h44v34H14Z" fill={PAPER} stroke="#a183a6" /><path d="M17 44h38v15H17Z" fill="#ffb469" /></>,
  envelope: <><path d="M6 16h60v42H6Z" fill="#c08a4e" /><path d="M6 16l30 24 30-24" fill="none" stroke="#7a4353" strokeWidth="3" /></>,
  bill: <><path d="M14 4h44v64l-7-5-7 5-8-5-8 5-7-5-7 5Z" fill={PAPER} stroke="#66564b" strokeWidth="1.5" /><path d="M23 20h26M23 30h26M23 40h15" stroke="#7a4353" strokeWidth="3" /></>,
}

export const Picture = ({ name }: { name: PictureName }) => <svg viewBox="0 0 72 72" aria-hidden="true">{DRAWN[name]}</svg>
