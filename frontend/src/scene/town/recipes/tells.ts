// What makes each card's building its own: the joke on the card, as a few shapes. A base is in homes, trade or grand; everything here is
// found by the card's title.
import { BLOOMS, COPPER, GILT, IRON, K, OPENING, PALE, STONE, TIMBER, WOOD, bulb, ink, plain } from '../kit/inks'
import { clock, pane } from '../kit/masonry'
import { pot, slab } from '../kit/openings'
import { sign } from '../kit/shop'
import { barrel, bench, bicycle, bucket, car, fence, lampPost, person, table, washing } from '../kit/things'
import { hedge, tree } from '../kit/trees'
import { airing, bells, bins, bird, busStop, cake, canoe, cat, cone, cow, deckchair, dog, easel, face, hat, peacock, pots, queue, sheep, sheeting, show, steam, teapot } from './props'
import type { Body, Says } from './stand'

const left = (body: Body) => body.x - body.wide / 2
const right = (body: Body) => body.x + body.wide / 2
/** Whichever side of a building has room beside it. */
const free = (body: Body, wide: number) => (body.x > 0 ? -wide / 2 + 1.1 : wide / 2 - 1.1)
const warm = '#ffcf94'
const POOL = ink(K.water, '#6d7fa0')

export const TELLS: Record<string, Says> = {
  // garages
  'Lock-up garage': { count: 1, tell: (bag, { colour }, b) => canoe(bag, b.x, b.top + 0.05, -b.deep / 2, 0.12, colour === '#C0503F' ? '#d9a058' : '#c0503f') },
  'Pair of garages': { count: 2, tell: (bag, _, b) => { show(bag, b, 0.74, 0.05, 1.9, 0.9, OPENING.shop, '#4a3a55', 0.1); bag.glow(b.x + b.wide * 0.24, 0.9, 3, 0.9); barrel(bag, right(b) + 0.5, -0.4) } },
  'Row of garages': { count: 6, tell: (bag, _, b) => {
    const x = right(b) - 1.3
    bag.at(x, 0, 1.1, -0.2, () => { for (const [u, v, q, h] of [[0, 0, 0.42, 0.55], [-0.62, 0.3, 0.27, 0.7], [0.62, 0.3, 0.3, 0.6]]) { bag.lathe(u, v, [[q, 0.12], [q, h]], plain('#c0392f'), 10); bag.lathe(u, v, [[q, h], [0, h + 0.01]], PALE, 10) } bag.rod([-0.95, 0, -0.1], [-0.95, 1.2, -0.1], 0.03, 0.03, IRON, 3); bag.lathe(-0.95, -0.1, [[0.34, 1.2], [0, 1.28]], GILT, 9); person(bag, 0, -0.65, '#5d6f5a', 0, -0.2) })
  } },
  'Garage with a workbench': { count: 1, shop: {}, tell: (bag, _, b) => {
    show(bag, b, 0.5, 0.05, 2.3, 2.15, OPENING.workshop, '#4a3a55', 0.1)
    for (const [i, u] of [-0.75, 0, 0.75].entries()) clock(bag, (p, q) => [b.x + u + p, 1.72 + q, 0.16], 0.26, i * 2.1)
    bag.box([b.x + 1.5, b.x + 2.9], [0.8, 0.9], [0.3, 0.9], WOOD); for (const u of [1.6, 2.8]) bag.rod([b.x + u, 0, 0.6], [b.x + u, 0.8, 0.6], 0.05, 0.05, TIMBER, 4)
    bag.glow(b.x, 1, 4, 1)
  } },
  'Four garages and a tap': { count: 4, tell: (bag, _, b) => {
    bag.rod([b.x + 0.3, 0, 1.1], [b.x + 0.3, 1, 1.1], 0.06, 0.05, COPPER, 6); bag.rod([b.x + 0.3, 0.95, 1.1], [b.x + 0.3, 0.9, 1.4], 0.04, 0.04, COPPER, 5); bucket(bag, b.x + 0.3, 1.45)
    person(bag, b.x - 0.6, 1.3, '#c98a6a', 1.4); person(bag, b.x + 1.2, 1.3, '#7a8fa8', -1.4)
  } },
  'Garage in a prime location': { count: 1, wall: ink(K.boards, '#8a7a68', 0.24, 1), tell: (bag, { wide, style, colour }, b) => {
    // very smart gateposts for a very small garage
    for (const x of [b.x - 1.9, b.x + 1.9]) { bag.box([x - 0.3, x + 0.3], [-0.3, 2.2], [0.1, 0.7], style.stone, 'b'); bag.lathe(x, 0.4, [[0.36, 2.2], [0.36, 2.3], [0.12, 2.4], [0.3, 2.7], [0, 3]], PALE, 10) }
    sign(bag, { long: 2, at: (s, y, out = 0) => [free(b, wide) - 1 + s, y, 0.2 + out] }, 1, 1, 1.9, 0.6, 'TO LET', colour, 0); bag.rod([free(b, wide), 0, 0.15], [free(b, wide), 1.1, 0.15], 0.06, 0.06, TIMBER, 4)
  } },
  'Extra-long garage': { count: 1, house: { deep: 10.4 }, tell: (bag, { wide }, b) => { for (const z of [-3, -6, -9]) bag.rod([b.x + (b.x > 0 ? -1 : 1) * (b.wide / 2 + 1), 0, z], [b.x + (b.x > 0 ? -1 : 1) * b.wide / 2, 2.2, z], 0.09, 0.09, TIMBER, 5); car(bag, free(b, wide), -1.8, 0, '#7a8fa8') } },
  // flats
  'Studio flat': { wide: 4, floors: 3, tell: (bag, _, b) => { show(bag, b, 0.5, 6.7, 2.9, 1.8, OPENING.shop, '#efe4e2', 0.1); pot(bag, b.x, 0.5, '#e7a04f', 1, 8.6) } },
  'Flat above a chippy': { word: 'FISH & CHIPS', shop: { inside: OPENING.cafe }, tell: (bag, { r }, b) => { queue(bag, right(b) - 0.9, 1.5, 5, r, [0.72, 0.1]); cat(bag, b.x + 0.7, 4.2, 0.25, 1.2); steam(bag, left(b) + 0.6, 3.5, 0.6, r, 0.7) } },
  'One-bed flat': { word: 'FRIDAY', tell: (bag, { colour }, b) => { car(bag, right(b) + 1.6, 1.4, Math.PI / 2, colour, true); bag.box([right(b) - 0.9, right(b)], [0, 0.55], [1.3, 1.9], ink(K.boards, '#b8977a', 0.2)); person(bag, right(b) - 1.5, 1.7, '#efe4e2', 1.4) } },
  'Flat with potential': { tell: (bag, _, b) => { show(bag, b, 0.5, 3.8, 2.4, 1.8, OPENING.shop, '#efe4e2', 0.1); bag.box([b.x - 0.8, b.x + 0.8], [3.8, 4.35], [0.1, 0.5], plain('#f6f0f4'), ''); for (const u of [-0.5, 0, 0.45]) bag.blob([b.x + u, 4.42, 0.3], [0.25, 0.16, 0.18], plain('#ffffff'), undefined, 0, 0) } },
  'Off-plan flat': { floors: 4, wall: ink(K.plaster, '#f0e8e4'), tell: (bag, { wide, colour }, b) => easel(bag, free(b, wide), 0.3, 0, 2.2, 2.4, () => {
    bag.quad([-0.9, 0.95, 0.03], [0.9, 0.95, 0.03], [0.9, 1.05, 0.03], [-0.9, 1.05, 0.03], plain('#7a9a58')); bag.quad([-0.08, 1, 0.04], [0.08, 1, 0.04], [0.08, 1.9, 0.04], [-0.08, 1.9, 0.04], TIMBER)
    for (const [u, y, q] of [[-0.35, 2, 0.42], [0.35, 2.05, 0.4], [0, 2.4, 0.48]]) bag.blob([u, y, 0.05], [q, q * 0.8, 0.03], ink(K.leaf, '#6f9a4a'), undefined, 0, 1)
    slab(bag, { long: 2.2, at: (s, y, out = 0) => [-1.1 + s, y, out] }, 0, 2.2, 0.7, 0.86, 0, 0.05, plain(colour))
  }) },
  'Flat with a service charge': { floors: 4, tell: (bag, _, b) => {
    const x = b.x + (b.x > 0 ? -1 : 1) * (b.wide / 2 + 0.75)
    bag.box([x - 0.75, x + 0.75], [-0.6, b.eaves + 0.6], [-3.4, -1.6], ink(K.brick, '#b57f6c'), 'b', ink(K.slate, '#5a5168'))
    for (let y = 1; y < b.eaves; y += 1.5) pane(bag, (u, v) => [x + u, y + v, -1.53], 0.8, 1.1, OPENING.workshop, '#d9a95a', y * 3)
    bells(bag, b, 0.5, 3); bag.box([b.x - 1, b.x + 1], [2.72, 2.84], [0, 1.1], GILT, '');
  } },
  'Basement flat': { floors: 3, tell: (bag, _, b) => {
    bag.box([left(b) + 0.4, b.x + 0.1], [0.02, 0.06], [0.1, 1], plain('#2f2438')); show(bag, b, 0.27, 0.05, 1.7, 0.55, OPENING.casement, '#efe4e2', 0.1); bag.glow(b.x - b.wide * 0.22, 0.6, 2.6, 1.1)
    fence(bag, [left(b) + 0.3, 1.1], [b.x + 0.2, 1.1], IRON, 'rails', 0.95)
  } },
  'Top-floor flat': { floors: 5, wide: 4.2, tell: (bag, _, b) => { for (let i = 0; i < 5; i++) show(bag, b, 0.84, 1.8 + i * 2.7, 0.55, 1.4, OPENING.arched, '#efe4e2', 0.1) } },
  'Flat over a dance school': { word: 'DANCE SCHOOL', shop: { inside: OPENING.shop, awning: false }, tell: (bag, _, b) => { for (const [i, u] of [-1.5, -0.5, 0.5].entries()) bag.at(b.x + u, 0.35, 0.42, i * 0.5, () => { person(bag, 0, 0, ['#d9738a', '#7a8fa8', '#d3435a'][i], 0, 0, 0.9); bag.lathe(0, 0, [[0.52, 0.62], [0.2, 0.86]], plain(['#f0c4cf', '#cfdbe6', '#e9c3bd'][i]), 10) }); bag.box([left(b) + 0.4, right(b) - 0.4], [0.2, 0.35], [0.1, 0.75], WOOD) } },
  'Flat with a loft room': { form: 'eaves', house: { pitch: 1.15, dormers: 0 }, tell: (bag, _, b) => {
    const rise = (b.top - b.eaves) / (b.deep / 2)
    const at = (u: number, t: number): [number, number, number] => [b.x + u, b.eaves + rise * t + 0.22, b.front - t]
    bag.quad(at(-1.1, 0.7), at(1.1, 0.7), at(1.1, 2.3), at(-1.1, 2.3), ink(K.window, '#efe4e2', 2.2, 2, 11, OPENING.casement), [[0, 0], [1, 0], [1, 1], [0, 1]])
    const x = right(b) - 0.7
    for (const u of [-0.2, 0.2]) bag.rod([x + u, 0, 1.5], [x + u, b.eaves + 0.3, 0.3], 0.04, 0.04, TIMBER, 4)
    for (let i = 1; i < b.eaves / 0.45; i++) { const t = (i * 0.45) / (b.eaves + 0.3); bag.rod([x - 0.2, i * 0.45, 1.5 - 1.2 * t], [x + 0.2, i * 0.45, 1.5 - 1.2 * t], 0.03, 0.03, TIMBER, 3) }
  } },
  // small houses
  'Two-up two-down': { wide: 5.2, floors: 2, tell: (bag, _, b) => { airing(bag, b, 0.72, 3.85, 1.4, 1.5, '#b8485a'); bag.box([b.x + b.wide * 0.22 - 0.4, b.x + b.wide * 0.22 + 0.4], [2.7, 3.3], [0.25, 0.28], plain('#e7c05a'), '') } },
  'End terrace': { form: 'gable', tell: (bag, _, b) => { // a painted sunrise, high in the gable
    const [y, q] = [b.eaves + 0.5, 0.95]
    bag.blob([b.x, y, b.front + 0.04], [q * 0.5, q * 0.5, 0.05], plain('#f0b45a'), undefined, 0, 1)
    for (let i = 0; i < 7; i++) { const a = -1.5 + i * 0.5; bag.triangle([b.x + Math.sin(a - 0.12) * q * 0.62, y + Math.cos(a - 0.12) * q * 0.62, b.front + 0.09], [b.x + Math.sin(a) * q * 1.1, y + Math.cos(a) * q * 1.1, b.front + 0.09], [b.x + Math.sin(a + 0.12) * q * 0.62, y + Math.cos(a + 0.12) * q * 0.62, b.front + 0.09], plain('#e0703a')) }
  } },
  'Bargain at auction': { tell: (bag, _, b) => { const s = b.x > 0 ? -1 : 1; for (const z of [-1.4, -b.deep + 1.4]) { bag.rod([b.x + s * (b.wide / 2 + 1.9), 0, z], [b.x + (s * b.wide) / 2, 4.4, z], 0.13, 0.13, TIMBER, 5); bag.rod([b.x + s * (b.wide / 2 + 1.1), 0, z], [b.x + (s * b.wide) / 2, 2.4, z], 0.1, 0.1, TIMBER, 5) } bag.box([b.x + s * (b.wide / 2 + 0.1) - 0.12, b.x + s * (b.wide / 2 + 0.1) + 0.12], [0.4, 5], [-b.deep + 1, -1], WOOD, '') } },
  'Terrace with a cellar': { tell: (bag, _, b) => {
    bag.box([b.x - 0.2, b.x + 1.5], [0, 0.28], [0.1, 1.2], STONE); bag.quad([b.x - 0.05, 0.31, 1.1], [b.x + 1.35, 0.31, 1.1], [b.x + 1.35, 0.31, 0.2], [b.x - 0.05, 0.31, 0.2], bulb(1.5, warm))
    for (let i = 0; i < 8; i++) bag.lathe(b.x + 0.1 + (i % 4) * 0.36, 0.4 + Math.floor(i / 4) * 0.4, [[0.11, 0.3], [0.11, 0.5], [0, 0.55]], plain(['#c8485a', '#e7a04f', '#7a5f86'][i % 3]), 6)
    bag.glow(b.x + 0.6, 0.8, 3, 1.1)
  } },
  // places that are not quite houses
  'Static caravan': { tell: (bag, _, b) => { bag.box([left(b) + 0.3, left(b) + 0.9], [0, 0.35], [b.front + 0.2, b.front + 0.7], STONE); bird(bag, b.x + 1, b.top, b.front - 1.2, 0.6, '#efe9ee') } },
  "Shepherd's hut": { count: 1, tell: (bag, { wide }) => { sheep(bag, wide / 2 - 1.4, -1.2, -0.7) } },
  'Beach hut, inland': { count: 2, wall: ink(K.cloth, '#5f8fae', 0.55, 0), tell: (bag, { wide }) => { deckchair(bag, wide / 2 - 1.5, -1.3, -0.35, '#c0503f'); deckchair(bag, wide / 2 - 2.8, -1.1, 0.2, '#e7a04f') } },
  'Cabin in the woods': { tell: (bag, { wide }, b) => {
    for (let k = 0; k < 3; k++) for (let i = 0; i < 6 - k; i++) bag.rod([-wide / 2 + 0.6 + (i + k / 2) * 0.32, 0.17 + k * 0.28, -2.6], [-wide / 2 + 0.6 + (i + k / 2) * 0.32, 0.17 + k * 0.28, -1.7], 0.15, 0.15, plain('#a5744f'), 7)
    for (const u of [-0.3, 0.35]) { bag.blob([b.x + u, b.top + 0.42, b.front + 0.2], [0.2, 0.3, 0.18], plain('#8a6a58'), undefined, 0, 1); for (const e of [-0.08, 0.08]) bag.blob([b.x + u + e, b.top + 0.55, b.front + 0.36], [0.06, 0.06, 0.04], bulb(1.2, '#ffd98a'), undefined, 0, 0) }
  } },
  'Timeshare fortnight': {},
  // machines
  'Three vending machines': { count: 3 },
  'Vending round': { count: 6, tell: (bag, { wide, colour }) => {
    car(bag, wide / 2 - 1.3, 0.9, Math.PI / 2 + 0.1, colour, true)
    bag.at(wide / 2 - 3.6, 0, 0.6, 0, () => { bag.rod([0, 0, 0], [0, 1.6, 0], 0.05, 0.05, IRON, 4); for (let i = 0; i < 12; i++) { const [a, c] = [(i / 12) * 6.283, ((i + 1) / 12) * 6.283]; bag.rod([Math.sin(a) * 0.6, 2.1 + Math.cos(a) * 0.6, 0], [Math.sin(c) * 0.6, 2.1 + Math.cos(c) * 0.6, 0], 0.06, 0.06, GILT, 4) } for (const u of [-0.35, 0, 0.35]) { bag.rod([u, 1.55, 0.06], [u * 1.6, 0.75, 0.06], 0.05, 0.05, GILT, 4); bag.box([u * 1.6 - 0.02, u * 1.6 + 0.16], [0.75, 0.9], [0.03, 0.09], GILT, '') } })
  } },
  'Hot drinks round': { count: 6, word: 'HOT DRINKS', tell: (bag, { r }, b) => { steam(bag, b.x - 1, 2.2, 0.2, r, 0.8); steam(bag, b.x + 1.2, 2.2, 0.2, r, 0.8); person(bag, b.x - b.wide / 2 - 0.8, 0.1, '#b07a94', 0.4) } },
  'Exclusive vending territory': { count: 1, tell: (bag, { wide, colour }) => easel(bag, wide / 2 - 2.6, -0.6, -0.12, 3, 2, () => {
    bag.quad([-1.4, 0.8, 0.02], [1.4, 0.8, 0.02], [1.4, 2.6, 0.02], [-1.4, 2.6, 0.02], plain('#8fb0c4'))
    for (const [u, y, q, h] of [[-0.6, 1.8, 0.6, 0.5], [0.3, 1.5, 0.7, 0.45], [0.8, 2.15, 0.35, 0.3]]) bag.blob([u, y, 0.03], [q, h, 0.02], plain('#a8b878'), undefined, 0, 1)
    bag.lathe(0.1, 0.1, [[0, 1.45], [0.13, 1.7], [0.13, 1.85], [0, 1.95]], plain(colour), 8)
  }) },
  // shops that are mostly parcels
  'Dog bandana shop': { word: 'BANDANAS', shop: { inside: OPENING.shop }, tell: (bag, _, b) => { for (const [i, u] of [-0.9, 0.1, 1.1].entries()) dog(bag, b.x + u, 1.3 + (i % 2) * 0.4, [0.5, -0.3, -0.9][i], ['#8a6a48', '#e6d8c8', '#4a3a40'][i], ['#d3435a', '#3f7aa0', '#e7a04f'][i]) } },
  'Spreadsheet templates': { word: 'TEMPLATES', wall: ink(K.plaster, '#f0ebe4'), house: { every: 1.25, storey: 2.6, windows: OPENING.casement }, floors: 3, tell: (bag, _, b) => { for (const s of [0.08, 0.92]) { bag.box([left(b) + s * b.wide - 0.3, left(b) + s * b.wide + 0.3], [0, 0.4], [0.7, 1.3], PALE); hedge(bag, left(b) + s * b.wide - 0.26, left(b) + s * b.wide + 0.26, 0.74, 1.26, 1.5) } } },
  'Small pyjamas': { word: 'PYJAMAS', tell: (bag, _, b) => {
    const s = b.x > 0 ? -1 : 1
    const x = b.x + s * (b.wide / 2 + 0.2)
    bag.rod([x, 3.2, 0.3], [x + s * 3.6, 3, 0.3], 0.02, 0.02, PALE, 3)
    for (let i = 0; i < 5; i++) { const u = x + s * (0.5 + i * 0.64); const by = ink(K.cloth, ['#8fb0d0', '#e9a0a8', '#efe0a8'][i % 3], 0.12, 0); bag.box([u - 0.18, u + 0.18], [2.66, 3.08], [0.28, 0.32], by, ''); for (const k of [-0.1, 0.1]) bag.box([u + k - 0.075, u + k + 0.075], [2.2, 2.64], [0.28, 0.32], by, '') }
  } },
  'Knitting pattern shop': { word: 'WOOL', shop: { inside: OPENING.shop }, tell: (bag, _, b) => { bag.box([b.x - 0.9, b.x + 0.9], [3.4, 3.5], [0, 1.5], WOOD, ''); teapot(bag, b.x, 3.5, 0.75, 1); for (let i = 0; i < 5; i++) bag.blob([right(b) - 0.5 - i * 0.42, 0.22 + (i % 2) * 0.3, 1.2], [0.24, 0.24, 0.24], ink(K.cloth, BLOOMS[i % 5], 0.07, 0), undefined, 0, 1) } },
  'Six-figure course reseller': { word: 'COURSES', tell: (bag, { wide }, b) => {
    const x = free(b, wide)
    bag.box([x - 0.35, x + 0.35], [0, 1.15], [-0.1, 0.25], WOOD); bag.quad([x - 0.45, 1.1, 0.4], [x + 0.45, 1.1, 0.4], [x + 0.45, 1.35, -0.1], [x - 0.45, 1.35, -0.1], WOOD)
    person(bag, x, -0.5, '#46405f')
    for (let i = 0; i < 8; i++) { const [u, z] = [x - 0.9 + (i % 4) * 0.6, 1.2 + Math.floor(i / 4) * 0.7]; bag.box([u - 0.2, u + 0.2], [0.4, 0.45], [z - 0.2, z + 0.2], plain('#d9738a'), ''); bag.box([u - 0.2, u + 0.2], [0.45, 0.9], [z + 0.16, z + 0.2], plain('#d9738a'), ''); for (const k of [-0.16, 0.16]) bag.box([u + k - 0.02, u + k + 0.02], [0, 0.4], [z - 0.16, z + 0.16], IRON, 'tb') }
  } },
  // vans
  'Toastie trailer': { word: 'TOASTIES', tell: (bag, { r }, b) => queue(bag, b.x + 0.4, -0.9, 6, r, [0.68, 0.14]) },
  'Soup van': { word: 'SOUP', tell: (bag, { r }, b) => { steam(bag, b.x - 0.8, 3.1, -3, r, 1.5); bag.lathe(b.x + 1.1, -3.2, [[0.45, 2.86], [0.55, 3.5], [0.6, 3.52], [0, 3.45]], plain('#c0503f'), 12) } },
  'Jacket potato van': { word: 'POTATOES', tell: (bag, { wide, foot, r }, b) => {
    const x = wide / 2 - 1.8
    bag.at(x, 0, -4.9, 0, () => { bag.box([-1.7, 1.7], [-foot, 6.4], [-3, 0], { ...ink(K.brick, '#b57f6c'), info: [1.13, 2.9, 7, OPENING.office + 32] }, 'b', ink(K.slate, '#5a5168')); person(bag, 0.55, 0.12, '#a6483e', 0, 3.2, 0.8) })
    bag.blob([b.x + 0.9, 3.35, -3.2], [0.8, 0.42, 0.5], plain('#b8875a'), r, 0.12, 1); bag.blob([b.x + 0.9, 3.72, -3.1], [0.22, 0.12, 0.2], plain('#f4dc8a'), undefined, 0, 0)
  } },
  // rows of houses
  'Refurbished terrace': { count: 4, wall: ink(K.stone, '#e9ded0'), house: { heads: true, bands: true } },
  'Pair of terraces': { count: 2, tell: (bag, { style }, b) => { fence(bag, [b.x - 2.6, 1], [b.x - 0.7, 1], style.stone, 'wall', 0.7); fence(bag, [b.x + 0.7, 1], [b.x + 2.6, 1], style.stone, 'wall', 0.7); bag.at(b.x, 0, 1.4, 0.5, () => { bag.box([-0.35, 0.35], [0.1, 0.4], [-0.4, 0.4], plain('#c0503f'), ''); bag.rod([0, 0.3, -0.3], [0, 1, -1], 0.04, 0.04, IRON, 4) }) } },
  'Three terraces in a row': { count: 3, tell: (bag, { r }, b) => { for (let i = 0; i < 3; i++) { const x = left(b) + (b.wide * (i + 0.22)) / 3; bag.rod([x, 2.2, 0], [x, 2.2, 0.5], 0.13, 0.13, PALE, 8); bag.rod([x, 2.2, 0.45], [x, 2.5, 0.5], 0.13, 0.13, PALE, 8); steam(bag, x, 2.7, 0.55, r, 0.55) } } },
  'A street of twelve terraces': { count: 12 },
  // students
  'House by the campus': { tell: (bag, _, b) => { cone(bag, b.x, 2.86, 0.4); bicycle(bag, right(b) - 1, 0.9, 0.2, '#3f7aa0'); pane(bag, (u, v) => [b.x + b.wide * 0.3 + u, 1 + v, 0.14], 0.7, 1, OPENING.small, '#efe4e2', 3) } },
  'Five-bed student house': { tell: (bag, _, b) => { for (const [i, x] of [left(b) + 0.35, right(b) - 0.35].entries()) { bag.rod([x, 0, 0.12], [x, b.eaves, 0.12], 0.08, 0.08, plain('#6a5a78'), 5); for (let y = 2; y < b.eaves; y += 2.7) bag.rod([x, y, 0.12], [x + (i ? -1.2 : 1.2), y + 0.4, 0.12], 0.05, 0.05, plain('#6a5a78'), 4) } airing(bag, b, 0.3, 3.8, 0.7, 1, '#d3435a'); airing(bag, b, 0.55, 3.8, 0.7, 1.1, '#5f9ab0'); airing(bag, b, 0.8, 6.6, 0.7, 0.9, '#e7a04f') } },
  'Six-bed student house': { tell: (bag, _, b) => { for (let i = 0; i < 6; i++) bicycle(bag, left(b) + 0.8 + i * (b.wide - 1.6) / 5, 1.1, 1.2 + (i % 2) * 0.25, ['#c0503f', '#3f7aa0', '#e7a04f', '#5f8a6c', '#7a5f86', '#d9738a'][i]) } },
  'Eight-bed student house': { floors: 4, tell: (bag, { r }, b) => { bag.lathe(b.x + 1.3, 0.7, [[0.3, 0.8], [0.34, 1.12], [0.3, 1.12], [0, 0.9]], plain('#b8b0c0'), 10); bag.rod([b.x + 1.6, 1.05, 0.7], [b.x + 2.2, 1.1, 0.7], 0.05, 0.05, IRON, 4); bag.box([b.x + 0.7, b.x + 1.9], [0.7, 0.8], [0.3, 1.1], WOOD); for (const u of [0.8, 1.8]) bag.rod([b.x + u, 0, 0.7], [b.x + u, 0.7, 0.7], 0.05, 0.05, TIMBER, 4); steam(bag, b.x + 1.3, 1.3, 0.7, r, 0.5) } },
  'House miles from campus': { tell: (bag, { wide }, b) => { const x = b.x > 0 ? -wide / 2 + 1.9 : wide / 2 - 1.9; busStop(bag, x, 0.5); bag.rod([x - 0.7, 0.62, 0.35], [x + 0.35, 0.62, 0.35], 0.2, 0.22, plain('#5f7a9a'), 7); bag.blob([x + 0.62, 0.68, 0.35], [0.15, 0.15, 0.15], plain('#c99a80'), undefined, 0, 1) } },
  'Halls by the university': { tell: (bag, _, b) => { for (const x of [-1.2, 1.2]) person(bag, x * 2, 1.2, x > 0 ? '#c0503f' : '#46617f', -x) ; bicycle(bag, b.x + 3.4, 1, 0.1, '#e7a04f') } },
  'Student rooms over a bakery': { wall: ink(K.brick, '#c0937a'), tell: (bag, { wide, colour, r }) => {
    for (const s of [-1, 1]) {
      const x = s * (wide / 2 - 1.6)
      pane(bag, (u, v) => [x + u, 0.35 + v, 0.13], 2.4, 2.1, s < 0 ? OPENING.cafe : OPENING.workshop, '#4a3a55', x)
      bag.box([x - 1.35, x + 1.35], [2.55, 3.1], [0, 0.22], plain(colour), '')
      sign(bag, { long: 2.6, at: (u, y, out = 0) => [x - 1.3 + u, y, 0.22 + out] }, 1.3, 2.57, 2.3, 0.5, 'BAKER', colour, 0.02)
      bag.glow(x, 1.4, 5, 1.1)
      for (let k = 0; k < 3; k++) { bag.box([x - 0.9, x + 0.9], [0.35 + k * 0.45, 0.4 + k * 0.45], [0.7, 1.2], WOOD, ''); for (let i = 0; i < 4; i++) bag.blob([x - 0.65 + i * 0.44, 0.52 + k * 0.45, 0.95], [0.19, 0.12, 0.17], plain('#c98a4a'), r, 0.1, 0) }
    }
  } },
  // by the sea and in the country
  'Harbour cottage': { house: { storey: 2.75 }, tell: (bag, _, b) => { barrel(bag, right(b) - 0.4, b.front + 0.5); for (let i = 0; i < 3; i++) bag.lathe(left(b) + 0.5 + i * 0.1, b.front + 0.6, [[0.36 - i * 0.04, i * 0.14], [0.4 - i * 0.04, 0.07 + i * 0.14], [0.36 - i * 0.04, 0.14 + i * 0.14]], plain('#d9c4a0'), 10); bag.box([left(b) + 0.4, left(b) + 1], [2.05, 2.1], [b.front + 0.02, b.front + 0.4], WOOD, '') } },
  'Clifftop cottage': { wall: ink(K.plaster, '#f4ece8'), tell: (bag, { wide }, b) => { fence(bag, [-wide / 2, 0.9], [wide * 0.08, 0.9], PALE, 'pickets', 0.9); fence(bag, [wide * 0.08 + 2, 0.9], [wide / 2, 0.9], PALE, 'pickets', 0.9); bird(bag, b.x, b.top, b.front - 3, 0.6, '#efe9ee') } },
  'Converted barn': { tell: (bag, { wide }, b) => { const x = free(b, wide); fence(bag, [x - 1, 0.5], [x + 1, 0.5], WOOD, 'rails', 1.1); cow(bag, x - 0.2, -1, 0.4) } },
  'Nine cottages on a bay': {},
  // guest houses
  'Seaside guest house': { word: 'SEA VIEW', house: { every: 2.7 }, tell: (bag, _, b) => { bird(bag, right(b) - 0.6, 3.25, 0.95, 0.3, '#f4eff2', 1.3); deckchair(bag, left(b) + 1, 1, 0.3, '#3f7aa0') } },
  'Tired guest house': { wall: ink(K.plaster, '#dcc4b8'), tell: (bag, _, b) => { bag.box([left(b) + 1.6, left(b) + 2.4], [0, 0.12], [0.7, 1.1], plain('#8a5a48')); person(bag, left(b) + 2, 1.2, '#b07a94', 0.4, -0.3); cat(bag, right(b) - 1.4, 0, 0.8, -0.8) } },
  'Moorland guest house': { wall: ink(K.stone, '#a89a98'), tell: (bag, { style }, b) => {
    bag.box([left(b) + 0.4, left(b) + 2.4], [0.5, 0.56], [0.6, 1.1], WOOD); for (const u of [0.5, 2.3]) bag.rod([left(b) + u, 0, 0.85], [left(b) + u, 0.9, 0.85], 0.05, 0.05, TIMBER, 4)
    for (let i = 0; i < 6; i++) { const x = left(b) + 0.62 + i * 0.3; bag.box([x - 0.09, x + 0.09], [0.56, 0.95], [0.74, 0.92], plain(['#3f6b4f', '#8a5a48', '#c0503f'][Math.floor(i / 2)]), 'b'); bag.box([x - 0.09, x + 0.09], [0.56, 0.68], [0.9, 1.1], plain(['#3f6b4f', '#8a5a48', '#c0503f'][Math.floor(i / 2)]), 'b') }
    fence(bag, [b.x + 1, 1.2], [right(b) + 0.4, 1.2], style.stone, 'wall', 0.9)
  } },
  'Historic guest house': { wall: ink(K.plaster, '#f0e4d4'), form: 'gable', house: { every: 2.3 }, tell: (bag, _, b) => {
    const side = face(b)
    const beam = (s0: number, y0: number, s1: number, y1: number) => { const [dx, dy] = [s1 - s0, y1 - y0]; const l = Math.hypot(dx, dy); const [nx, ny] = [(-dy / l) * 0.1, (dx / l) * 0.1]; bag.quad(side.at(s0 - nx, y0 - ny, 0.05), side.at(s1 - nx, y1 - ny, 0.05), side.at(s1 + nx, y1 + ny, 0.05), side.at(s0 + nx, y0 + ny, 0.05), plain('#4a3438')) }
    const n = Math.max(3, Math.round(b.wide / 2.3))
    for (let i = 0; i <= n; i++) { const s = 0.1 + ((b.wide - 0.2) * i) / n; beam(s, 0, s, b.eaves) }
    for (let y = 2.8; y < b.eaves; y += 2.8) beam(0, y, b.wide, y)
    for (const s of [0.05, 0.95]) beam(s * b.wide, b.eaves, b.wide / 2, b.top - 0.3)
    beam(b.wide * 0.2, b.eaves + 0.1, b.wide * 0.8, b.eaves + 0.1)
  } },
  'Guest house by the old road': { wall: ink(K.stone, '#cdb49a'), tell: (bag, _, b) => { bag.at(left(b) + 0.2, 0, 1.3, 0.2, () => { bag.box([-0.3, 0.3], [-0.2, 0.85], [-0.16, 0.16], STONE); bag.rod([0, 0.85, -0.16], [0, 0.85, 0.16], 0.3, 0.3, STONE, 10) }); bag.at(right(b) - 1.2, 3.6, 0.2, 0, () => { bag.box([-0.8, 0.8], [0, 1.1], [0, 0.1], plain('#4a3a55'), ''); bag.box([-0.45, 0.45], [0.35, 0.75], [0.1, 0.16], GILT, ''); for (const u of [-0.32, 0.32]) bag.lathe(u, 0.14, [[0, 0.16], [0.16, 0.3], [0, 0.44]], GILT, 8) }) } },
  'Thirty rooms on the sea front': { tell: (bag, { r }) => { for (let i = 0; i < 5; i++) { const a = -1.1 + i * 0.55; person(bag, 3 + Math.sin(a) * 1.3, 0.8 + Math.cos(a) * 0.6, ['#d9738a', '#7a8fa8', '#e7a04f', '#b07a94', '#5d6f5a'][i], a + Math.PI, -0.36); bag.blob([3 + Math.sin(a) * 0.95, 0.75, 0.8 + Math.cos(a) * 0.35], [0.12, 0.1, 0.12], plain(BLOOMS[i % 5]), r, 0.1, 0) } } },
  // blocks of flats
  'Block of six flats': { floors: 3, tell: (bag, _, b) => { bins(bag, left(b) + 0.6, 0.6, 6); for (const s of [0.42, 0.7]) show(bag, b, s, 0.02, 1, 2.2, OPENING.door, s < 0.5 ? '#3f6b80' : '#d9a058', 0.1) } },
  'Block of eight flats': { tell: (bag, _, b) => { bells(bag, b, 0.5, 8); lampPost(bag, b.x + 0.9, 0, 0.7, 2.6) } },
  'Block of twelve flats': { floors: 5, tell: (bag, _, b) => {
    const x = b.x
    bag.box([x - 0.9, x + 0.9], [-0.4, b.eaves + 1.4], [-0.2, 1.1], ink(K.brick, '#a87567'), 'b', ink(K.slate, '#5a5168'))
    bag.quad([x - 0.6, 0.4, 1.13], [x + 0.6, 0.4, 1.13], [x + 0.6, b.eaves + 0.8, 1.13], [x - 0.6, b.eaves + 0.8, 1.13], ink(K.glasshouse, '#efe4e2'))
    bag.box([x - 0.55, x + 0.55], [b.eaves * 0.5, b.eaves * 0.5 + 2], [1.12, 1.2], bulb(2.6, warm), ''); bag.glow(x, 1.8, 5, 0.9)
  } },
  'Half-finished flats': { form: 'flat', floors: 4, tell: (bag, { colour, r }, b) => {
    for (const s of [0.06, 0.35, 0.65, 0.94]) for (const z of [-0.4, -b.deep + 0.4]) bag.box([left(b) + s * b.wide - 0.13, left(b) + s * b.wide + 0.13], [b.eaves, b.eaves + 2.6], [z - 0.13, z + 0.13], STONE, 'b')
    bag.at(0, b.eaves + 0.2, 0, 0, () => { table(bag, b.x - 1.6, -2.4, plain(colour)); table(bag, b.x + 1.8, -3.4, plain('#e7a04f')); pots(bag, r, left(b) + 0.6, right(b) - 0.6, -0.7, 6); bench(bag, b.x, -5, 0) })
    const x = right(b) - 1.3
    bag.rod([x, b.eaves, -b.deep + 1.4], [x, b.eaves + 7, -b.deep + 1.4], 0.16, 0.16, plain('#e7a04f'), 4); bag.rod([x + 1.6, b.eaves + 6.6, -b.deep + 1.4], [x - 5, b.eaves + 7, -b.deep + 1.4], 0.12, 0.09, plain('#e7a04f'), 4)
    bag.rod([x - 4.4, b.eaves + 6.9, -b.deep + 1.4], [x - 4.4, b.eaves + 4.2, -b.deep + 1.4], 0.025, 0.025, IRON, 3); bag.box([x - 4.7, x - 4.1], [b.eaves + 3.8, b.eaves + 4.2], [-b.deep + 1.1, -b.deep + 1.7], plain(colour), ''); bag.box([x + 1, x + 1.9], [b.eaves + 6, b.eaves + 6.6], [-b.deep + 1, -b.deep + 1.8], STONE, '')
  } },
  'Flats with a cladding letter': { wide: 8.6, tell: (bag, { colour }, b) => sheeting(bag, b, colour) },
  'Flats with a roof garden': { form: 'flat', tell: (bag, { r, style }, b) => {
    bag.at(0, b.eaves + 0.25, 0, 0, () => { tree(bag, b.x - 2.4, 0, -3, r.pick(style.trees), 3.8, r); tree(bag, b.x + 2.2, 0, -4.6, 'blossom', 3.4, r); tree(bag, b.x + 0.4, 0, -2, 'bush', 1.3, r); hedge(bag, left(b) + 0.4, right(b) - 0.4, -0.7, -0.35, 0.7, '#d3435a'); table(bag, b.x + 1, -2.4, plain('#e7a04f')); washing(bag, left(b) + 0.8, b.x + 0.6, -5.4, r) })
    bag.rod([right(b) - 0.2, 0.2, 0.14], [right(b) - 0.2, b.eaves, 0.14], 0.09, 0.09, COPPER, 5); bag.quad([right(b) - 0.75, 0.05, 1], [right(b) + 0.35, 0.05, 1], [right(b) + 0.35, 0.05, 0.1], [right(b) - 0.75, 0.05, 0.1], POOL)
  } },
  'Flats over a row of shops': { word: 'LAMPS', shop: { inside: OPENING.shop }, floors: 4, tell: (bag, { r }, b) => { for (let i = 0; i < 4; i++) { const x = left(b) + 1.1 + i * 0.75; bag.rod([x, 2.5, 0.4], [x, 2.1 - (i % 2) * 0.3, 0.4], 0.02, 0.02, IRON, 3); bag.lathe(x, 0.4, [[0.22, 1.8 - (i % 2) * 0.3], [0.1, 2.1 - (i % 2) * 0.3]], bulb(4), 7) } pots(bag, r, b.x + 0.8, right(b) - 0.4, 1.2, 6) } },
  'Flats above a library': {},
  'Sixty flats by a canal': {},
  // washing
  'Corner laundrette': { tell: (bag, _, b) => { const s = b.x > 0 ? -1 : 1; const x = b.x + (s * b.wide) / 2; bag.rod([x - s * 3.4, 3.7, 0.5], [x, 3.6, 0.5], 0.02, 0.02, PALE, 3); for (let i = 0; i < 7; i++) { const u = x - s * (0.35 + i * 0.44); const by = plain(['#d3435a', '#3f7aa0', '#e7a04f', '#efe4e2', '#7a5f86', '#5f9a7a', '#d9738a'][i]); bag.box([u - 0.08, u + 0.08], [3.2, 3.6], [0.47, 0.53], by, ''); bag.box([u - 0.08, u + 0.2], [3.12, 3.26], [0.47, 0.53], by, '') } } },
  'Two laundrettes': { wide: 5.6, tell: (bag, stand, b) => { const x = free(b, stand.wide) - (b.x > 0 ? -0.9 : 0.9); bag.at(x, 0, -5.8, 0, () => { bag.box([-1.9, 1.9], [-0.5, 3.4], [-2.4, 0], ink(K.plaster, '#dfe6e2'), 'b', ink(K.slate, '#5a5168')); pane(bag, (u, v) => [u, 0.4 + v, 0.06], 3, 1.9, OPENING.laundry, '#4a3a55', 5); bag.box([-1.7, 1.7], [2.5, 3.1], [0, 0.2], plain(stand.colour), ''); sign(bag, { long: 3.4, at: (s, y, out = 0) => [-1.7 + s, y, 0.2 + out] }, 1.7, 2.53, 3.1, 0.52, 'WASH & DRY', stand.colour, 0.02); bag.glow(0, 1.2, 4, 1) }) } },
  'Laundrette by the river': { tell: (bag, _, b) => { const side = face(b); slab(bag, side, 0, b.wide, 0.5, 0.62, 0, 0.03, plain('#6f7f78')); bag.quad([left(b) - 0.2, 0.07, 1.9], [right(b) + 0.2, 0.07, 1.9], [right(b) + 0.2, 0.07, 1.2], [left(b) - 0.2, 0.07, 1.2], POOL); for (let i = 0; i < 3; i++) bag.at(left(b) + 1 + i * 0.95, 0, 0.75, 0, () => { bag.box([-0.4, 0.4], [0, 0.95], [-0.35, 0.35], plain('#f2ecf2'), ''); pane(bag, (u, v) => [u, 0.22 + v, 0.37], 0.55, 0.55, OPENING.round, '#b8b0c0', i) }) } },
  'Laundrette by the bus stop': { tell: (bag, { wide }, b) => busStop(bag, b.x > 0 ? -wide / 2 + 1.9 : wide / 2 - 1.7, 0.6) },
  'A hotel laundry': {},
  'Eleven laundrettes in one town': { wide: 12, floors: 3, house: { deep: 9 }, tell: (bag, { r }, b) => { for (let i = 0; i < 10; i++) { const x = left(b) + 0.9 + ((b.wide - 1.8) * i) / 9; const y = 3.9 + (i % 2) * 0.35; bag.lathe(x, 0.3, [[0.34, y], [0.34, y + 0.1]], bulb(1.4, '#cfe6f0'), 10); pane(bag, (u, v) => [x + u, y - 0.34 + v, 0.36], 0.68, 0.68, OPENING.round, BLOOMS[i % 5], i) } washing(bag, left(b), right(b), 1.9, r) } },
  'Hand car wash': { tell: (bag, { wide, r }) => { for (const [x, z] of [[-wide * 0.3, 0.9], [-wide * 0.1, 0.5]]) { bucket(bag, x, z, '#d9a058'); person(bag, x + 0.5, z, r.pick(['#5d7fa0', '#c98a6a']), 2.8) } bag.blob([-wide * 0.2, 0.2, 1.1], [0.5, 0.25, 0.4], plain('#f3eef4'), r, 0.15, 1) } },
  'Robot car wash': { tell: (bag, { wide, colour }) => {
    const x = -wide * 0.2
    bag.lathe(x, 0.7, [[0.5, 0], [0.4, 0.5], [0.3, 0.6]], plain('#6a5a78'), 10)
    for (const [a, c, q] of [[[x, 0.6, 0.7], [x - 0.4, 3.4, 0.4], 0.24], [[x - 0.4, 3.4, 0.4], [x + 1.5, 4.5, -0.6], 0.2], [[x + 1.5, 4.5, -0.6], [x + 1.9, 3, -1], 0.15]] as const) bag.rod(a, c, q, q * 0.85, plain('#e7a04f'), 7)
    bag.blob([x + 1.9, 2.7, -1], [0.5, 0.4, 0.5], plain(colour), undefined, 0, 1); bag.blob([x - 0.4, 3.4, 0.4], [0.3, 0.3, 0.3], IRON, undefined, 0, 1)
    person(bag, x - 1.3, 1, '#5d6f5a', 1); bag.box([x - 1.2, x - 0.9], [1.05, 1.35], [1.15, 1.2], PALE, '')
  } },
  'Jet wash on the ring road': { word: 'JET WASH', tell: (bag, { wide }) => { car(bag, -wide * 0.3, 2, Math.PI / 2, '#a6483e'); car(bag, wide * 0.12, 2, Math.PI / 2, '#46617f') } },
  'Five car washes near the coast': { count: 5, tell: (bag, { wide, r }) => { for (let i = 0; i < 5; i++) bag.blob([-wide / 2 + wide * (i + 0.5) / 5, 0.05, 0.7], [0.8, 0.12, 0.5], plain('#dcc49a'), r, 0.2, 0) } },
  // storage
  'Container storage': {},
  'Self-storage yard': { wide: 11, tell: (bag, _, b) => bag.at(b.x + 2.4, 0, 1.4, -0.15, () => { const by = plain('#b8586a'); bag.box([-1, 1], [0.12, 0.45], [-0.4, 0.4], by, ''); bag.box([-1, 1], [0.45, 0.95], [-0.45, -0.2], by, ''); for (const u of [-1.05, 1.05]) bag.box([u - 0.14, u + 0.14], [0.1, 0.65], [-0.45, 0.4], by, ''); lampPost(bag, -1.6, 0, -0.2, 1.7) }) },
  'Riverside storage': { wide: 11, tell: (bag, _, b) => { bag.box([left(b) - 0.2, right(b) + 0.2], [0.34, 0.5], [0, 1.6], WOOD, ''); for (let x = left(b); x <= right(b); x += b.wide / 5) bag.rod([x, -0.2, 1.4], [x, 0.4, 1.4], 0.12, 0.12, TIMBER, 6); bag.quad([left(b) - 0.2, 0.06, 2.1], [right(b) + 0.2, 0.06, 2.1], [right(b) + 0.2, 0.06, 1.5], [left(b) - 0.2, 0.06, 1.5], POOL) } },
  'Six hundred storage units': {},
  // cafes
  'Station cafe': { tell: (bag, _, b) => { const x = right(b) + 0.7; bag.rod([x, 0, 0.8], [x, 3.4, 0.8], 0.08, 0.07, IRON, 6); for (const s of [1, -1]) clock(bag, (u, v) => [x + s * u, 3.7 + v, 0.8 + s * 0.14], 0.62, 2.7); bag.rod([x, 3.7, 0.68], [x, 3.7, 0.92], 0.7, 0.7, IRON, 14) } },
  'Garden centre cafe': { word: 'SCONES', tell: (bag, { wide, r }, b) => {
    const [a, c] = b.x > 0 ? [-wide / 2 + 0.3, left(b) - 0.5] : [right(b) + 0.5, wide / 2 - 0.3]
    const m = (a + c) / 2
    const glass = ink(K.glasshouse, '#efe4e2')
    bag.box([a, c], [0.4, 2.3], [-7, -4.4], glass, 'tb'); bag.box([a - 0.05, c + 0.05], [0, 0.4], [-7.05, -4.35], ink(K.brick, '#a97468'), 'b')
    for (const [z0, z1] of [[-4.35, -5.7], [-7.05, -5.7]]) { const p = [[a, 2.3, z0], [c, 2.3, z0], [c, 3.4, z1], [a, 3.4, z1]] as const; if (z0 > z1) bag.quad(p[0], p[1], p[2], p[3], glass); else bag.quad(p[1], p[0], p[3], p[2], glass) }
    bag.glow(m, -4, 4, 0.8); pots(bag, r, a, c, -0.5, 6)
  } },
  'Cafe by the swimming baths': { tell: (bag, { wide }, b) => {
    const x = b.x > 0 ? -wide / 2 + 2.3 : wide / 2 - 2.3
    bag.at(x, 0, -5.6, 0, () => { bag.box([-2, 2], [-0.4, 4], [-3, 0], ink(K.stone, '#dcc4a8'), 'b'); bag.as('roof', () => { for (let i = 0; i < 6; i++) { const [p, q] = [(i / 6) * Math.PI, ((i + 1) / 6) * Math.PI]; bag.quad([Math.cos(p) * 2.1, 4 + Math.sin(p) * 1.5, 0.15], [Math.cos(p) * 2.1, 4 + Math.sin(p) * 1.5, -3.1], [Math.cos(q) * 2.1, 4 + Math.sin(q) * 1.5, -3.1], [Math.cos(q) * 2.1, 4 + Math.sin(q) * 1.5, 0.15], COPPER); bag.triangle([Math.cos(p) * 2, 4 + Math.sin(p) * 1.4, 0], [Math.cos(q) * 2, 4 + Math.sin(q) * 1.4, 0], [0, 4, 0], ink(K.glasshouse, '#efe4e2')) } }); for (const u of [-1.2, 0, 1.2]) pane(bag, (p, q) => [u + p, 0.5 + q, 0.07], 0.9, 2.5, OPENING.arched, '#efe4e2', u * 4 + 5); sign(bag, { long: 4, at: (s, y, out = 0) => [-2 + s, y, out] }, 2, 3.3, 2, 0.55, 'BATHS', '#3f6b80', 0.05) })
    airing(bag, b, 0.3, 3.9, 0.7, 1.1, '#5f9ab0'); airing(bag, b, 0.7, 3.9, 0.7, 1.1, '#efe4e2')
  } },
  'Concept cafe': { word: 'CONCEPT', wall: ink(K.plaster, '#6f6478'), tell: (bag, _, b) => { bag.box([left(b) + 0.5, left(b) + 2.7], [0.72, 0.8], [1, 1.5], WOOD, ''); for (const u of [0.7, 2.5]) bag.rod([left(b) + u, 0, 1.25], [left(b) + u, 0.72, 1.25], 0.04, 0.04, IRON, 4); for (let i = 0; i < 3; i++) { const x = left(b) + 0.95 + i * 0.65; bag.box([x - 0.24, x + 0.24], [0.8, 0.84], [1.08, 1.42], plain('#4a4458'), ''); bag.box([x - 0.12, x + 0.12], [0.84, 0.9], [1.15, 1.37], plain('#c98a4a'), '') } } },
  'Cafe with a famous cake': { word: 'CAKE', tell: (bag, { wide }, b) => { bag.box([b.x - 1.2, b.x + 1.2], [3.36, 3.46], [0, 1.9], WOOD, ''); cake(bag, b.x, 3.46, 0.9, 1.1); const x = free(b, wide); bag.at(x, 0, -5.6, 0, () => { bag.box([-1, 1], [-0.4, 2.3], [-1.6, 0], ink(K.plaster, '#dfe6e2'), 'b', ink(K.slate, '#5a5168')); pane(bag, (u, v) => [u, 0.4 + v, 0.06], 1.5, 1.5, OPENING.cafe, '#4a3a55', 9); bag.glow(0, 0.8, 3, 0.8) }) } },
  'A garden cafe with peacocks': { wide: 5.4, tell: (bag, { wide, r }, b) => {
    // an orangery, with glass from end to end
    const [a, c] = b.x > 0 ? [-wide / 2 + 0.3, left(b) - 0.3] : [right(b) + 0.3, wide / 2 - 0.3]
    const front = { long: c - a, at: (s: number, y: number, out = 0) => [a + s, y, -6 + out] as const }
    bag.box([a, c], [-0.4, 4.2], [-9.6, -6], ink(K.stone, '#e6d3bc'), 'b')
    const n = 4
    for (let i = 0; i < n; i++) pane(bag, (u, v) => [a + ((c - a) * (i + 0.5)) / n + u, 0.3 + v, -5.93], ((c - a) / n) * 0.72, 3.1, OPENING.arched, '#efe4e2', i * 4)
    slab(bag, front, -0.15, c - a + 0.15, 4, 4.35, 0, 0.3, PALE)
    const glass = ink(K.glasshouse, '#efe4e2')
    bag.quad([a, 4.35, -6], [c, 4.35, -6], [c - 1, 5.8, -7.8], [a + 1, 5.8, -7.8], glass); bag.quad([c, 4.35, -9.6], [a, 4.35, -9.6], [a + 1, 5.8, -7.8], [c - 1, 5.8, -7.8], glass)
    bag.triangle([c, 4.35, -6], [c, 4.35, -9.6], [c - 1, 5.8, -7.8], glass); bag.triangle([a, 4.35, -9.6], [a, 4.35, -6], [a + 1, 5.8, -7.8], glass)
    bag.glow((a + c) / 2, -5, 8, 1)
    fence(bag, [a, 0.7], [c, 0.7], STONE, 'wall', 0.95)
    peacock(bag, a + 1.6, 0.95, 0.7, 0.3, true); peacock(bag, c - 1.2, 0.95, 0.7, 1.4, false); peacock(bag, (a + c) / 2, 0, -5, -0.5, false)
    pots(bag, r, a + 0.4, c - 0.4, -5.6, 7)
  } },
  'Nine cafes on one railway line': {},
  // the rest, which are like nothing else as they stand
  'Hats for large heads': { word: 'HATS', wide: 9.2, floors: 3, shop: { inside: OPENING.shop, awning: true }, tell: (bag, { colour }, b) => { hat(bag, b.x, b.eaves * 0.5 + 0.1, 0.9, 1.7, colour); bag.box([b.x - 0.9, b.x + 0.9], [b.eaves * 0.5 - 0.02, b.eaves * 0.5 + 0.14], [0, 1.4], WOOD, ''); for (const [i, u] of [-2.6, 2.6].entries()) hat(bag, b.x + u, 0.9, 1.5, 0.75, BLOOMS[i]) } },
  'Old railway station': {}, 'Storage in an old cinema': {}, 'Offices over a bus station': {}, 'A lighthouse with rooms': {}, 'Forty flats in an old mill': {},
  'Thirty garages behind a square': {}, 'A lodge at the top of a ski lift': {}, 'Six flats in a fire station': {}, 'A small island with cottages': {},
  'Forty snack machines at an airport': {}, 'Twelve festival food trucks': {}, 'A cold store by the docks': {}, 'The Plain Bill': {},
}
