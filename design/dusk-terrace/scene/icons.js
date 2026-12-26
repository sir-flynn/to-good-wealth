// 100 x 100 line icons, inlaid in the paving
const s = d => ['stroke', d], f = d => ['fill', d]
const ring = (x, y, r) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`
export const ICONS = {
  payday: [s(ring(50, 50, 36)), s('M63 37 C60 27 44 28 44 41 C44 50 49 54 43 68 H65 M37 52 H57')],
  opportunity: [s('M14 50 L50 20 L86 50 M24 44 V82 H76 V44'), s('M43 82 V60 H57 V82')],
  splurge: [s('M34 14 V86 M22 14 V34 C22 48 46 48 46 34 V14'), s('M67 86 V50'), f('M64.3 13 C80 20 82 44 76 58 H64.3 Z')],
  market: [s('M14 80 H86'), s('M24 80 V58 H38 V80 M46 80 V42 H60 V80 M68 80 V22 H82 V80')],
  bill: [s('M26 12 H74 V86 L62 78 L50 86 L38 78 L26 86 Z'), s('M38 32 H62 M38 48 H62')],
  giving: [s('M50 82 C8 54 14 22 34 22 C44 22 50 30 50 38 C50 30 56 22 66 22 C86 22 92 54 50 82 Z')],
  baby: [s('M20 44 H80 C80 60 68 68 50 68 C32 68 20 60 20 44 C20 28 32 18 48 18 V44 M80 44 L88 28'), s(ring(34, 80, 6)), s(ring(66, 80, 6))],
  redundancy: [s('M14 34 H86 V80 H14 Z M36 34 V20 H64 V34 M14 54 H86')],
  dream: [s('M12 66 H88 M32 80 H68'), f('M28 58 A22 22 0 0 1 72 58 Z'), s('M50 14 V26 M20 26 L28 34 M80 26 L72 34')],
  setback: [s('M50 16 V74 C50 86 34 86 34 74'), s('M12 52 C12 6 88 6 88 52 Z')],
  visit: [f('M50 10 C54 10 56 16 56 22 V40 L90 60 V68 L56 58 V76 L66 84 V89 L50 85 L34 89 V84 L44 76 V58 L10 68 V60 L44 40 V22 C44 16 46 10 50 10 Z')],
  venture: [s('M12 76 H88 M20 66 C20 28 80 28 80 66 Z M50 38 V24 M40 24 H60')],
}
