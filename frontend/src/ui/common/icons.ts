import type { CardKind, PlaceCategory } from '../../net/protocol'

/** 100 x 100 line icons, the same drawings as the ones inlaid in the paving. */
export interface IconPaths { stroke?: string; fill?: string }

const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`

const fork: IconPaths = {
  stroke: 'M34 14 V86 M22 14 V34 C22 48 46 48 46 34 V14 M67 86 V50',
  fill: 'M64.3 13 C80 20 82 44 76 58 H64.3 Z',
}
const bell: IconPaths = { stroke: 'M12 76 H88 M20 66 C20 28 80 28 80 66 Z M50 38 V24 M40 24 H60' }
const plane: IconPaths = {
  fill: 'M50 10 C54 10 56 16 56 22 V40 L90 60 V68 L56 58 V76 L66 84 V89 L50 85 L34 89 V84 L44 76 V58 L10 68 V60 L44 40 V22 C44 16 46 10 50 10 Z',
}
const house: IconPaths = { stroke: 'M14 50 L50 20 L86 50 M24 44 V82 H76 V44 M43 82 V60 H57 V82' }
const bars: IconPaths = { stroke: 'M14 80 H86 M24 80 V58 H38 V80 M46 80 V42 H60 V80 M68 80 V22 H82 V80' }
const envelope: IconPaths = { stroke: 'M12 24 H88 V78 H12 Z M12 24 L50 56 L88 24' }
const briefcase: IconPaths = { stroke: 'M14 34 H86 V80 H14 Z M36 34 V20 H64 V34 M14 54 H86' }

const KINDS: Record<CardKind, IconPaths> = {
  payday: { stroke: `${circle(50, 50, 36)} M63 37 C60 27 44 28 44 41 C44 50 49 54 43 68 H65 M37 52 H57` },
  property: house,
  business: { stroke: 'M16 42 V84 H84 V42 M10 42 L20 18 H80 L90 42 Z M40 84 V60 H60 V84' },
  shares: bars,
  market: bars,
  splurge: fork,
  bill: { stroke: 'M26 12 H74 V86 L62 78 L50 86 L38 78 L26 86 Z M38 32 H62 M38 48 H62' },
  giving: { stroke: 'M50 82 C8 54 14 22 34 22 C44 22 50 30 50 38 C50 30 56 22 66 22 C86 22 92 54 50 82 Z' },
  baby: {
    stroke: `M20 44 H80 C80 60 68 68 50 68 C32 68 20 60 20 44 C20 28 32 18 48 18 V44 M80 44 L88 28 ${circle(34, 80, 6)} ${circle(66, 80, 6)}`,
  },
  redundancy: briefcase,
  company: { stroke: 'M12 80 L38 52 L56 66 L86 28 M60 26 H88 V54' },
  dream: { stroke: 'M12 66 H88 M32 80 H68 M50 14 V26 M20 26 L28 34 M80 26 L72 34', fill: 'M28 58 A22 22 0 0 1 72 58 Z' },
  problem: { stroke: 'M50 16 V74 C50 86 34 86 34 74 M12 52 C12 6 88 6 88 52 Z' },
  letter: { stroke: 'M12 46 V88 H88 V46 L50 72 Z M24 54 V12 H76 V54 M38 28 H62 M38 42 H62' },
  hobby: { stroke: `M38 74 V24 L82 14 V64 M38 38 L82 28 ${circle(27, 75, 11)} ${circle(71, 65, 11)}` },
  favour: { stroke: 'M12 66 H88 M32 80 H68 M50 14 V26 M20 26 L28 34 M80 26 L72 34', fill: 'M28 58 A22 22 0 0 1 72 58 Z' }, // their dream, since that is who asks
  visit: plane,
  approach: envelope,
  venture: bell,
  residency: bell,
  meeting: { stroke: `${circle(38, 56, 22)} ${circle(62, 56, 22)} M50 14 V26 M38 18 L42 28 M62 18 L58 28` },
  publicity: { stroke: 'M38 20 C38 6 62 6 62 20 V44 C62 58 38 58 38 44 Z M24 42 C24 78 76 78 76 42 M50 70 V88 M34 88 H66' },
  craze: { stroke: `${circle(50, 50, 36)} M50 26 V50 L68 60` },
  repair: { stroke: 'M20 80 L56 44 M50 24 L76 50 M44 30 L62 12 L88 38 L70 56 Z' },
  casino: { stroke: `${circle(50, 50, 36)} ${circle(50, 50, 14)} M50 14 V36 M50 64 V86 M14 50 H36 M64 50 H86` },
  row: { stroke: 'M22 12 V90 M22 16 H88 L74 40 L88 64 H22' },
  car: { stroke: `M10 66 V50 L24 46 L34 28 H66 L78 46 L90 50 V66 Z ${circle(30, 68, 9)} ${circle(70, 68, 9)}` },
  tax: { stroke: 'M12 24 H88 V78 H12 Z M22 48 H56 V66 H22 Z M70 34 H78 V42 H70 Z' },
  last: house,
  sealed: envelope,
  caller: { stroke: 'M10 78 H90 M28 78 V20 H72 V78 M28 62 H72' },
  backing: { stroke: `${circle(50, 50, 36)} M50 14 V86 M14 50 H86` }, // the ring in its four quarters
}

const CATEGORIES: Record<PlaceCategory, IconPaths> = {
  restaurant: fork,
  hotel: bell,
  bar: { stroke: 'M50 48 V84 M32 84 H68', fill: 'M34 14 H66 L78 48 H22 Z' },
  club: { stroke: 'M12 28 L42 44 V56 L12 72 Z M88 28 L58 44 V56 L88 72 Z', fill: 'M42 40 H58 V60 H42 Z' },
  harbour: { stroke: `${circle(50, 20, 8)} M50 28 V86 M32 42 H68 M16 58 C18 78 34 86 50 86 C66 86 82 78 84 58` },
  airfield: plane,
  store: { stroke: 'M20 34 H80 L86 86 H14 Z M36 44 V26 C36 10 64 10 64 26 V44' },
  landmark: { stroke: 'M12 84 H88 M22 84 V40 C22 8 78 8 78 40 V84 M38 84 V50 C38 34 62 34 62 50 V84' },
}

const TOOLS = {
  help: { stroke: 'M34 36 C34 12 68 14 66 36 C65 48 50 48 50 64', fill: circle(50, 80, 5) },
  close: { stroke: 'M22 22 L78 78 M78 22 L22 78' },
  tick: { stroke: 'M16 54 L40 78 L84 26' },
  passport: { stroke: `M22 12 H78 V88 H22 Z ${circle(50, 44, 14)} M36 72 H64` },
  players: { stroke: `${circle(36, 34, 14)} M12 82 C12 56 60 56 60 82 M62 22 C78 22 78 48 64 48 M70 58 C82 60 88 70 88 82` },
  down: { stroke: 'M20 36 L50 66 L80 36' },
  up: { stroke: 'M20 64 L50 34 L80 64' },
  wide: { stroke: 'M14 36 V14 H36 M64 14 H86 V36 M86 64 V86 H64 M36 86 H14 V64' },
  near: { stroke: 'M36 14 V36 H14 M86 36 H64 V14 M64 86 V64 H86 M14 64 H36 V86' },
  flag: { stroke: 'M24 90 V12', fill: 'M28 14 C44 4 56 26 82 14 V54 C56 66 44 44 28 54 Z' },
  pause: { fill: 'M28 20 H42 V80 H28 Z M58 20 H72 V80 H58 Z' },
  honour: { stroke: `M30 8 L42 44 M70 8 L58 44 ${circle(50, 66, 24)}`, fill: 'M50 50 L54.5 60 L65 61 L57 68 L59.5 79 L50 73 L40.5 79 L43 68 L35 61 L45.5 60 Z' },
  play: { fill: 'M30 18 L80 50 L30 82 Z' },
} satisfies Record<string, IconPaths>

export type IconName = `kind:${CardKind}` | `place:${PlaceCategory}` | keyof typeof TOOLS

export const ICONS = {
  ...TOOLS,
  ...Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [`kind:${k}`, v])),
  ...Object.fromEntries(Object.entries(CATEGORIES).map(([k, v]) => [`place:${k}`, v])),
} as Record<IconName, IconPaths>
