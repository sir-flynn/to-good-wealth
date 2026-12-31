// The six maps of a place, the widest first, and what each is made from and how closely it is kept.
export const SIZE = 2048

/** Metres from the middle to an edge, the finest tiles worth fetching for it, how steep a slope it holds, and its packing. */
export const LEVELS = {
  1: { half: 3_200_000, steep: 14, height: 6, lights: 5, step: 6, quality: { colour: 72, relief: 62 } },
  2: { half: 800_000, steep: 9, picture: 7, height: 7, lights: 6, step: 4, quality: { colour: 74, relief: 58 } },
  3: { half: 200_000, steep: 5, picture: 9, height: 9, lights: 7, step: 2, quality: { colour: 70, relief: 62 } },
  4: { half: 50_000, steep: 3.2, picture: 11, height: 11, step: 1, quality: { colour: 66, relief: 60 } },
  5: { half: 12_500, steep: 2.4, picture: 13, height: 13, step: 0.5, quality: { colour: 64, relief: 52 } },
  6: { half: 3125, steep: 1.1, picture: 14, height: 14, step: 0.2, quality: { colour: 66, relief: 60 } },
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
