// Every name that the tools find something by, in one place and on a line of its own. A part that gives a button or a region another name changes its
// line here and no tool. The gaps are for the sake of two people who do so at once.
export const NAMES = {
  // F: before a game
  yourName: 'Your name',
  create: 'Create a game',
  joinGame: /^Join game/,
  addBot: /^Add a bot in a free seat/, // its place at the table, as the way on says “Add a bot” too while nobody else is there
  start: 'Start the game',
  pickOne: 'Pick one for me',
  dreamTab: 'Your dream',
  aDream: /^Invisible House/,
  shortRace: /^Short/,
  newHere: 'Watch the introduction',
  watchAgain: 'Watch again',
  help: 'How to play',
  ofTheHelp: /^(Go and|See the)/,
  settings: /^Settings$/,
  corner: /^Settings, sound and help/, // the one button for all of that on a small window
  lowPicture: /^Low/,
  motion: 'Motion',
  realWorld: 'The real world',
  fetchAll: 'Fetch them all the same',
  sound: /sound/,
  didNotLoad: /^Something did not load/,

  // A: the frame, the move and the dice
  move: /move$/,
  yourMove: 'Your move',
  roll: /^Roll/,
  sued: /is taking you to court/,
  settle: /^Settle/,
  showMove: /^Show the (card|pause)$/,
  carryOn: 'Carry on',
  carryOnAlone: /^Carry on$/,

  // B: the bank book
  money: /^Bank book/,
  growOrDoUp: /^(Grow it|Do it up)/,
  moreOfBook: 'More',
  marketInBook: /^Stock market/,
  whatYouOwn: 'What you own', // on the table a phone has this tab to press before anything owned or owed can be

  // C: the passport and the picture
  dreamPage: 'Your dream',
  picture: /^Your dream, /,
  passport: /^Passport/,
  dreamOnceMore: 'See your dream once more',

  // D: shares
  shares: /^Shares/,
  cashLeft: 'What is Cash left?',
  buyTwo: /^Buy 2 /,

  // E: people, the race and the plate
  everything: 'What has happened',
  everybody: /Look at (everybody|your dream and money)$/,
  race: /^The flag is at/,
  theirCard: /Look at their dream and money$/,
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
  toTown: /^(Your town|Try again|On its way|See what has changed)$/,
  lookRoundHere: /^Look round(\.|$)/,
  tryAgain: 'Try again',
  lookRound: 'Look round the world',
  lookRoundOrWhere: /^Look round the world|See where/,
  seeWhere: /See where .+ is$/,
  flyThere: /^Fly there, to /,
  flyingTo: /^Flying to/,
  flyingHome: /^Flying home/,
  away: 'Away from the board',
  backToBoard: 'Back to the board',
  seeBay: 'Whole bay',
  yourTownExactly: 'Your town',
  aPicture: /^A picture of/,
  seePicture: 'See the picture',

  // Of everybody
  close: 'Close',
}
