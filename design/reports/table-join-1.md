# table-join-1: one table out of seven pieces

Branch `claude/table-join-1`, from `claude/table`, and pushed as `claude/table` too. **H to N start from there.**

The seven pieces are joined, the new frame is the only one, and whole games have been played in it on a laptop, a wide screen and phones, in Chromium, Firefox and WebKit. Check is green on `1b57c714` but for `TestEveryOtherRace`, as known: 81.1% for the normal race of two without the running start, 80.4% for the short one ([run 53100550827](https://github.com/sir-flynn/to-good-wealth/actions/runs/53100550827)). This report is the only thing after that commit.

## For the owner to decide

1. **Shares cannot be sold to pay for a deal.** With a card out, the bank book leads to the market and back to the card, on a phone too. But the server shuts the market from your roll until your turn is over, and so it did in the old frame. The way is there; the rule stops it. Leave it, or let shares be sold (not bought) while a deal lies there?
2. **The opened dream and the passport on a phone** are in the artifact `table-wave-1`, and you have not seen them yet. They were made without a drawing at that size.
3. **Who was counted on by whom** no longer stands on anybody else's card. No drawing has it, and it is not among the public facts.

## 1. Joined

`table-a`, `-b`, `-c-clean`, `-d`, `-e-clean`, `-f` and `-g-clean`, one at a time, with types and tests after each. The only conflict was in `private.test.tsx`, where everybody adds lines. The guard of the maps was run over the whole history before each push, and is clean and unchanged.

## 2. Mended once

- **`Opened`** hangs, fits and keeps clear of a notch at every size, and has "somebody needs you" inside the window. It is bound by its `look`, with places for tabs, for what stands beside, for a note and for a button. The four covers made from outside have gone.
- **`Explain`** keeps Escape only when it was asked for. D's way round it is out.
- **For the one who joins:** a seat opens its own player's card, the envelope opens the letters, `LastBuys` and `ArrivalSummary` open what you own, help and hints say "bank book", "Pension" and "Borrowing", and nobody is "playing" once the game is over.
- **Fame:** an opened place card says "30 minutes of fame", as a public fact.
- **The rosette** is one chance in five in words too. The same fault was in two other dreams: the school for young founders costs 15% less, not a tenth, and the lake cabin 60% less, not 40%. The game was right each time; only words changed.
- **Found on the way:** the slip "Reach £… to buy it" lay there while the card for that very thing was out. It waits now.

## 3. The checks that were red now and then

**`towns:table`: the tool, not the game.** My first thought, a slow first picture, was wrong: with the processor held back eight times the old wait still passed each time. The cause is that the turn comes to the player during the visit when the bot goes first, and then the game calls the camera home, as it should. With the bot first it failed 4 of 4; with the player first 0 of 3. The tool also took the words of the button for having arrived. It now waits for the player's own turn, reads where the bar says you are, and looks only above the cards: cream cards had counted as green, so that a phone with no town drawn still gave 21 to 24%. With the towns made invisible it fails, on laptop and phone.

**`smoke:phones`, *Buy 2*: the tool, as far as I can tell.** I could not bring back the moment itself. The tool looked, and pressed a while later; by then a cost could have taken the cash, and the button goes with it. A player sees why it cannot be bought. The tool now buys when there is cash for two of the dearest, and otherwise comes back later. It still fails if the button is missing while there is money, or if nobody ever bought.

**Three more came up in my own last runs of Check**, and none was run again until I knew why.

- **`smoke`: a real fault of the game, mended.** Somebody who had the settings open lost them when the window became wide or narrow, as the sheet belonged to the button in the corner, and another button takes its place. It was the same in the lobby and on the first page. The sheet is kept by the corner itself now, and `smoke` widens a window with the settings open.
- **`smoke:phones`, six minutes and no end: the tool.** The game was going on, only very slowly. When another player takes you to court, the dice stay shut until you have answered, and the page says so; the tool tapped the dice all the same, for about three minutes, until the server went on without it. Nothing kept from that run says that there was a case in it. But I saw the stop here in a game of my own, and brought it about with a server that sues people on purpose: the old tool stood still at each case, and the new one settles in just over a second and plays to the end.
- **`smoke:phones` in WebKit: my own fault in this branch, mended.** The end of a game is fetched 20 seconds into it. When the line was down just then, that failed, and a part that fails to come has the page reload itself once the line is back, in the middle of whatever somebody was doing. It is now fetched only while there is a line. Shown in Chromium with a longer cut: the old code reloads 11 seconds after the line is mended, the new one does not. And where such a reload is still needed, it waits until no sheet is open (`newRelease.ts`, with a test).

## 4. Turned on

`?frame=table`, the three old layouts, `MoneyPanel`, the strips of players and some 20 other parts have gone. What is left of the old frame is for the reel alone, until O: `ActionPanel`, `RollButtons`, `MoneyButton`, `PassportButton` and a few rules in `ui/layouts`.

| Gzipped | Now | Limit, not moved |
|---|---|---|
| The board | 408.4 KB | 461.7 |
| **The table** | **137.9** | **142.2** |
| The end of a game, by itself | 15.7 | 20, new line |
| The first page | 124.2 | 133.2 |
| The towns | 87.6 | 90 |

**How the table came under its limit, plainly:** with the old frame gone it still weighed 149.0. The end of a game is now fetched by itself, 20 seconds into a game, and has a line of its own. So 11 KB left the table, but the two together are 153.6.

**Still to be lost:** the plan wants 122.2 at the very end, so **about 16 KB**. Each form of H to M has to take its old one away when it comes:

| Who | What goes |
|---|---|
| H | `RollStage`, `Decisions`, `TurnNews` and the notes on the dusk card, as they become slips |
| I, and whoever is last of I to L | `CardStage`, `CardActions` |
| J, K, L, M | Their old stages and facts under the card |
| O | `ActionPanel`, `RollButtons`, `MoneyButton`, `PassportButton`, `ui/layouts` |
| Q | `covered`, `lines`, the side sheet of `Dialog`, `useMoreBelow`, `useCrowded` |

I have not weighed these one by one. The new forms weigh something too, so 122.2 is a goal and not yet a sum that comes out.

**`npm run measure`** against `claude/joined-2`, five starts each, drawn by software: the first words after 0.1 s and the board after 1.3 s in both. Fetched before the board 901 KB, was 876; by the time a game runs 1,639 KB, was 1,387, mostly the pictures of dreams in the lobby.

## 5. Looked at

Whole games against bots at 1366x768, 1920x1080, 390x844 and 844x390, and a game between phones at 390x664, 844x390 and 360x740, all with the real board. `npm run table` besides, at its 13 sizes, and with the keyboard at the narrow ones. Each sheet was set beside its drawing where there is one.

How it looks: on a laptop, sheets, lobby and end are plainly one thing now, cream paper in coloured covers over the board. On a phone each sheet hangs from the seats, with its tabs on top and one wide *Close* below. The weakest are the passport with all stamps, whose right page is nearly empty, and the cards, which are still dusk (see 6).

**`table-wave-1`** is an artifact of that run of Check, 22 pictures, kept for 30 days: welcome, lobby, opening, Money, Shares, Passport, Dream, Race, Everybody, Settings and podium, at 1366x768 and 390x844. I could not fetch it back from here, as the network does not allow it. What I looked at is what the same tool drew here.

**Made one family:** one paper, one kind of cover and tab, one *Close* in one place, one heading for a part, and the same words for the same thing in all sheets.

**Mended from what I saw:**
- First page: no box round logo and words. A shade of dusk in the sky keeps them at 9 to 1 or better.
- Lobby on a phone: "Start without them". A screen reader still hears the whole name.
- "Setting the table…" is no longer seen on the way from the lobby to the game or to the end, as both are fetched before.
- A form on paper lies on the table without dusk, and its height is reckoned by its parts. `npm run table` has the moment `a a deal on paper`.
- *Close* could not be reached at 960x560 in Everybody, and the podium slid when a row was opened.

## 6. Not done, or not known

- No real phone and no real screen reader was tried.
- **Cards, slips and the dialogs of wave 2 are still dusk on a paper table.** That is the plan, but until H to M are in, the game looks half dressed.
- Nothing moves yet; that is P's.
- The old frame's `lines` in the store is always 0, and waits for Q.

## 7. For H to N

Start from `claude/table`, and call the branch `claude/table-h` and so on. Check then holds it to its own files: `SHOW=H node design/table/owners.mjs frontend` lists them all. A new file gets a line there under your letter. Moments go into `frontend/tools/table/moments/<letter>.tsx`.

**A form on paper** only has to give back a `PaperCard`. `MoveCard` then leaves the dusk out and finds the height.

**Nobody touches:** the parts of 0 (`ui/table/{Table,Thing,Slip,PaperCard,Opened,Pages,Answers,…}`, `ui/common/*`, `ui/logic/*` but the slips, `tokens.css`), A's frame (`Hud`, `MoveCard`, `Seat`, `DiceBlock`, `Corner`), what is for the reel alone, and each other's files. To `tools/names.mjs` and `private.test.tsx` you add only lines of your own. No limit in `budget.mjs` is raised.

| | Its files | Its door | Must not touch, besides |
|---|---|---|---|
| **H** Slips | `turn/{RollStage,Decisions,Decision,TurnNews,useTurnNews,settled,*Note}`, every `*Decision`, `guide/*` but `BoardHint`, and the news and one-liners of other folders | `stages/roll.tsx`, `faces/*`, `logic/slips/*` | `DiceBlock`, `Seat`. The reel plays `RollStage` too, so it has to go on working there until O |
| **I** Deals, shares | `card/*` but K's and L's, `afford/*` but `LoanTerms` and `BorrowLink`, `haggling/*`, `quarters/{QuarterChoice,WhereItStands}`, `vat/TradeFacts`, `turn/ChooseStage` | `stages/choose.tsx`, `forms/{property,shares,sale}.tsx`, `emblems/{companies,homes}.tsx` | `investor/*` and `QuantityStepper`, which are D's. J, K and L use `card/{Offer,PriceLine}` and `afford/*`: their props stay, or you tell them first |
| **J** Stories, offers | `approach`, `affairs`, `craze` but L's, `fame/{Answers,OutcomeNote}`, `relying` but E's, `rows/{RowAnswers,RowNote,Pennant}`, `romance`, `court/{CaseStory,Evidence}` | `forms/{stranger,story,craze,casino,meeting,last,caller}.tsx`, `emblems/people.tsx` | `*Decision`, `HobbyNote`, `CarNote` and `*News` in the same folders, which are H's; `afford/*` and `card/*` |
| **K** Bills, letters | `card/{HardshipNote,CompanyFacts,MonthlyLine}`, `letter/*` but E's two, `honours/OfferLetter`, `tax/{Hidden{Asked,Facts},ReturnAnswers,SaleNote,TaxAnswers}`, `sleeping`, `opening/OpeningStage`, `works/ArrivalSummary` | `stages/{opening,letter,sleeping}.tsx`, `forms/{bill,letter,payday,report}.tsx`, `emblems/papers.tsx` | `opening/{useOpening,useLooksRound,Opening}`, which are A's; the tax and VAT notes, which are H's or B's |
| **L** Dream, stays, news for all | `card/{Dream*,StayFacts,WhoseDream,useDreamInView,useLeftOut}`, `closing/*` but M's two and `EncoreBar`, `craze/{LegacyNews,useLegacyNews,SavedNote}`, `race/LastBuys`, `landmarks/Thanks` | `stages/{dream,clock,legacy}.tsx`, `forms/{dream,stay,outing,giving,backing}.tsx`, `emblems/places.tsx` | `dream/*` and `sheets/dream`, which are C's; `card/{Offer,PriceLine}` |
| **M** Others, time, trouble | `turn/{WatchStage,Waiting,MovingStage,TurnBar,QuietNote,useCountdown,useWaited}`, `pause/*`, `closing/{CallTime,CallVote}`, `common/{Notices,Announcer}`, `players/{BedButton,TableChoices}` | `stages/{paused,moving,watch}.tsx` | `Opened`, which has the `TurnBar` inside it at every size. Others are shown as `publicPlayer(…)` only |
| **N** The board's side | `towns/*`, `common/BayButton`, `world/*` but `WorldNews`, `rows/{RowLine,RowDialog}`, `guide/BoardHint`, `scene/{labels,celebrations,honours}/*`, `scene/world/{WorldPanels,MapCredits*,Credits,SeeWhere,focus*}`, `tools/towns/table.mjs` | `sheets/{world,row}.tsx` | `insets/*`, `useCover`, `store*`, `framing*`. `towns:table` still has to fail when no town is drawn |

I and J wait until the owner has seen the drawings at 390x664, as the plan says.
