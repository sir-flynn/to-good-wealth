// The six maps of a place, the widest first, and what each is made from and how closely it is kept.
export const SIZE = 2048

/**
 * Metres from the middle to an edge, the finest tiles worth fetching for it, how steep a slope it holds, and its packing. The coarse grid
 * of heights counts in steps, and the picture of slopes takes up what they leave out: larger ones cost little. In
 * the Alps, with the steps and packing below, 99 dots in 100 lie within 28, 6.5, 1.4 and 0.12 metres of the ground on levels 3 to 6, a seventh of
 * a dot's own width or less. With steps a quarter to a half as large, and less packing, it was 19, 4.8, 1.0 and 0.09.
 */
export const LEVELS = {
  1: { half: 3_200_000, steep: 14, height: 6, lights: 5, step: 24, quality: { colour: 62, relief: 38 } },
  2: { half: 800_000, steep: 9, picture: 7, height: 7, lights: 6, step: 16, quality: { colour: 64, relief: 34 } },
  3: { half: 200_000, steep: 5, picture: 9, height: 9, lights: 7, step: 8, quality: { colour: 58, relief: 34 } },
  4: { half: 50_000, steep: 3.2, picture: 11, height: 11, step: 4, quality: { colour: 54, relief: 32 } },
  5: { half: 12_500, steep: 2.4, picture: 13, height: 13, step: 1, quality: { colour: 52, relief: 26 } },
  6: { half: 3125, steep: 1.1, picture: 14, height: 14, step: 0.4, quality: { colour: 56, relief: 34 } },
}
export const DEEPEST = 6
/** The most bytes in one map, as the plan has it for the fine ones. */
export const MOST = { fine: 1_500_000, light: 700_000 }

/** EOX's picture of 2017 holds only Europe and the Mediterranean, and is the lighter one. It answers with blank tiles beyond them. */
export const pictureYear = ({ lat, lng }, half) => {
  const up = half / 111_320
  const across = up / Math.cos((lat * Math.PI) / 180)
  return lat - up > 34 && lat + up < 66 && lng - across > -12 && lng + across < 34 ? 2017 : 2016
}
