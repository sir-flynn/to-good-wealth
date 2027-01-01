// Who changes which file while the table is built: node design/table/owners.mjs [folder of frontend] [git ref ...]
// Reads the tree, and the files of any refs given, and fails on a file without an owner, with two, or on a line that matches nothing. EARLIER
// names what a piece changes before the owner has it. Check runs it. On a branch claude/table-b, given as BRANCH with
// what it goes into as BASE, it also fails when something is changed that is not B's. Somebody who adds a file gives it a line under their own letter.
import { execFileSync } from 'node:child_process'
const [root = 'frontend', ...refs] = process.argv.slice(2)
const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).split('\n').filter(Boolean)
const files = new Set(git('ls-files', 'src', 'tools'))
const kept = new Set(files)
for (const ref of refs) for (const file of git('ls-tree', '-r', '--name-only', ref, 'src', 'tools')) if (/^src|^tools/.test(file)) files.add(file)

/** Files first named win over folders: the most exact line is the one that counts. Braces, * for a part of a name and ** for any depth. */
export const OWNERS = {
  0: ['src/ui/tokens.css', 'src/ui/OpenedPanel.tsx', 'src/ui/panels.ts', 'src/ui/useLayout.ts', 'src/ui/plainly.test.tsx', 'src/ui/render.test.tsx', 'src/ui/common/**', 'src/ui/logic/**', 'src/ui/Logo.tsx', 'src/ui/logoPaths.ts', 'src/ui/homes.test.tsx',
    'src/ui/table/{Table,Thing,Slip,PaperCard,Opened,SheetTabs,Pages,Answers,Figures,Bars,Rows,Strip,BoardOutline}.*', 'src/ui/table/{places,public,usePlaces,useWindow,besidePicture}.ts', 'src/ui/table/{places.test.ts,private.test.tsx}',
    'src/ui/table/{room,film}.css', 'src/ui/table/giveWay.ts', 'src/ui/table/Alike.*', 'src/ui/table/stages/{index.ts,props.ts,cards.tsx,dealt.tsx,dealt.test.tsx,testCard.tsx}', 'src/ui/table/forms/index.ts', 'src/ui/table/sheets/props.ts', 'src/ui/table/faces/{index,props}.ts', 'src/ui/table/emblems/{Emblem.tsx,group.ts,names.ts,emblems.test.ts}',
    'src/scene/camera/insets/{index,insets.test}.ts', 'tools/budget*.mjs', 'tools/{table,names,roles.test}.mjs', 'tools/table/*', 'tools/table/moments/base.tsx', 'src/settings/Switch.tsx'],

  A: ['src/ui/table/{Seat,DiceBlock,Seats,Layout,MoveCard,Throw,Corner,Brand,Edge,Headlines,Cover}.*', 'src/ui/table/{aside,lay,plainNews,useStill,useLate}.ts', 'src/ui/table/aside.test.ts', 'src/ui/table/{layout,nothingLost,mounted}.test.tsx', 'src/ui/turn/{useMove.ts,MoveParts.tsx,RollButtons.tsx}', 'src/scene/camera/insets/table.ts', 'src/ui/Hud.*', 'src/ui/turn/{ActionPanel.*,Stage.*,movePanel.ts,Dice.*,useCrowded*,useShown.ts,useKeepPlace*,useAction.ts,useMoving.ts,useHere.ts,CallContext.ts,useCallTitle.ts}', 'src/ui/layouts/**', 'src/ui/hobby/FlyButton.*', 'src/ui/race/SecondTurn.tsx',
    'src/ui/money/{MoneyButton,DreamReady}.*', 'src/ui/investor/useUnread.ts', 'src/ui/passport/PassportButton.*', 'src/ui/race/raceWords.ts', 'src/ui/letter/EnvelopeMark.*', 'src/ui/opening/{useOpening,useLooksRound,Opening}.ts',
    'src/scene/useCover.ts', 'src/scene/store*.ts', 'src/scene/camera/framing*.ts', 'src/scene/town/clearest.ts', 'src/settings/{MuteButton,SettingsButton,NowPlaying}.*', 'tools/{player,botGame,smoke,phoneGame,touch}.mjs'],

  B: ['src/ui/table/sheets/{statement,borrowing,owned}.tsx', 'src/ui/money/**', 'src/ui/pension/**', 'src/ui/insurance/{CoverPolicies,CoverPast,CoverQuote,Insurance}.*', 'src/ui/rates/{InterestRates,RateTable,BankRate,FixedDeal}.*', 'src/ui/remortgage/**', 'src/ui/works/**', 'src/ui/afford/LoanTerms.tsx', 'src/ui/romance/PartnerDetail.tsx', 'src/ui/rows/RowMoney.tsx', 'src/ui/tax/{TaxToCome,GainsFacts,AbroadColumn,HiddenColumn}.*', 'src/ui/vat/Turnover.*', 'src/ui/hobby/HobbyColumn.tsx'],

  C: ['src/ui/table/sheets/{dream,passport}.tsx', 'src/ui/passport/**', 'src/ui/dream/**', 'src/ui/residency/HotelNews.tsx', 'src/ui/money/{DreamButton,DreamWay}.*'],

  D: ['src/ui/table/sheets/investor.tsx', 'src/ui/investor/**', 'src/ui/common/QuantityStepper.*'],

  E: ['src/ui/table/sheets/{race,table,reputation,plate,counting,court,landmarks,letters}.tsx', 'src/ui/players/**', 'src/ui/race/**', 'src/ui/quarters/{QuarterList,QuartersSection}.*', 'src/ui/quarters/quarters.test.tsx', 'src/ui/landmarks/**', 'src/ui/fame/{Reputation*,YourName,Struck}.*', 'src/ui/relying/{CountingOnYou,Size}.*', 'src/ui/court/CourtRecord.tsx', 'src/ui/court/inCourt.ts', 'src/ui/gifts/{SendGift,gifts}.*', 'src/ui/gifts/gifts.test.tsx', 'src/ui/honours/{HonourRule,HonourMark}.*', 'src/ui/honours/honours.test.tsx', 'src/ui/letter/{LettersPanel,LetterList}.*'],

  F: ['src/ui/table/sheets/help.tsx', 'src/scene/camera/insets/before.ts', 'src/lobby/**', 'src/choosing/**', 'src/settings/**', 'src/ui/help/**', 'src/App.*', 'src/Backdrop.tsx', 'src/PartBoundary.*', 'src/part.*', 'src/privacy/**'],

  G: ['src/scene/camera/insets/over.ts', 'src/ui/over/**', 'src/ui/closing/EncoreBar.*'],

  H: ['src/ui/table/stages/roll.tsx', 'src/ui/table/faces/{dream,book,keys,passport,shares,plate,Sum}.tsx', 'src/ui/table/faces/{Faces.module.css,sum.test.ts}', 'src/ui/logic/slips/*.{ts,tsx}', 'src/ui/turn/{RollStage,Decisions,Decision,TurnNews,useTurnNews,EscapeNote,PassedNote,MissedNote,BeforeRoll,First,Read,LetterSlip,Welcome,WhatIsNew,Dealt,InReel,useTell,emblems}.*', 'src/ui/turn/{settled.ts,useOncePerGame*,loanHint.test.tsx,turnNews.test.tsx,beforeRoll.test.tsx}', 'src/ui/*/*Decision.tsx', 'src/ui/guide/**', 'src/ui/honours/HonourNews.*', 'src/ui/court/{CourtNews.tsx,useVerdictNews.ts}', 'src/ui/fame/FameNews*', 'src/ui/gifts/GiftChoice.tsx', 'src/ui/court/{GroundsChoice,SuitChoice}.tsx', 'src/ui/residency/StayChoice.tsx',
    'src/ui/insurance/CoverNote.tsx', 'src/ui/rows/{RowNews.tsx,useRowNews.ts}', 'src/ui/affairs/CarNote.tsx', 'src/ui/hobby/{HobbyNote,hobby.test}.tsx', 'src/ui/tax/{TaxLine,HiddenLine,MinistryNews,DaysNote}.tsx', 'src/ui/vat/{TurnoverLine,VATNews}.tsx', 'src/ui/romance/PartnerNews.tsx', 'src/ui/landmarks/BuildLine.tsx', 'src/ui/investor/{InvestorNews,EndingNews}.tsx', 'src/ui/afford/BorrowLink.tsx', 'src/ui/world/{WorldNews.tsx,useWorldNews.ts}'],

  I: ['src/ui/table/stages/choose.tsx', 'src/ui/table/forms/{property,shares,sale}.tsx', 'src/ui/table/emblems/{companies,homes}.tsx', 'src/ui/turn/ChooseStage.*', 'src/ui/card/**', 'src/ui/haggling/**', 'src/ui/afford/**', 'src/ui/quarters/{QuarterChoice,WhereItStands}.tsx', 'src/ui/vat/TradeFacts.tsx'],

  J: ['src/ui/table/forms/{stranger,story,craze,casino,meeting,last,caller}.tsx', 'src/ui/table/emblems/people.tsx', 'src/ui/approach/**', 'src/ui/affairs/**', 'src/ui/craze/**', 'src/ui/fame/{Answers,OutcomeNote}.tsx', 'src/ui/relying/**', 'src/ui/rows/{RowAnswers,RowNote,Pennant,rows.test}.*', 'src/ui/rows/pennants.ts', 'src/ui/romance/**', 'src/ui/hobby/**', 'src/ui/court/**'],

  K: ['src/ui/table/stages/opening.tsx', 'src/ui/table/forms/{bill,letter,payday,report}.tsx', 'src/ui/table/papers/**', 'src/ui/table/emblems/papers.tsx', 'src/ui/card/{HardshipNote,CompanyFacts,MonthlyLine}.*', 'src/ui/letter/**', 'src/ui/honours/OfferLetter.*', 'src/ui/tax/**', 'src/ui/vat/**', 'src/ui/sleeping/**', 'src/ui/opening/**', 'src/ui/works/ArrivalSummary.*'],

  L: ['src/ui/table/forms/{dream,stay,outing,giving,backing}.tsx', 'src/ui/table/emblems/places.tsx', 'src/ui/card/{Dream*,WhoseDream,Whose}.tsx', 'src/ui/card/YesOrNo.*', 'src/ui/card/{useDreamInView,useTight}.ts', 'src/ui/residency/**', 'src/ui/closing/**', 'src/ui/craze/{LegacyNews.tsx,useLegacyNews.ts,SavedNote.tsx}', 'src/ui/race/LastBuys.*', 'src/ui/landmarks/Thanks.tsx'],

  M: ['src/ui/table/stages/{paused,moving,watch}.tsx', 'src/ui/turn/{WatchStage,WatchCard,SmallCard,Waiting,MovingStage,TurnBar,QuietNote}.*', 'src/ui/turn/{useCountdown,useWaited,watched,idle,watched.test}.ts', 'src/ui/turn/others.test.tsx', 'src/ui/pause/**', 'src/ui/closing/{CallTime,CallVote}.*', 'src/ui/common/{Notices,Announcer}.*', 'src/ui/players/{BedButton,TableChoices}.*'],

  N: ['src/ui/table/sheets/{world,row}.tsx', 'src/ui/towns/**', 'src/ui/common/BayButton.*', 'src/ui/world/**', 'src/ui/rows/{RowLine,RowDialog}.*', 'src/ui/guide/BoardHint.*', 'src/scene/world/{WorldPanels,MapCredits,MapCreditsButton,Credits,SeeWhere}*', 'src/scene/world/focus*.ts', 'src/scene/labels/**', 'src/scene/board/{CrazeLabel,SpaceLabel}.tsx', 'src/scene/celebrations/**', 'src/scene/honours/**', 'tools/towns/table.mjs'],

  O: ['src/reel/**'],

  P: ['src/ui/table/moving/**', 'src/ui/table/{motion,times}.ts', 'src/ui/table/faces/keyShape.ts'],
}
/** Changed by one piece in an earlier wave, before its owner has it. Nobody else may. */
export const EARLIER = {
  0: ['src/ui/common/**', 'src/ui/turn/ActionPanel.tsx', 'src/ui/money/Statement.tsx', 'src/scene/store.ts', 'src/scene/celebrations/Celebrations.tsx', 'src/scene/board/CrazeLabel.tsx', 'src/scene/town/clearest.ts'],
  A: ['src/ui/turn/RollStage.tsx', 'src/ui/common/BayButton.tsx', 'src/ui/table/stages/{roll,moving}.tsx', 'src/ui/table/faces/**'],
}
/** What every piece may add to, in lines of its own: the tabs that have moved, the names that the tools look for, and who sees what of a player. */
const SHARED = ['src/ui/logic/sheetTabs.ts', 'tools/names.mjs', 'src/ui/table/private.test.tsx']
/** Kept as they are, or not touched by the table: everything else outside the interface. */
const APART = [/^src\/(?!ui\/|lobby\/|choosing\/|settings\/|reel\/|App|Backdrop|PartBoundary)/, /^tools\//]

const braces = (glob) => { const found = glob.match(/^(.*?)\{([^{}]*)\}(.*)$/); return found ? found[2].split(',').flatMap((one) => braces(found[1] + one + found[3])) : [glob] }
const pattern = (glob) => new RegExp(`^${glob.replace(/[.+()]/g, '\\$&').replace(/\*\*/g, '\u0001').replace(/\*/g, '[^/]*').replace(/\u0001/g, '.*')}$`)
const exactness = (glob) => (glob.endsWith('/**') ? glob.split('/').length : 100) + (glob.includes('*Decision') ? -10 : 0)
const lines = Object.entries(OWNERS).flatMap(([who, globs]) => globs.flatMap(braces).map((glob) => ({ who, glob, is: pattern(glob), exact: exactness(glob), used: false })))
export function ownerOf(file) {
  const moments = /^tools\/table\/moments\/([a-q])\.tsx$/.exec(file) // each piece has a file of them by its own letter
  if (moments) return [moments[1].toUpperCase()]
  const found = lines.filter(({ is }) => is.test(file))
  for (const line of found) line.used = true
  const best = Math.max(...found.map(({ exact }) => exact))
  return [...new Set(found.filter(({ exact }) => exact === best).map(({ who }) => who))]
}
const faults = []
const sums = {}
for (const file of files) {
  const who = ownerOf(file)
  if (who.length > 1) faults.push(`${file} has ${who.join(' and ')}`)
  if (!who.length && !APART.some((apart) => apart.test(file))) faults.push(`${file} has nobody`)
  if (who.length === 1) (sums[who[0]] ??= []).push(file)
}
for (const { who, glob, used } of lines) if (!used) faults.push(`${who}: ${glob} matches nothing`)

// A branch claude/table-b is piece B, and is held to its own files.
const piece = /^claude\/table-([a-q])(?:-|$)/.exec(process.env.BRANCH ?? '')?.[1].toUpperCase()
if (piece && process.env.BASE) {
  const may = [...SHARED, ...(EARLIER[piece] ?? [])].flatMap(braces).map(pattern)
  for (const file of git('diff', '--name-only', '--relative', `${process.env.BASE}...HEAD`, '--', 'src', 'tools')) {
    const who = ownerOf(file)
    if (who.length && !who.includes(piece) && !may.some((is) => is.test(file))) faults.push(`${file} belongs to ${who.join(' and ')}, and ${piece} has changed it: ask them first`)
  }
}
if (process.env.SHOW) console.log(sums[process.env.SHOW]?.join('\n'))
console.log(Object.entries(sums).map(([who, list]) => `${who} ${list.length}`).join(', '), `of ${files.size} files, ${files.size - kept.size} of them from the branches`)
console.log(faults.length ? faults.join('\n') : 'Every file has one owner.')
if (faults.length) process.exitCode = 1
