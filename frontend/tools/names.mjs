// Every name that the tools find something by, in one place and on a line of its own. A part that gives a button or a region another name changes its
// line here and no tool. The gaps are for the sake of two people who do so at once.
export const NAMES = {
  // F: before a game
  yourName: 'Your name',
  create: 'Create a game',
  joinGame: /^Join game/,
  addBot: 'Add a bot',
  start: 'Start the game',
  pickOne: 'Pick one for me',
  dreamTab: 'Your dream',
  aDream: /^Invisible House/,
  shortRace: /^Short/,
  newHere: 'Watch the introduction',
  watchAgain: 'Watch again',
  help: 'How to play',
  ofTheHelp: /^(Go and|See the)/,
  settings: 'Settings',
  lowPicture: /^Low/,
  motion: 'Motion',
  realWorld: 'The real world',
  fetchAll: 'Fetch them all the same',
  sound: /sound/,

  // A: the frame, the move and the dice
  move: /move$/,
  yourMove: 'Your move',
  roll: /^Roll/,
  showMove: 'Show the move',
  carryOn: 'Carry on',
  carryOnAlone: /^Carry on$/,

  // B: the bank book
  money: /Money and loans/,
  moneyOrCash: /Money and loans|^£/,
  growOrDoUp: /^(Grow it|Do it up)/,
  whatYouOwn: 'What you own', // on the table a phone has this tab to press before anything owned or owed can be

  // C: the passport and the picture
  dreamPage: 'Your dream',
  passport: /^Passport/,
  dreamOnceMore: 'See your dream once more',

  // D: shares
  shares: /Stock market/,
  cashLeft: 'What is Cash left?',
  buyTwo: /^Buy 2 /,

  // E: people, the race and the plate
  everything: 'Everything so far',
  visitTown: /^Visit (?!your)/,
  finishEarly: 'Finish early',

  // G: the end
  podium: 'The podium',
  skipToResults: 'Skip to the results',
  next: 'Next',
  howYouChose: 'How well you chose',
  carryOnLiving: 'Carry on living',
  playAgain: 'Play again together',
  playAgainAnyhow: /^Play again/,
  leave: 'Leave',

  // L: a dream on a card
  buyDream: /^Buy (?!it|a stake)/,

  // M: others, time and trouble
  pauseGame: 'Pause the game',
  pause: 'Pause',
  aPause: 'A pause',
  resume: 'Resume the game',
  askEverybody: 'Ask everybody',
  callingTime: 'Calling time',
  agree: 'Agree',

  // N: the board and the world
  yourTown: /^Your town$/,
  tryAgain: 'Try again',
  lookRound: 'Look round the world',
  lookRoundOrWhere: /^(Look round the world|See where)/,
  seeWhere: /^See where/,
  flyThere: 'Fly there',
  flyingTo: /^Flying to/,
  flyingHome: /^Flying home/,
  away: 'Away from the board',
  backToBoard: 'Back to the board',
  seeBay: 'See the whole bay',
  yourTownExactly: 'Your town',
  aPicture: /^A picture of/,
  seePicture: 'See the picture',

  // Of everybody
  close: 'Close',
}

/** The same in the new frame, for the tools that are asked to play in it: SMOKE_FRAME=table. */
export const ON_TABLE = process.env.SMOKE_FRAME === 'table'
if (ON_TABLE) Object.assign(NAMES, {
  money: /^Bank book/,
  moneyOrCash: /^Bank book/,
  shares: /^Shares/,
  corner: /^Settings, sound and help/,
  settings: /^Settings$/,
  showMove: /^Show the (card|pause)$/,
  everything: 'What has happened',
})
