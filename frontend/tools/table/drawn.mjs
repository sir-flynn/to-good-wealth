// Where the approved drawings have each thing, and two more of set 4: left, top, right and bottom. The drawings are in design/table/drawings on the
// branch life/tasks. A moment says in its `drawing` which of them it is held against.
const PLACES = {
  'B-Turn': 'seat_1 106 0 260 88, seat_2 266 0 420 62, seat_3 426 0 580 62, seat_4 586 0 740 62, seat_5 746 0 900 62, seat_6 906 0 1060 62, dream 32 534 282 742, book 336 586 586 742, passport 614 602 718 742, shares 746 606 882 742, plate 910 638 1106 742, dice 1140 590 1334 742',
  'B-PhoneTurn': 'dream 16 486 374 586, book 16 625 146 742, passport 154 642 218 742, shares 226 633 284 742, plate 292 651 374 742, dice 16 762 374 828',
  'B-TurnSide': 'dream 12 226 158 296, book 166 199 312 296, passport 12 306 96 380, shares 104 306 194 380, plate 202 306 312 380, dice 638 228 832 380',
  'B-GrindPhone': 'dream 16 486 236 586, passport 244 486 308 586, shares 316 506 374 586, book 16 654 174 742, keys 186 666 374 742, dice 16 762 374 828',
  'B-Deal': 'seat_1 106 0 260 88, seat_2 266 0 420 62, seat_3 426 0 580 62, seat_4 586 0 740 62, seat_5 746 0 900 62, seat_6 906 0 1060 62, book 32 618 282 742, keys 312 630 550 742, passport 600 716 704 768, shares 728 716 848 768, card 898 92 1334 742',
  'B-PhoneDeal': 'book 16 208 174 284, keys 186 208 374 284, card 16 302 374 830',
  'B-PhoneSide': 'book 12 226 282 296, keys 12 306 282 380, card 308 70 832 380',
  'B-Money': 'seat_1 106 0 260 88, seat_2 266 0 420 62, seat_3 426 0 580 62, seat_4 586 0 740 62, seat_5 746 0 900 62, seat_6 906 0 1060 62, sheet 134 112 1174 712',
  'B-Others': 'seat_1 106 0 260 62, seat_2 266 0 420 88, seat_3 426 0 580 62, seat_4 586 0 740 62, seat_5 746 0 900 62, seat_6 906 0 1060 62, dream 32 534 282 742, book 336 618 586 742, passport 614 602 718 742, shares 746 638 882 742, plate 910 620 1106 742',
}

/** By the names of ui/table/places.ts. */
export function drawnIn(name) {
  if (!Object.hasOwn(PLACES, name)) throw new Error(`${name} is not written down in tools/table/drawn.mjs`)
  return Object.fromEntries(PLACES[name].split(', ').map((place) => { const [what, ...box] = place.split(' '); return [what.replace('_', ' '), box.map(Number)] }))
}
