// Who changes which file while the table is built: node table-owners.mjs [folder of frontend] [git ref ...]
// Reads the tree, and the files of any refs given, and fails on a file without an owner, with two, or on a line that matches nothing. EARLIER
// names what a piece changes before the owner has it. Piece 0 puts it in design/table/ and in Check, and a pull request is held against it.
import { execFileSync } from 'node:child_process'
const [root = 'frontend', ...refs] = process.argv.slice(2)
const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).split('\n').filter(Boolean)
const files = new Set(git('ls-files', 'src', 'tools'))
const kept = new Set(files)
for (const ref of refs) for (const file of git('ls-tree', '-r', '--name-only', ref, 'src', 'tools')) if (/^src|^tools/.test(file)) files.add(file)

/** Files first named win over folders: the most exact line is the one that counts. Braces, * for a part of a name and ** for any depth. */
export const OWNERS = {
  0: ['src/ui/tokens.css', 'src/ui/OpenedPanel.tsx', 'src/ui/panels.ts', 'src/ui/useLayout.ts', 'src/ui/plainly.test.tsx', 'src/ui/render.test.tsx', 'src/ui/common/**', 'src/ui/logic/**', 'src/ui/Logo.tsx', 'src/ui/logoPaths.ts',
    'src/scene/camera/insets.ts', 'tools/budget*.mjs', 'src/lobby/Panel.*', 'src/settings/Switch.tsx'],
  A: ['src/ui/Hud.*', 'src/ui/common/Tools.*', 'src/ui/turn/{ActionPanel.*,Stage.*,movePanel.ts,Dice.*,useCrowded*,useShown.ts,useKeepPlace*,useAction.ts,useMoving.ts,useHere.ts,CallContext.ts,useCallTitle.ts}', 'src/ui/layouts/**', 'src/ui/hobby/FlyButton.*', 'src/ui/race/SecondTurn.tsx',
    'src/ui/money/{MoneyPanel,MoneyButton,DreamReady}.*', 'src/ui/investor/{MarketButton,NewReport}.*', 'src/ui/investor/useUnread.ts', 'src/ui/passport/PassportButton.*', 'src/ui/players/{PlayersStrip,TurnButton,PlayerChip}.*', 'src/ui/race/RaceLine.*', 'src/ui/letter/{LettersButton,EnvelopeMark}.*', 'src/ui/opening/{useOpening,useLooksRound,Opening}.ts',
    'src/scene/useCover.ts', 'src/scene/store*.ts', 'src/scene/camera/framing*.ts', 'src/scene/town/clearest.ts', 'src/settings/{MuteButton,SettingsButton,NowPlaying}.*', 'tools/{player,botGame,smoke,phoneGame,touch}.mjs'],
  B: ['src/ui/money/**', 'src/ui/pension/**', 'src/ui/insurance/{CoverPolicies,CoverPast,CoverQuote,Insurance}.*', 'src/ui/rates/{InterestRates,RateTable,BankRate,FixedDeal}.*', 'src/ui/remortgage/**', 'src/ui/works/**', 'src/ui/afford/LoanTerms.tsx', 'src/ui/romance/PartnerDetail.tsx', 'src/ui/rows/RowMoney.tsx', 'src/ui/tax/{TaxToCome,GainsFacts,AbroadColumn,HiddenColumn}.*', 'src/ui/vat/Turnover.*', 'src/ui/hobby/HobbyColumn.tsx'],
  C: ['src/ui/passport/**', 'src/ui/dream/**', 'src/ui/residency/HotelNews.tsx', 'src/ui/money/{DreamButton,DreamWay,GoodLifeProgress}.*'],
  D: ['src/ui/investor/**', 'src/ui/common/QuantityStepper.*'],
  E: ['src/ui/players/**', 'src/ui/race/**', 'src/ui/quarters/{QuarterList,QuartersSection}.*', 'src/ui/quarters/quarters.test.tsx', 'src/ui/landmarks/**', 'src/ui/fame/{Reputation*,YourName,FameProgress,Struck}.*', 'src/ui/fame/ReputationDetail.module.css', 'src/ui/relying/{CountingOnYou,NextInLine,WhoCounts,Size}.*', 'src/ui/court/CourtRecord.tsx', 'src/ui/gifts/{SendGift,gifts}.*', 'src/ui/gifts/gifts.test.tsx', 'src/ui/honours/{HonourRule,HonourMark}.*', 'src/ui/honours/honours.test.tsx', 'src/ui/letter/{LettersPanel,LetterList}.*'],
  F: ['src/lobby/**', 'src/choosing/**', 'src/settings/**', 'src/ui/help/**', 'src/App.*', 'src/Backdrop.tsx', 'src/PartBoundary.*', 'src/privacy/**'],
  G: ['src/ui/over/**', 'src/ui/closing/EncoreBar.tsx'],
  H: ['src/ui/turn/{RollStage,Decisions,Decision,TurnNews,useTurnNews,EscapeNote,PassedNote,MissedNote}.*', 'src/ui/turn/{settled.ts,useOncePerGame*,loanHint.test.tsx,turnNews.test.tsx}', 'src/ui/*/*Decision.tsx', 'src/ui/guide/**', 'src/ui/honours/HonourNews.*', 'src/ui/court/{CourtNews.tsx,useVerdictNews.ts}', 'src/ui/fame/FameNews*', 'src/ui/gifts/GiftChoice.tsx', 'src/ui/court/{GroundsChoice,SuitChoice}.tsx', 'src/ui/residency/StayChoice.tsx',
    'src/ui/insurance/CoverNote.tsx', 'src/ui/rows/{RowNews.tsx,useRowNews.ts}', 'src/ui/affairs/CarNote.tsx', 'src/ui/hobby/{HobbyNote,hobby.test}.tsx', 'src/ui/tax/{TaxLine,HiddenLine,MinistryNews,DaysNote}.tsx', 'src/ui/vat/{TurnoverLine,VATNews}.tsx', 'src/ui/romance/PartnerNews.tsx', 'src/ui/landmarks/BuildLine.tsx', 'src/ui/investor/{InvestorNews,EndingNews}.tsx', 'src/ui/afford/BorrowLink.tsx', 'src/ui/world/{WorldNews.tsx,useWorldNews.ts}'],
  I: ['src/ui/turn/ChooseStage.*', 'src/ui/card/**', 'src/ui/haggling/**', 'src/ui/afford/**', 'src/ui/quarters/{QuarterChoice,WhereItStands}.tsx', 'src/ui/vat/TradeFacts.tsx'],
  J: ['src/ui/approach/**', 'src/ui/affairs/**', 'src/ui/craze/**', 'src/ui/fame/{Answers,OutcomeNote}.tsx', 'src/ui/relying/**', 'src/ui/rows/{RowAnswers,RowNote,Pennant,rows.test}.*', 'src/ui/rows/pennants.ts', 'src/ui/romance/**', 'src/ui/hobby/**', 'src/ui/court/**'],
  K: ['src/ui/card/{HardshipNote,CompanyFacts,MonthlyLine}.*', 'src/ui/letter/**', 'src/ui/honours/OfferLetter.*', 'src/ui/tax/**', 'src/ui/vat/**', 'src/ui/sleeping/**', 'src/ui/opening/**', 'src/ui/works/ArrivalSummary.tsx'],
  L: ['src/ui/card/{Dream*,StayFacts,WhoseDream}.tsx', 'src/ui/card/{useDreamInView,useLeftOut}.ts', 'src/ui/residency/**', 'src/ui/closing/**', 'src/ui/craze/{LegacyNews.tsx,useLegacyNews.ts,SavedNote.tsx}', 'src/ui/race/LastBuys.*', 'src/ui/landmarks/Thanks.tsx'],
  M: ['src/ui/turn/{WatchStage,Waiting,MovingStage,TurnBar,QuietNote}.*', 'src/ui/turn/{useCountdown,useWaited}.ts', 'src/ui/pause/**', 'src/ui/closing/{CallTime,CallVote}.tsx', 'src/ui/common/{Notices,Announcer}.*', 'src/ui/players/{BedButton,TableChoices}.*'],
  N: ['src/ui/towns/**', 'src/ui/common/BayButton.*', 'src/ui/world/**', 'src/ui/rows/{RowLine,RowDialog}.*', 'src/ui/guide/BoardHint.*', 'src/scene/world/{WorldPanels,MapCredits,MapCreditsButton,Credits,SeeWhere}*', 'src/scene/world/focus*.ts', 'src/scene/labels/**', 'src/scene/board/{CrazeLabel,SpaceLabel}.tsx', 'src/scene/celebrations/**', 'src/scene/honours/**', 'tools/towns/table.mjs'],
  O: ['src/reel/**'],
}
/** Changed by one piece in an earlier wave, before its owner has it. Nobody else may. */
export const EARLIER = { 0: ['src/ui/common/**', 'src/ui/turn/ActionPanel.tsx'], A: ['src/ui/turn/RollStage.tsx', 'src/ui/common/BayButton.tsx'] }
/** Kept as they are, or not touched by the table: everything else outside the interface. */
const APART = [/^src\/(?!ui\/|lobby\/|choosing\/|settings\/|reel\/|App|Backdrop|PartBoundary)/, /^tools\//]

const braces = (glob) => { const found = glob.match(/^(.*?)\{([^{}]*)\}(.*)$/); return found ? found[2].split(',').flatMap((one) => braces(found[1] + one + found[3])) : [glob] }
const pattern = (glob) => new RegExp(`^${glob.replace(/[.+()]/g, '\\$&').replace(/\*\*/g, '\u0001').replace(/\*/g, '[^/]*').replace(/\u0001/g, '.*')}$`)
const exactness = (glob) => (glob.endsWith('/**') ? glob.split('/').length : 100) + (glob.includes('*Decision') ? -10 : 0)
const lines = Object.entries(OWNERS).flatMap(([who, globs]) => globs.flatMap(braces).map((glob) => ({ who, glob, is: pattern(glob), exact: exactness(glob), used: false })))
export function ownerOf(file) {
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
if (process.env.SHOW) console.log(sums[process.env.SHOW]?.join('\n'))
console.log(Object.entries(sums).map(([who, list]) => `${who} ${list.length}`).join(', '), `of ${files.size} files, ${files.size - kept.size} of them from the branches`)
console.log(faults.length ? faults.join('\n') : 'Every file has one owner.')
if (faults.length) process.exitCode = 1
