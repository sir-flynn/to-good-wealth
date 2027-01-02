# To Good Wealth: rules (v1)

Goal: escape **The Grind**, reach **The Good Life**, then buy your dream **having actually lived**: you need the
money *and* enough passport stamps from places worth going. All names, cards and copy are
our own; never use another game's names or copy its text.

All money is whole pounds (integers). Prices are game values, not real quotes. 2-6 players, bots allowed (1 human + 1 bot is fine).

## Setup
The host can start once every other person has said they are ready. Bots always are, and nobody waits for somebody who has lost their connection. The host may also start without whoever is not ready, which takes them out. A rematch asks again.
Players pick a dream from a catalogue of 31 (shared dreams allowed), a playing piece (repeats allowed) and a colour (unique) in the lobby. On start, each gets a random profession (no duplicates
until the deck runs out), its cash savings and its loans. A job that pays more than £4,000 a month
starts with £1.50 extra in savings for each £1 above that, and as much again for each £1 above £6,000, on the first day only: a vet has £450 more, a pilot £12,600. Turn order is random. Everyone starts at inner space 0.
Everybody plays for points, in a race to a flag: see The race.

- **Length**: the host chooses `short`, `normal` or `long`, which plants the flag, with `setLength`. Everybody sees what each would mean for as many as are sitting there (`race.choices`, in the lobby only): the points, the round in which
  the flag starts to walk, the rounds that the middle one of many games between bots takes, and the minutes that so many rounds come to. The minutes rest on two guesses, 35 seconds for a person's turn and 8 for a bot's, so the page says that they are one.
  Changing the length, or the running start with `setHeadStart`, asks everybody again whether they are ready.
- **The running start** (`headStart`, on unless the host turns it off): everybody begins with two different things from the small and big decks, businesses or properties, with the deposit already paid. They are drawn so that
  together they pay about £600 a month and a tenth of what that job spends, so a pilot has bigger things than a barista, though not by as much as a pilot earns more. They cannot be sold in the first 5 rounds (`tied`), which the opening page and a buyer's card say, and nobody counts on you for them.
- **Rounds** (`race.round`) count from 1. Somebody's second turn is part of the same round.

## The Grind (inner ring, 24 spaces, clockwise from 0)
Kinds: 0,8,16 payday. 2,10,18 splurge. 6,14,22 market. 7,15,23 bill. 5,13,21 company. 4 giving. 12 baby. 20 redundancy. All others opportunity.
- Roll 1 die (while `boostTurns > 0`, may choose 1 or 2; each such turn uses one up).
- **Payday**: each time you pass or land, receive monthly cashflow (income - expenses), which may be negative.
- **Opportunity**: choose `small` or `big`, draw a deal: property, business or shares.
  A small deal asks £1,200 to £6,000 up front, and the middle one of those worth having pays nearly 10% of that a month, which is £340. A big one asks £16,500 to £92,500 and pays nearly 6%, which is £2,080. So small is for when money is
  short, and big for when it would otherwise lie idle. The page shows your cash and what the bank would lend beside the two. Somebody who reads every card well and opens the big pack once those come to £20,000 wins more often than one who
  always opens the same. `go test -tags balance ./internal/game -run 'WhatThePacksAreWorth|HowOftenAPackIsOpened' -v -timeout 90m` measures it.
  Property/business: pay `down`, the rest is a mortgage held inside the asset; adds `cashflow` a month. Shares: buy any
  quantity at `price`; some pay a dividend per share. When a shares card is out, ANY holder of that symbol may sell at that price.
  About a third of the properties and businesses are bad deals: they lose money, barely pay, or cost more than their `worth`, which is what similar ones sell for and is
  shown on the card. Every one of them is worth at least 30% less than its price and less than its mortgage, so selling it at that leaves nothing, and most cost up to 7% of their deposit each month. Bots turn those down. `go test -tags balance ./internal/game -run 'WhatJudgingIsWorth|WhatEachDealComesTo|WhatOneDealIsWorth' -v -timeout 90m` measures what it is worth to read the card.
- **The sum for a deal is left to the player.** A property or a business to buy, and a stake in a hotel in The Good Life, comes with its `month`: what it brings in (`in`: rent, rooms or takings) and what goes out (`out`: the mortgage and one or two costs of running it, each by
  its own name). The parts always come to `cashflow`, and the page shows them in the same place, colours and order for every deal, without adding them up. It says what they come to once the deal is bought.
  - They are worked out from the figures that were there (`months.go`), and change no rule, amount or bot. The mortgage costs 6% a year, agreed with the seller, so it never follows the interest rate, nor a discount. A business takes in its turnover, as for VAT. A property lets for what its mortgage, its owner and its usual
    costs take, or for 12% of its worth a year if that is more. The rest is what it costs to run. A payday in The Good Life counts as a year.
  - VAT stands among what goes out for somebody who is registered. Anybody with VAT of their own to hide reads how much of it is not theirs. The card says that the figures are before tax, and what a loan for it would add. No rule leaves a property empty, so no card speaks of that.
  - Nobody is told that a deal would lose them money, only if it would leave them unable to pay for their next payday, or with a fresh start as it comes, with or without a loan. That names no sum.
- **Haggling**: every property and business has a seller, with a clue to their mood on the card: eager, ordinary or firm. The clue is right 75%
  of the time, and otherwise points to one of the other two. Before buying, a player may make one `haggle` offer from the card: 5%, 10% or 15% under,
  or, where similar ones sell for more than 15% less than the price, 10% under or their `worth`. The least a seller will take is 10-16% under
  the price for an eager one, 4-9% for an ordinary one and 0-3% (half of them nothing) for a firm one. On something overpriced an eager seller
  first gives up all of the excess, an ordinary one half and a firm one none. An offer they can take is accepted. Below that, each percent short adds 5% (at most
  90%) to the chance that they sell to somebody else, which ends the deal. Otherwise they meet the player 40-80% of the way from the asking price to their
  lowest, or hold firm if they have no room. The player may then buy at the new price or leave it. A discount comes off the deposit first, down to half of it,
  and only the rest comes off the mortgage. The monthly figure stays the same. Against the same play without it, haggling by the clue wins about 57% of games for a sharp player and 65% for a bot. Their lowest price is sent only once the deal is bought or lost (`floor`), or in their own log after a haggle that ends in no sale.
  `haggled` is set by a player's first offer in a game. Until then the page makes offering look as good as buying.
- **Market**: a buyer pays `mult`% of the asset's `worth` for a class of asset. Any holder may sell; they get offer - mortgage (never below 0).
- **Company**: with no business of your own, a small one is offered. Otherwise a card for one of yours that could move up, the one nearest the stock market first, drawn for its stage:
  start-up, growing or listed. Two are offers. *Grow*: pay 25% of its price, and it earns 60% more and is worth half as much again.
  *Ring the bell*: float it for twice its price (60,000 to 300,000) in cash and a "Rang the bell" stamp, keeping its income.
  A business with something wrong cannot be floated, and one that is staying small for VAT is not asked to grow. If none could move up, the card may be for any of them.
  The two offers and everything else take turns, so an offer is never more than two landings away. Only the very first card may be either.
  Over 9,000 normal games with the running start, bots leave The Grind after 26.3 turns on average with two players and 24.0 with four, and 0.2 and 2.4% are still in it at the end. A company is floated 0.26 and 0.20 times for each player.
  When this came in, with the milder second redundancy and the outing after a long wait (both below), it got them out 2.9 and 1.3% sooner. The rules then had no running start and no flag, so it took them longer. `go test -tags balance ./internal/game -run HowLongTheGrindLasts -v -timeout 60m` measures it.
  The rest just happen: windfalls, costs, lost income and, for a start-up, closing down, which ends its debts too.
- **Investor reports** (Stock market on the screens): three companies are always open to investors. Each time round the table one of them, in turn, publishes a
  report. Its headline moves the share price (up 8-30% or down 5-25%) and says little else. Its figures (sales, months of cash left, what
  the bosses do with their own shares) hint at whether it is sound, but each misleads about a third of the time. Nobody is told which it is.
  `invest` and `divest` buy and sell any quantity at today's price (in The Good Life, see What comes with you), on anybody's turn: see When the market is open, below.
  After 4-7 reports (fewer for two of the first three) the story ends and a new company takes its place. A sound one is bought for 2-3 times its price 55% of the time, for a
  fair price 30% and goes bust 15%; for a shaky one it is 15%, 25% and 60%. Holders are paid, or lose the lot, and `endings` shows
  each player what holding or selling early was worth, going by what they really paid (`paid`) and by what each share would have become (`extra`). A holder is told until they next roll for themselves, however many turns they miss first. The last three are kept.
  A stake goes with its owner to The Good Life, where the same companies go on.
- **When the market is open** (`trading.go`), for the three companies and not for shares from cards:

| The moment | Trading |
|---|---|
| Your turn, before you roll | Open |
| Your turn, from your roll to the end of it | Shut, so that nobody can sell up to dodge or pay for their own card |
| Somebody else's turn, or while you miss yours | Open, card or no card |
| The table is waiting for your answer to somebody's card | Shut until you give it |
| A pause | Shut. While one is only asked for, open |
| The last lap | Open until your own last turn is over. With two players, whoever reached the flag has had theirs |

  Buying never moves a price and shares never run out, so two people buying at once both get theirs. A price changes only with a report, as a round begins. Each move names the `price` of a share and how many the player already `held`, and is refused if either has changed,
  so a report can never sell anybody something they had not seen, and pressing twice buys once. Each player may trade six times in any one turn, and the log keeps their trades in one company to one line each turn. It never touches the clock of whoever has the turn. Borrowing still waits for your own turn. Nobody trades for somebody who is away, and bots trade only on their own turn.
  On the screens the stock market is always beside your own money, with a small light while there is a report you have not opened.
- **Insurance**: on passing the payday on space 8, a player gets a quote for one plan (income, business, home, gadgets or pet) of a kind they
  are not already covered for. It stands until they roll; `insure` takes it. Cover starts at the next payday and lasts six, which is exactly two laps, so
  where a player stands when they buy makes no difference. The premium is a monthly expense, so it can hold a player back from The Good Life;
  `settle` pays every premium still to come at once and ends that, and there are no refunds. Cover pays real bills, redundancies and company costs the
  moment they land: the loss less the excess, up to the limit. What each plan leaves out is on the quote.
  A quote's price is what it expects to pay this player times a random mark-up: 55-180% for the best plans, 220-340% for gadgets. It also reports
  the claims of 100 made-up customers, sampled from the real odds. A fresh start or leaving The Grind ends all cover, with nothing more to pay.
  Live cover on a home or a business is then paid up (`cover`): see What comes with you.
  When cover ends, `past` compares premiums with claims. A quote turned down is followed the same way, to show what going without was worth.
- **Too good to be true**: when a market buyer wants nothing that anybody at the table owns, 60% of the time a stranger gets in touch
  instead (about once in 19 turns in The Grind). They ask for 25-55% of a month's salary and name what you would get back. Half are scams.
  Five clues (how you heard, what is promised, the deadline, how to pay, who you may tell) each read as a warning sign in 55% of scams and
  25% of genuine offers, so one sign settles nothing. Say yes, say no, or first `check` for 6% of the stake (at least 50), which is right 88% of the time.
  Once the Ministry has written to a player, some strangers give way to a letter: 30% to the leaflet about receipts, if that has yet to come and the Ministry has been quiet for five turns, and 40% of the rest to a false letter. Each comes once in a game. See The false letter, below.
  Then the card shows what it was, the signs that were there and what the choice was worth, and a second `done` ends the turn.
  A scam takes the lot. A genuine offer pays what it named (130-170%, or 150-230% where it is called certain), but 12% fall short and return 40-70%.
  Clients are not told which it is until the player has decided. Saying yes to everything loses about a quarter of each stake on average,
  and reading the clues and checking the mixed ones gains about an eighth.
- **Pension**: on your own turn (roll or card phase) `pension` sets the share of salary to put away each payday, 0, 2, 5 or 10%, until
  it is changed. The employer adds three times what you do, up to 2% of salary. It is not an expense, so it does not count against
  leaving The Grind, but it comes off what is left over each month, which also lowers what the bank will lend.
  Each payday, whether or not you are saving, counts as a year: the pot grows 6-22% three years in four, falls 4-20% otherwise, and
  then takes the contributions. A month that cannot carry the contribution skips it, so a pension never causes a loan or a fresh
  start. Paying in what the employer matches from the first payday that can carry it is nearly always right: without the running start a bot wins 1 turn in 94 sooner than with nothing, and 2.3 sooner than with the most, and waiting for a better moment gains nothing. Redundancy gives the pot a year with nothing paid in. A fresh start leaves the pot alone and sets the share to 0. A pot
  holds at most £25,000. On leaving The Grind nothing is paid out. Instead each pound pays £5 on every payday in The Good Life, for the rest of
  the game (`paid`). The state then splits the pot into own money, employer's money and growth, and gives what each payday would have been
  had the player started at the first payday, or five paydays later.
- **Splurge**: a real place we love. Optional: go (pay, gain that place's stamp) or stay in (nothing).
  After 12 turns in The Grind without one on offer, the next landing that would ask nothing brings one: a payday that paid, or a market whose buyer wants nothing anybody has.
- **Residency**: 35% of splurges, for anyone not already living in a hotel, are an offer to stay in one that is not on the board. It is the cheapest room
  (£400 to £650 a night, set for each hotel) for 2 to 10 nights a month, about 40-70% of salary. Moving in pays the first month and gains the stamp.
  From the second payday the bill is a monthly expense, so it can hold a player back from The Good Life. Each payday, the month either leads to a
  paid job worth 130-220% of the bill, or to nothing. The card's words give the reason to go, and half the reasons are good ones: a named person, a date,
  work already waiting. With a good reason the chances are 85, 60, 30, 10, 5 and 5% from the first month to the sixth. With a poor one they are 20, 10
  and then 5%. So one or two months for a good reason usually pay, and staying on does not. Clients are not told which kind it was until the stay is over.
  `checkout`, before rolling, ends it with nothing more to pay. It also ends after six months, on leaving The Grind, and as soon as a cost leaves
  cash below one month's shortfall, before any fresh start. Redundancy does not charge for the hotel. `pastStay` then gives the sums and the lesson.
- **Hobbies**: 40% of the splurges that offer no hotel ask the player along to one of ten things instead, if they have none, are not living in the car and can pay to join. Each player is asked
  twice a game at most, and never to the same thing. Nobody who walks to work is offered the motorbike, nor the airline pilot flying lessons. `answer` 0 joins and borrows the kit, 1 joins and
  buys it all, and 2 (or no answer) is no. The card gives what joining and five paydays come to, what is left each month, and what it gives.
  - The monthly price is an expense, so it can hold a player back from The Good Life. Redundancy does not charge for it. If a payday would leave less than nothing in cash, that month is missed
    and the story waits, so nobody ever borrows for a hobby. The first, third and fifth paydays each tell a line of its story (`hobbyNews`, until the next roll, and the log). None takes a turn.
  - The fifth payday brings a stamp and what it gives. It then goes on, and goes on costing, until `giveUp`, before a roll. Kit makes no difference to anything, and sells for a third. Players
    learn that at the third payday if they bought it.
  - A finished one comes to The Good Life, costs nothing there, and takes the place of the oldest thing they kept among the three true lines at the end. It gives way to a dream, if there is also something between them and another player and a last choice to tell. An unfinished one ends, as any does with a fresh start.

  | Hobby | Joining | Each payday | Five paydays | Kit | What it gives |
  |---|---|---|---|---|---|
  | Choir | £15 | £15 | £90 | £85 | One turn missed after a redundancy, not two. Once |
  | Amateur dramatics | £30 | £15 | £105 | £140 | One more goodwill (see In the public eye) |
  | Outdoor swimming | £60 | £10 | £110 | £360 | One boost turn |
  | Allotment | £60 | £10 | £110 | £420 | £30 off expenses each payday, while they keep it |
  | Metal detecting | £180 | £10 | £230 | £900 | £120, and the first survey of a big deal free |
  | Salsa | £50 | £50 | £300 | £130 | If single, somebody at the next landing on a payday for certain, with two clues to each trait. Otherwise a boost turn |
  | Beekeeping | £600 | £25 | £725 | £480 | £45 each payday, while they keep it. It is no passive income |
  | Pottery | £170 | £170 | £1,020 | £650 | One present for a garden costs nothing |
  | Old motorbike | £900 | £120 | £1,500 | £700 | Sells for £1,300, or halves every garage bill while they keep it, but not the price of another car |
  | Flying lessons | £165 | £600 | £3,165 | £850 | Once in The Good Life, `fly` to any visit in place of a roll. Paydays on the way are not paid. It is a landing like any other, so a turn of fame, the press or a problem may be waiting there |

  Bots join if five paydays cost no more than a month's spare money and leave their reserve, never buy kit, and afterwards keep only the allotment and the bees. In 400 games of four bots each
  player had 0.8 offers, joined 0.6 and finished 0.4. Over 3,000 games of each size before and after hobbies and the hard month came in, leaving The Grind took 42.2 and then 42.0 turns with two players, and 35.8 and then 35.9 with four.
- **A hard month**: once a game at most, in place of a bill that no insurer covers. It comes to somebody in The Grind with a car, no child, no husband or wife, no hotel, and under half a month's expenses in cash and shares in the open companies,
  who also has under 10% of salary left each month, owes One Question Loans, or was made redundant in their last five turns. The table is sent a sealed card, as for anything private, and reads that they had a visitor, whatever they answer. The question,
  its answers and everything that follows are only in `Mine` (`sleeping`). Whatever it brings or costs by a payday is in that payday's one figure. Outside a payday, going home is "Odds and ends". There is no stamp and there are no points,
  and a charge on the credit score says only that the bank has had another look. What nothing can hide is how much cash somebody has: a player who does the sums can tell that a payday was not the usual one.
  - *Home* is the mortgage payment, or 45% of living costs for somebody without one.
  - `answer` 0 **asks for help**: free, and pays back half of *home* at each of the next two paydays. 1 **sleeps in the car**. 2, or no answer, changes nothing. Bots always ask for help.
  - In the car each payday brings *home* less £180, for three paydays at most. By the first, second and third there is a 30, 50 and 70% chance of something going wrong, never the same thing twice: a day's
    pay (5% of salary), a week's (20%), or £60 and 20 off the credit score. The score cannot rise meanwhile, a hobby waits (which only its owner is told, and is not counted as a month missed), and no hotel or hobby is offered. None of what it saves is in the
    player's figures, so it does not count towards leaving The Grind.
  - It ends with `goHome` before a roll (0 to go home, 1 to ask for help), the third payday, a wedding, a baby, a fresh start, leaving The Grind or the car dying. Going home costs £250, or whatever cash there is if that is
    less, and nothing after asking for help or if the car dies.
  - *If this is happening to you*, with real numbers to ring, is linked from the card and in the help. They were checked on 30 December 2026: England on Shelter's page, Scotland on mygov.scot and Northern Ireland on the Housing Executive's. **The page of Shelter Cymru could not be opened, only read in search results, so ring that one before release.**
- **Meeting somebody**: 60% of landings on a payday that leaves money over, for anyone single, introduce one of twelve people (in The Good Life, whenever a landing
  on a payday brings no offer of a suite). Each is, at even odds, careful with money or not, discreet or not, and outgoing or quiet. The card gives a clue to each, right
  82% of the time. `buy` starts seeing them, which is free, and every payday then adds a clue, up to six. On your own turn, before rolling, `part` ends
  it and `marry` costs half a month's salary, or £50,000 in The Good Life. Clients are not told what somebody is really like until the wedding. Marrying somebody careful takes 8% off your
  living costs in The Grind, and somebody who is not adds 8%. The rest matters once you have your dream. There is no divorce, and nothing is lost by staying single.
- **Bill**: compulsory cost, halved once somebody has given the Plain Bill away (see Fifteen minutes). Six of the thirty are about a car, two of them its windscreen wiper, and never come
  to somebody who walks to work (the barista). A bill that no insurer covers may give way to the garage or to a letter from the Ministry, below, so the odds behind a quote stay true.
- **Car trouble**: once a game, a garage offers a service for £180: `answer` 0 has it done, 1 puts it off, and nothing on the card says that it matters. Only for somebody who put it off, at least
  three turns later, the engine may start ticking (about one player in twelve, never twice). Mending it costs £1,200. Turning the radio up is free, and then the engine draws at once, and tells
  nobody, whether the car will die (70%) and on which of that player's next three to six turns. `car.ticking` says only that it ticks. When it dies, that card takes the place of
  wherever they landed, and another car costs £3,600, which is the largest bill in The Grind and is borrowed for like any other. If it never does, they are told that they got away with it. Either way `car.lesson` says what the
  service would have cost. On leaving The Grind with a ticking engine, the years at the gate pay for the car (`carried.car`, which also ends the story of one that has just stopped ticking). Turns of fame do not wear it on. Not answering puts it off.
- **The Ministry of Brown Envelopes**: tax comes off wages before anybody sees them (`tax`), and nobody takes it off the rest. The Ministry does that, by letter. It is dry, exact and never a villain. Every figure
  below that is a real one is in backend/internal/game/content/tax_facts.json, with its page on GOV.UK and the day it was checked.
  - The first letter comes at the start of a turn once a property or business of yours pays you, but never in the first round: with the running start, whoever went first would otherwise open with one. It costs nothing, and opens the file (`ministry`).
  - Each payday adds what your properties and businesses paid to `untaxed`. The first £1,000 between two returns is free, and the rest is taxed at 20%, or 40% for a GP or an airline pilot. That is `toCome`. It never counts
    against leaving The Grind. Dividends, and what a sale makes there, are not taxed. What a sale makes in The Good Life is: see Tax out here.
  - `setAside` (option 1 on, 0 off; on your own turn, roll or card phase) moves what the tax still needs from each payday into `pot`, never more than the payday left. A pot can only pay tax.
  - A return is due every sixth payday, and announced on the payday before if the next one is expected to leave some tax to pay, or at the start of a turn if something bought since then changes that. If the pot covers it, it goes by itself. Otherwise it is asked for once the card you landed on is done, so it never costs anybody
    an opportunity. *Send it and pay* uses the pot first. *Send it, and ask for time* is only for somebody who cannot pay it all: the pot goes, and the rest is a loan with the id `tax`, over six paydays at the Bank of Middling's rate plus 4% a year,
    fixed that day. *Deal with it later* costs £100 at once.
  - A late return gets dearer at each payday: £900 of daily fines and 5% of the tax; then £300, or 5% if that is more, and another 5%; then the same again, when the Ministry works the tax out for itself and collects everything, borrowing if it has to.
    Interest runs at the same rate as above. Until then `sendReturn`, before rolling, puts it right: 0 pays it all and 1 asks for time. `late.next` says what waiting would add.
  - Somebody who is away, or does not answer, has the return sent and paid for them, or paid over time (`missed.tax`). A late one is sent for somebody once the table has begun to play for them.
  - Letters by chance take the place of a bill, each kind once and at least five turns after anything else from the Ministry: a wrong tax code (£80 to £240, for or against you), a refund, tax from a year you had forgotten, a leaflet asking whether to
    keep your receipts for £40, and later a question about them, which costs £20 if you did and £340 if you did not.
  - **The false letter** comes in place of a stranger at the market or of a bill, from the "MINISTRY OF BROWN ENVELOPE", about £387.20 and a release fee of £90. It is always false. It has the same seal and the same paper, and every field that is sent is like those of the
    real leaflet about receipts: `from`, two answers of which the second is free, and a `check` for £10. Only its words tell them apart. A check is right 88% of the time about the false one, and always about the leaflet. Once it is answered, `approach.reveal` says what it was, with the signs in its words, and the page says that a seal can be copied.
    Not answering puts it in the bin. The real leaflet may come at the market too, and the false letter in place of a bill (12% of the bills a letter could take the place of), so the space a player stands on does not say which it is.
  - **On paper**: a card with `from: "ministry"` is drawn as a letter with the seal. So are the letters that want nothing (`news`), behind *Open it*, and the private one about something hidden. `stamp` is the red one, paid or late. `figures` are the sums that the words mention.
    Everybody but its reader learns only that one came, true or false: they are sent a card of the kind `sealed` with its `from` and nothing else, and one neutral line in the log as it comes, whatever it is. Nothing is told of what is done about it, no number in the log is missing, and what the legacy takes off it is not in `legacy.saved`. What it did to a name is said to all, in that same line.
    An adviser, a scheme and a friend at a barbecue never have the seal. What the friend says about VAT is `aside`, below the letter.
  - **Letters are kept** (`letterbox.go`): the last 40 for each player, one record for each letter, with the round it came in. An answer or finding out a false one changes its record. Nobody else is ever sent them. `Mine.letters` is a number that goes up when they change, and the message `letters` asks for them all,
    at any time, even during a pause. They are in the envelope at the top of the table, as *Your letters*. A fresh start keeps them, and a rematch begins with none.
  - A fresh start wipes the file, pot and all, and its summary says what went and what was written off (`freshStart.pot`, `freshStart.tax`). On leaving The Grind the tax to come and anything late are settled from the pot, then from the first payday (`carried.tax`), and what is left of the pot is cash.
  - Over 400 games of four bots, the way out of The Grind takes 34.6 turns with tax and cars and 33.9 without. Sending every return wins 51.5% of 3,000 games against hiding them all; setting tax aside wins 49% against never doing so, because
    time to pay costs less than a good deal earns.
- **VAT**, for a business that grows: it goes by turnover, which is what a business takes in and not what it keeps. It is all in The Grind, and simplified. The figures from the real rules are in tax_facts.json too, and the rest is in content/vat.json.
  - **Turnover** (`vat.turnover`) is a year of what each business pays before VAT, divided by the share of its takings that its class keeps: a food truck keeps 15%, a cafe or a vending round 20%, a laundrette or a car wash 25%, storage 40%, and an online shop or
    something famous 50%. One that hardly pays still takes in 30% of its worth. All of one owner's businesses count together against the line of £90,000. One on the stock market is a company of its own and does not count, and nor does any property.
  - **Customers** (`customers`) decide what VAT takes of what a business pays once its owner is registered: 17% where they are the public, 2% where they are other businesses, which claim it back, and nothing where what they buy is zero-rated. A card for a business to buy or to grow
    says all this (`trade`). Whoever is registered pays VAT on what they buy later too.
  - **The questions** come once the card you landed on is done, each once and as cards of kind `tax` with `vat` set. None comes within five turns of anything else from the Ministry, nor in the two paydays before a return. The answer is an `answer`, and `notes` says what each means today.

| When | Answers |
|---|---|
| `early`, from £60,000, for somebody who sells to the public | *Put prices up a little*: those businesses pay 4% less from today, and VAT will take 8% and not 17%. *Win business customers*: half a month of what they pay, and 10% of it at each of two paydays, and VAT will take 5%. *Carry on* |
| `near`, from £80,000 | *Register early*: VAT begins today, at 7 points less than otherwise, and 1% of what the businesses cost comes back, for the VAT on what was bought before. *Stay small on purpose*: no business is offered growth for six paydays. *Carry on* |
| `due`, past £90,000, where a friend has another idea | *Register today*: VAT begins, and the same 1% comes back. *Leave it in the drawer*. *Split it in two, on paper*, for £400 |

  - **In the drawer** (`vat.late`): a month of VAT at the full 17% is owed at once and another at each payday, since nobody can go back and ask customers for it, with a penalty of 20%. `registerVat`, before rolling, puts it right: 0 pays it all and 1 asks for time, which joins any other
    tax being paid off. At the third payday the Ministry asks for itself, and the penalty is 70%. `late.next` is what the next payday would add, and at the last one that is with the penalty of 70%.
  - **Splitting** is tax evasion, which is said once it is over and not before. Three times in four it is found, two to five paydays later, and costs the VAT for each and as much again. That is drawn when it is chosen, and no client is told. The rest is never found.
  - Either way the money for the VAT still arrives with each payday. It is not theirs, so it does not count as passive income, gets nobody out of The Grind sooner and has no income tax on it. It is real money all the same (`vat.inTill`),
    so it comes in before a short payday is paid for, and nobody takes a fresh start while it covers the gap. A card for a business says how much of what it would pay is VAT (`trade.takes`). What the others are sent has it in it, so that it agrees with what each thing pays and with the payday in the log.
    With it somebody may seem to cover all they spend and still not leave The Grind, so of nobody are the others told more than that they cover 90% or more.
  - **At the crossing** anybody in the drawer or split is registered before their things are carried over. From the drawer, what they owe is paid there and then at the scale of The Good Life, a hundred times over (part of `carried.tax`). From a split, the VAT since it began goes with them at the same scale, as something hidden and covered up: they can own up to it, be found out, or have it come out at the end, by the rules for evasion in The Good Life. That is so whether or not it would have been found in The Grind. `carried.vat` tells of what was late, and only `Mine` (`arrival`) of what is hidden.
    Nothing changes for anybody else, and there are no more questions: every business out there has long been registered.
  - Somebody who is away, or does not answer, is registered when it is due (`missed.vat`) and otherwise carries on as they are. A fresh start wipes all of it.
  - In The Good Life it appears three times: in the words of a big deal, as the unpaid bill behind the snag in another, and once a game among your affairs, as a business that has spent its VAT. That last is answered like a repair (`repair`, with `vat` as `squeeze`).
  - Measured with bots: in 500 games of four, about one player in four (27%) meets a question about VAT in The Grind, and leaving The Grind takes 35.8 turns with VAT and 35.6 without. In 3,000 games of two, from both seats, those in which it was due were won 46% of the time by registering, 45% from the
    drawer and 41% by splitting. Preparing is worth about what it costs: it came out a point better in one run and nearly two worse in another, which is no more than luck.
- **Giving**: optionally give about 10% of salary for 1 more boost turn, a "Gave back" stamp and goodwill (see In the public eye). The card's `cost` is after tax relief and
  `gift` is what the cause gets: £125 for every £100. Passing costs nothing. The card tells anybody who owes the bank or One Question Loans that clearing it first is a good answer too.
- **Baby**: +1 child (max 3) adding `perChild` expense a month.
- **Redundancy**: pay one month of total expenses, less any hotel bill, hobby or tax in instalments, and miss 2 turns.
  Within two laps (six paydays) of the last time, it is half of that and 1 turn, and the card says so. Quotes for insurance allow for it.
- **Loans**: on your own turn (roll or card phase) `borrow` in 1,000s. The bank lends first, at 10% a month (at the opening interest rate and credit score), only while monthly cashflow would stay >= 0 with rates at their highest and a credit score one band lower.
  Where the bank stops, One Question Loans begins (see below). Repay either in 1,000s; other loans in full only (which removes their monthly payment).
  A compulsory cost you cannot cover is borrowed from the bank automatically (rounded up to 1,000s).
- **One Question Loans**: borrowing is never closed to a player on the grounds that they cannot afford it. Whatever part of a loan the bank will not lend comes from
  this second lender, which asks only what they earn. It can leave a player losing money every month, to be met from savings for as long as those last.
  - It costs £200 a month for each £1,000, for everybody. The price never follows the interest rate or the credit score, and `fix` does not cover it. Borrowing a whole
    deposit there costs more each month than any deal pays, while topping up the last £1,000 to £3,000 of one often pays.
  - It lends at most three months' salary in all, rounded down to £1,000. That is the only limit.
  - `borrow` names in `owed` what the player would then owe it, whenever part of the loan comes from there, or the move is refused. So nobody borrows there unawares, or twice
    by pressing twice.
  - It has to be cleared before any other loan can be repaid. Otherwise it would pay to clear every debt with it and then take a fresh start on purpose.
  - The payment is a monthly expense like any other: it raises a redundancy bill, holds a player back from The Good Life, and lowers what the bank lends.
  - To the credit score, asking is asking for a loan and its payment counts towards the 60%. A payday met while owing it is one of owing others. Clearing it is worth 0.
  - A fresh start writes it off. Leaving The Grind does not: it is paid out of the first payday in The Good Life, which always covers it, like every other loan.
  - What it costs each month never reduces what is owed, and that is said before pressing. Savings that cover at least the next payday last exactly as many paydays as the
    bank book says, if nothing else happens. If they do not cover it, the bank's compulsory loan comes first, and a fresh start only if that is not enough.
  - `dear` on each player holds the most it lends them (`limit`), what is left of that (`room`), its price, the loan now owed (`now`) and the last four (`past`). Each loan has
    what was lent, what it cost over how many paydays, and what came of it: the properties, businesses and shares bought from the card it was taken out for, and what they
    have paid since. That is followed after the loan has gone, and counts what a sale made or lost, and whatever had been put in when a fresh start takes it (`lost`).
    `bank` and `bankCost` are what the bank lent for the same thing and has charged for it, so that nothing looks cheaper than it was.
  - Over 8,000 games of two, somebody who says yes to everything and borrows for it from anybody wins 34% against careful play. Of their loans that lost money every month, 72% ended
    in a fresh start. Bots that top up a good deal there win about as often as bots that never do (51% over 8,000 games). Going under on purpose to have it written off loses, even
    for somebody who first has the bank clear the debts that a fresh start would leave: they win 42%.
- **Interest rates**: the Bank of Middling's rate opens at 4% and stays between 2% and 6%. The home mortgage costs that plus 2% a year
  and the bank loan that plus 6% a month, so at 4% both are as printed. Other loans never change. Every 4 rounds of the table, from round 5,
  the bank raises its rate by a point, holds it or cuts it by a point. A change takes no cash: it shows in the next payday.
  Every 12 rounds, from round 3, *fixed deals* open for 2 rounds, until the next decision. `fix` costs half a point more than the rate
  that day and holds until the next deals open, for everything owed to the bank or borrowed from it meanwhile. There is no early way out, but no charge for repaying.
  With each opening comes a forecast. Hidden from everyone, the economy is heating (a decision is a rise 70%, hold 20%, cut 10%) or cooling (the
  reverse) until the deals after; it is likelier to turn back the further the rate is from 4%. Prices, jobs and the governor's tone each hint
  at which, and each misleads about a quarter of the time. When deals end, `lastDeal` tells every borrower what fixing saved or cost, or would have,
  over the paydays since they fixed or, if they did not, since the offer closed.
- **Remortgaging**: on your own turn (roll or card phase) `remortgage` swaps a mortgage for a bigger one, and the difference, less a fee of 4% of the whole
  new mortgage, arrives as cash. You then pay more every month: on your home as an expense, on a property as less passive income, and selling that property pays less.
  - The bank lends up to a share of the value that depends on your credit score: Poor 70%, Shaky 75%, Fair 80%, Good 85%, Excellent 90%. Homes start at 80%,
    so nobody can do it before earning a Good score.
  - A home is valued at `home`, which never changes. A property is valued at what a market buyer is offering for it, so it can only be remortgaged with that card in
    front of you on your own turn. Selling to the same buyer always brings in more cash than borrowing does. Businesses are not eligible, and nor is anything with no mortgage.
  - The extra on a home costs what the rest of that mortgage does: it follows the rate, and `fix` covers it. On a property it costs your rate that day plus 4% a year and is
    set for good, like the rest of a property's mortgage.
  - The monthly cost has to pass the same check as a bank loan, and to the credit score it is asking for a loan. A fresh start leaves a home mortgage as it is.
  - `remortgages` on each player lists the home and each property with a mortgage, and for each up to two `quotes`, for the most on offer and about half of it, in 1,000s, that leave at
    least 1,000 after the fee. Each gives the fee, cash, extra monthly cost and new mortgage. With none, `why` gives the reason,
    and the lowest credit score that would help if there is one. The move names the `owed` of a quote, so the same move sent twice takes only one.
  - A mortgage can still only be repaid in full, and a property's only by selling it.
- **Fresh start** (instead of elimination): if after a compulsory cost monthly cashflow is negative and cash is 0 or less than one
  month's shortfall, sell all assets, clear the bank loan and One Question Loans, cash = the profession's ordinary savings, miss 2 turns.
  - **The second time, and any after that**, somebody starts again from the bottom: they get another job (`freshStart.job`), with its ordinary savings and loans, and go back to the first space as that turn ends. They miss no turns, since nobody is
    further behind. Their children, stamps and pension pot stay with them. However often it happens, there is one comeback to make from going broke, not one each time.
  - Nobody can go broke in The Good Life, so nobody has a dream, points for a name or points for leaving The Grind to lose when it happens. Were that ever to change, they would keep all three and lose what their things brought.
- **Credit score**: everyone starts at 500, between 240 and 999. It sets the price of the whole bank loan, old and new:
  Poor (below 300) 140 a month for each 1,000, Shaky (300) 120, Fair (420) 100, Good (600) 80, Excellent (760) 60.
  The bank looks once a turn, at the start of your turn, at what you did on your last one. Turns missed do not count. Nothing you do changes the price
  within a turn, and each habit counts once however often it was repeated.
  - Up: a payday passed without being forced to borrow, +20 if you owed the bank at the time, or +8 if you only owed others. Below 420 it is always +25,
    even with no debts, so there is always a way back. Clearing a loan, +20; for the bank's own, only if it was paid on two paydays or more and is
    not taken out again the same turn. Clearing it sooner is worth 0, though it saves money.
  - Down: asking for a loan or remortgaging, -10, or -50 within four of your turns of the last time; if what you have borrowed then takes 60% or more of what you could spare each month,
    another -50. Being forced to borrow, -40. A fresh start, -150.
  - A score cannot pass 599 until you have met a payday while owing the bank: never having borrowed tells it little.
  - `credit` on each player holds the score, the last six changes with their reasons, and `saved`: what the score has saved or cost
    on every payday so far, against a Fair one.
- **Escape**: at the start of your turn, if passive income > total expenses you move automatically to The Good Life.

## The Good Life (outer ring, 32 spaces)
On arrival: position 0, and the first payday is paid at once, less any loans. After that the ring pays on its own paydays.

### What comes with you
Everything owned in The Grind comes too, and nothing is sold or paid out. **A payday out here is worth a hundred of the old ones, and a thing is worth
five paydays of what it brings in.** `outerIncome` is never added to: it is always what each thing owned pays, and the pension.

| From The Grind | In The Good Life |
|---|---|
| Property and businesses | The same, at the same stage. Each pays 100 times its monthly figure every payday, or loses it, and is worth 5 times that, or its old worth if that is more. Mortgages are paid off |
| Shares, from cards and in the open companies | Every share becomes 20, at today's price, and dividends pay 100 times what they did. Shares that pay nothing may together be worth no more than one payday, counting those from cards at their best price: beyond that each becomes fewer, but never less than the one it was |
| Pension | Pays £5 for each pound in the pot, every payday |
| Bank loan, One Question Loans and other loans | Paid off, pound for pound, out of the first payday. `carried` says how much, until the player's next turn |
| Home and its mortgage | Theirs outright. It pays nothing |
| Live home or business cover | One paid-up cover (`cover`), for a use still to come |
| Salary, tax, living costs and what children cost | End |

For example, a flat that pays £260 a month, a cafe that pays £2,350, 100 shares paying £100 and a pension pot of £12,000 come to a payday of
£26,000 + £235,000 + £10,000 + £60,000 = £331,000. The flat is worth £130,000 and the cafe £1,175,000.

- **Hotel stakes** are things owned like any other, worth five paydays of what they pay.
- **`scale`** is the best payday a player has ever had out here, and at least £100,000. Letters, problems and giving go by it, so that nobody can sell everything and
  then put every problem right for nothing.
- **Quick sale**: on your own turn, before rolling, `quickSale` sells anything for 70% of what it is worth, less any mortgage. What a business has gained by growing counts from its owner's next payday. `quick` on each holding is what that comes to after tax (`quickTax`). Shares fetch
  today's price in full, and any number can be sold at once. For shares from cards, today's price is that on the latest card for the company (`tickers`).
- **Buying shares**: `invest` and `divest` work as before, up to one payday's worth in each company. Shares from cards can only be sold.
- Cards drawn in The Grind never ask for anything out here, so nobody out here is kept waiting by them.
- **A payday that takes money** ends any hotel stay first if cash cannot cover it, and then takes what there is. Nobody goes into debt.
- Bots sell what brings in nothing. They sell more only when that buys their dream with about an even chance of reaching it on that roll, and never below half of their best payday.

### Doing things up
On your own turn, before rolling, `improve` works on one thing you own. `ways` on each holding is what the server offers for it, properly first and then for less. Each says what it costs,
what it `adds` to every payday, the `risk` of overrunning and who it `harms`. Costs go by what the thing pays each payday or, where it loses money, by a fifth of its worth.

| | Properly | For less |
|---|---|---|
| Property or hotel | 1.2 of its paydays | 0.7 |
| Business | 1.5, with people of its own | 0.8, with a rival's |
| Adds to what it pays | 30%, or 50% for a business | the same |
| Overruns | 20% of the time; a business never | 50%; a business never |
| Your name | +1 when a property or hotel is finished, four times a game at most | nothing |

- **Property and hotels**: one job at a time. It is finished on the second payday after it began, and its worth goes up by five times what was added. On the first of them it may overrun, which costs half as much again.
  Somebody who cannot pay that has the work stopped half finished (`stopped`), until `improve` pays what is still needed (`cost`). It is then finished on the next payday, for certain, and meanwhile something else may be started.
- **A business** grows at once. A start-up that grows is a growing company from then on, and no longer closes. It has no wait for being put right either.
- **A snag** (`snag`) has to be mended before a thing can be made any better. It costs 0.8 of what the thing should pay each payday, never overruns, keeps the same level, and gives back everything that was lost.
- **Two levels** (`level`) for each thing. The second costs a quarter more, and overruns 10 points more often.
- **For less** always lands on somebody, who is named before the choice: the owner of the nearest hotel round the ring, or else the next player round the table with a property. For a business it is the next with a business.
  Nobody can aim it, and the same rival cannot be harmed again for 3 rounds. With nobody to harm, or only somebody with no cash to lose, there is no cheap way. Players in The Grind are never touched.
- **What makes an overrun less likely**: a careful husband or wife takes 10 points off, and a builder sent as a present makes it impossible, once. Paid-up cover halves the first one.
- **Something needs repair**: a `repair` card about a property or hotel. Its words say whether the trouble is small or deep, and `answer` says what to do:

| Answer | Cost, in its paydays | If it was small | If it was deep |
|---|---|---|---|
| 0: mend the cause | 0.8 | mended, but the money was wasted | mended, and +1 to your name |
| 1: mend what shows | 0.4 | mended | run down |
| 2: leave it, or no answer | nothing | run down | run down |

- **Run down** (`runDown`) means that it pays 25% less, and is worth less, until it is mended or done up. Something already at the second level can be put right for 0.8 of its paydays. How deep the trouble goes is hidden until the answer.
- **Company cards** out here work as in The Grind, except that floating raises what the business is worth, less what is owed on it, between £150,000 and £1m, never comes to one with a snag, and a cost never takes more than the cash there is.
- Bots do up whatever will earn back the most before they need the money. Builders and perfectionists do it properly, provocateurs cut corners two times in three, and the rest do whichever they can pay for. They read a repair rightly two times in three.

### Presents
On your own turn, before rolling, `gift` sends something to another player who is at the table, and in The Good Life unless it is a seat. `giving` lists what may be sent today and to whom. It is never money, property or shares.

| Present | Costs the giver | What it does |
|---|---|---|
| A weekend away (`option` 0, `ref` the place) | a quarter of their best payday | A stamp from a place they have been and the other has not, nor has waiting to be opened from somebody else |
| Your best builder (1) | a quarter of their best payday | The other's next building work cannot overrun |
| Something for the garden (2, `ref` the ornament) | £5,000 | Nothing at all, where everybody can see it |
| A seat in the box at the stadium (3), from whoever has that dream | nothing | An afternoon out. The first two add 1 each to the giver's name as they are sent, whatever becomes of them. It may go to somebody in The Grind |

- `receive` keeps it (0) or sends it back (1), before rolling. A roll sends back anything unopened. The giver has paid either way.
- **Keeping it is peace**: it closes any grounds for a lawsuit against whoever sent it, and they cannot be sued by that player for 3 rounds.
- Whoever sent it is thought a little better of (+1), the first time for each person who keeps something from them.
- **Limits**: one present every 3 rounds each. Nobody keeps more than 2 weekends a game, or 3 ornaments. Nothing that would be opened once the last lap has been called changes anybody's points, so no weekends are sent then, and a seat in the box adds nothing to anybody's name. A weekend that waited too long, because its owner was missing turns, can still be kept for the peace, but brings no stamp.
- An ornament stands with the most valuable thing its owner has, and moves to the next when that goes.
- A bot sends something to one in three of those it has harmed. It keeps whatever comes from somebody it has nothing against, and otherwise only a stamp it needs.

### What a dream does
A dream goes on after it is bought. `day` and `brings` on each dream say how, before anybody chooses it. From that day `dreamLife` on its owner holds what it has done (`did`), what is to come (`soon`) and what
it pays (`pays`). A share below is of the owner's best payday, rounded down to £500, and a payday is counted from the day they buy it. The content is in `dream_life.json`, and `dream_life.go` names no dream.

| Dream | What it does for its owner |
|---|---|
| 001 Vegas Modest | 5% every payday. |
| 882 Starbonne | On the 3rd and 6th payday, a buyer who pays 20% over the odds. If you own nothing they could buy, 20% of a payday instead. |
| Aqualot | Costs 4% every payday. Brings 45% on the 2nd and the 6th. |
| Invisible House | Two press questions answered with “Nobody is in”, for nothing. On the 2nd payday, +2 to your name. |
| The equestrian estate | Costs 1% every payday, with a 20% chance of +1 to your name. |
| Finca Cortesin | 7% every payday, except while the wide world has its trouble. On the 2nd a guest asks for you: help for 10%, or your share is halved from then on. |
| Grandvenor House | You are trusted, whatever your name. One overrun or court award is halved. On the 6th payday, +1 to your name. |
| Queensdown House | 4% every payday. On the 3rd your horse runs: an even chance of 30% and +2 to your name, or nothing. |
| The young founders school | On the 2nd payday, a big deal of up to £1,500,000 with no snag, 15% under the usual price. |
| The race crew | Work on a property or a hotel costs 10% less and never overruns. On the 3rd payday, an even chance of +1 to your name. |
| A fortnight at the festival | On the 3rd payday, an even chance of +3 to your name. If not, 20% of a payday. |
| The cabin on the lake | Your first problem costs 60% less. |
| The park with your name on it | +1 to your name on the 3rd payday, and another on the 6th. |
| Mayor of somewhere | Every big deal comes surveyed. On the 2nd payday a letter about bins: 5% and +1 to your name, or -1. On the 3rd, +1 to your name. |
| Raise the roof | Two repairs or snags mended for nothing. On the 3rd payday the roofers may come unasked, to mend the worst thing you own or do up the best. If there is nothing, they sing, for +1 to your name. |
| A winter in the Alps | After the 2nd and 5th payday, you choose how many dice to roll. |
| Dinner at the top table | Two questions with a wrong answer crossed out. On the 2nd payday, +2 to your name. |
| The research centre | +2 to your name on the 6th payday. If the game ends first, +1 instead. |
| Seven wonders, one trip | +1 to your name with each of the next three new places you see. After the 2nd and 5th payday, somewhere new to go. |
| Ocean watch | 3.5% every payday, and you are always ready for trouble in the wide world. |
| A year with your own jet | Costs 4% every payday. After the 2nd and 6th, you choose how many dice to roll. |
| The great golf tour | Sellers haggle with you whatever your name, and the least they will take is 8% lower. On the 3rd payday, a big deal of up to £4,000,000 with no snag. |
| The children's library | A loss of 4 or more is halved, once from the start and once from the 4th payday. On the 2nd, +2 to your name. |
| Two months on the island | The first loss to your name never happens, and old mistakes make nothing worse. On the 2nd payday a postcard costs you 1 from your name. |
| Business without borders | 25% on the 3rd payday, and again on the 6th. |
| A summer on the Med | A new stamp and +1 to your name on the 3rd payday, and again on the 6th. |
| The city farm | 3% every payday. On the 3rd, +2 to your name. |
| The photo safari | 20% for each of the next three new places you see. After the 2nd and 5th payday, somewhere new to go. |
| The forest you saved | The press, family news and problems never take your name more than 5 below where it stood that day. On the 3rd payday, +1. |
| The box at the stadium | Seats to give as presents, for nothing. The first two add 1 each to your name. |
| Lost cities of Asia | Each of the next three new places you see lets you have a wrong answer crossed out. After the 2nd and 5th payday, somewhere new to go. |

- **What it pays is not something they own.** It is part of `finances` at once, and never of `outerIncome`, `scale` or the points for what you run.
- **Everybody gets a postcard** on their second payday, which is worth nothing.
- **Something with a card of its own** (a buyer, a deal, a trip, a `favour`) takes the place of an ordinary landing or of the press, and never of a problem. If a problem is next, it waits.
- **A `favour`** is something the dream asks, answered with `answer`: do it (0) or leave it (1). Silence leaves it. Only two dreams ask anything, once each.
- **Shelter for a name** covers the press, family news and problems. It never covers tax, the court or a lie that comes out, or cheating would be free. It comes before goodwill.
- **A wrong answer crossed out** (`publicity.struck`) is the worst there is. It cannot be given, and is never the best answer or the only free one. `publicity.absent` is the extra answer that nobody is in, for the press only. `help` on
  a card says what a dream has done about it.
- **Cheaper problems do not add up**: of the cabin's 60% and the 15% for a trusted name, the better one counts. Neither does cover: what was paid for is used before the good address is.
- What is left to chance is drawn on the day, so there is nothing to find out early.
- **New places** are stamps from somewhere on the map: a visit, a hotel, a trip or a weekend. A good cause, the bell, a hobby or a turn of fame is no place, and nor is moving to the Isle of Considerable Discretion.
- **As the game ends**, however it does: if the letter about the research centre has not come by then, its first good result does, for +1 to your name. It is never both.
- **In the race** every 2 of reputation bring a point, so what a dream adds to a name counts at once. A stamp brings no points, and is only something for a dream that makes something of new places. In the last lap the roofers never take up a level something that has already gone up one.

### Round the ring
Kinds: 0,8,16,24 payday. 4,9,12,20,25,28 dream. 6,22 letter (`setback` in code). 14,30 giving. 2,10,18,26 and 5,13,21,29 visit.
7,17,27 big deal (`deal` in code). The other seven are ventures.
Venture and visit spaces are filled in the lobby with random real places from the map (ventures = hotels, visits = everything else).
A place that is also a dream on the board (same id) is never a venture, visit or splurge in that game.

**Dreams on the board**: there are six dream spaces, one for each possible player, and `dreamId` says which dream stands on each.
- Every dream a player has chosen is always on the board. Spaces nobody has chosen hold random dreams from the catalogue.
- In the lobby a newly chosen dream takes the space of the one the player gave up, or another nobody has chosen. No other dream moves.
- New players and bots start with a random dream from those on the board that nobody else has.
- The six are fixed when the game starts. A rematch keeps chosen dreams where they are and draws the rest again.
- `dreams` in the state is the whole catalogue in the lobby and only the six on the board once play starts.

- Roll 2 dice (boost: choose 1, 2 or 3).
- **Payday**: pass or land, receive `outerIncome`, less any hotel bill.
- **Residency**: 30% of landings on a payday, for anyone still short of the stamps their dream needs and not already living in a hotel, bring the offer of a suite. It works as in The Grind, but it is
  every night of the month at £1,200 to £2,000 (£36,000 to £60,000 a payday), and a month that leads to something brings a stamp from a place not on the
  board, not money. It is good value for somebody short of stamps and poor value for somebody short of cash.
- **Venture**: unowned: buy a stake for `price`, which pays `income` every payday, and gain the stamp. Owned by another player: compulsory stay, pay
  10% of price to the owner (capped at your cash) and gain the stamp. Your own: free stay, gain the stamp.
- **Visit**: pay `cost`, gain the stamp. Optional.
- **Giving**: give half of your best payday (`scale`), whatever you have saved, for 1 more boost turn, goodwill and a "Founded a good cause" stamp the first time. The cause gets £500 for every £300.
  It costs far more than a stamp from a visit, so it is usually worth waiting until your dream is in sight.
- **Letter**: something you did on the way up has written to you. See Counting on you. When nobody has anything left to say, it is your affairs.
- **Big deal**: see below.
- **Dream**: somebody else's may bring a letter too, and otherwise your affairs. If a move reaches or passes YOUR dream space and you can afford it with enough stamps, you stop there and may buy it. The page says whose dream a space is, or that nobody chose it.
- **Reserving**: land on your own dream too early, short of the money or of stamps, and `buy` puts down a tenth of today's price, once (`reserve` on the card, `reserved` on the player). Land there again while still short and it brings a letter or one of your affairs, like any other dream space, or the dream's own card if there is neither. It counts towards the price. From then on
  you can buy the dream at the start of any turn, wherever you are, once the rest and the stamps are there: send `buyDream` before you roll. You then roll as usual. Nothing else gives the money back.
No loans out here. A cost that cannot be refused stops at the cash a player has.

**Your affairs** fill every landing that would otherwise ask nothing: a payday with nobody to meet and no suite on offer, somebody else's dream and a letter space, when no letter comes.
One in ten is an evening at the casino. After that, half of them bring something about tax if six of the player's turns have gone by since the last, and there is something left to bring. Of the rest 40% are a big deal, 40% news of something you own (a company card, or something that needs mending) and 20% a buyer for one of those,
who pays `100 + (mult - 100) / 2`% of its worth, less any mortgage, and never calls to offer less than is owed. Where there is nothing to bring, it is a big deal instead. Somebody who owns nothing but shares always gets a big deal.

**Big deals** are properties and businesses at £900,000 to £4m, with 20-25% to pay and the rest a mortgage held inside them. After the mortgage they pay 20-25% of the deposit every payday. They are haggled over as in The Grind.
- Every figure is the seller's word (`sayso`). One in three has a **snag**, and what the card says gives it away. Each can be said in two ways when it is sound and two when it is not, and often opens with the same words, so nobody can know it by its first line. It is what they mean that tells, and no single word: the seller speaks up as often in either.
- A business bought this way has been trading for years, so it joins what you own as growing, not as a start-up: it cannot close, and may be floated.
- `check` has it **surveyed**, for 2% of the asking price. A survey is right 88% of the time.
- A snag shows as soon as the deal is bought (`snag`): it pays 35% of what was said and is worth 65%, until it is mended. Somebody who leaves a deal is told in the log what it was, and nobody else is. The others read that there is a snag, and not what it is.
- Clients are not told that there is a snag until then.
- Haggling over one, having it surveyed or leaving it says nothing about a player's style, as everybody looks twice at a big deal.
- Bots read the words rightly two times in three, and pay for a survey where the words worry them. They buy what would pay for itself by their dream, or by the end of the game, unless it would put off a dream they could have by their next payday.

**Tax out here** (`taxes`). Paydays come after tax, and say so. The sums of what comes with you have not changed for it. The rest is one thread of your affairs, never a card on top of them.
- **Selling** is taxed at 24% of the gain (`gains.go`, the one place that works it out): a buyer, a quick sale, shares, a company's story ending, and a float. The gain is counted from `base`: what the thing cost or, if it came from
  The Grind, what it was worth that day, with what was spent on improving it but not on repairs. The first £3,000 in a year, which is four paydays, is free. A loss is kept, and comes off later gains. The tax is never more than the sale brings,
  so nobody ends up owing it. `card.sale` and `quickTax` show it before the choice, and so does the stock market, which pays what a quick sale does. `base` is always sent, so that the browser can work out the tax on some of a player's shares.
- **Selling in pieces** saves nothing, since there is one allowance a year. **Floating first** saves nothing either: the part of what it cost that goes with the shares sold is what they raise as a share of that and what is kept. A business
  that closes, and a company that goes bust, count as losses.
- **Ordinary planning**: somebody offers something dull that Parliament meant people to do. It costs 10% of the player's best payday, and brings 30% of it at each of the next four paydays (`saves`, part of `finances` but never of `outerIncome`).
  Each of the four comes once, and one of them needs a partner. The adviser with a plain office also claims the lower rate, 18% on up to £1m of gains, for a business that came with you or has been yours for eight paydays.
- **A clever arrangement** brings half a payday at once, for a fifth of that. Whether it fails is drawn there and then, six times in ten, and nobody is told. Three to six paydays later the Ministry has read it: it stands, or the player pays the
  tax, the interest and 30% more, and loses 4 points of their name. One that would have failed after the game comes out in the finale. The words give it away, and nothing else does. At most two in a game.
- **Hiding it** is evasion, and what it says afterwards calls it a crime in one plain sentence. Not declaring brings 45% of a best payday at once. That anybody said yes is as plain to the table as any other answer. What it all comes to, what it would cost and
  whether the Ministry has asked are only in `Mine` (`hidden`). At each payday it asks 15% of the time, or 25% once the player has their dream, by a private letter. At the payday after that it looks, and takes the tax, interest and the real penalty for conduct:
  70% if it was deliberate, or 100% if it was covered up too. That costs 6 points of their name, or 12, in public (`tax-named`), where the tax is over £50,000. At most two are offered in a game, and a business split on paper in The Grind may come on top.
- **Owning up**: `tellMinistry`, on your own turn with or without a card, costs the tax, interest and 20% (30% if covered up) with nothing off your name, or 35% (50%) and 4 points once the Ministry has asked. `hidden.points` and `hidden.laterPoints` say so beforehand, and every letter that takes points off a name says how many. It is on the balance sheet, beside your money and, once it has asked,
  before your roll. Somebody who is away, or resting, owns up once they are asked.
- What is still hidden as the game ends is found then, and comes out in the finale with the other lies. A rematch starts clean. Nobody goes to prison in the game. The help says that people do.
- **An enquiry** asks about a year in The Grind. It costs nothing to somebody who kept their receipts or their records, and otherwise 8% of their best payday and 15% more for being careless. It also has the Ministry ask about anything hidden, which is the one time that the table could guess it.
- **Living somewhere else** (`abroad.go`, `taxes.abroad`) is offered once, after four paydays out here: the Isle of Considerable Discretion, which is invented. Moving costs 30% of a best payday, and living there 5% at each payday (`costs`), against 10% more from businesses
  and shares (`brings`). Both are part of `finances` and never of `outerIncome`. It costs 4 points of a name at once, brings a stamp, and the press ask about it once.
  - A business, shares or a hotel outside Britain sells free of tax there. Property and hotels in Britain are taxed as before. `due` is the tax on whatever was theirs before they left, and is owed if they come home (`comeHome`, on their own turn before rolling) within five paydays.
    What they bought after leaving is never taxed here (`since`, `sale.never`), whatever they do. More shares in a company they already had count with the old ones. `quickAway` and `sale.away` are what coming home too soon would cost or, once five paydays are up, what too many days in Britain this year would.
  - Each visit or suite in Britain that they accept uses 45 days (`card.days`), and so does each payday spent in a suite there (`suite`), so the card and the hotel both say by when to check out. `year` is how many paydays are left until the days start again from none. They have 90 in a year of four paydays, or 45 if a partner or a grown child stays behind, which happens half the time to somebody who has one. Over that,
    they count as living in Britain again, and owe what is due or, once five paydays are up, the tax on what they sold that year (`thisYear`). The table checks somebody who is away, or resting, out of a suite before that happens.
  - Whether a place is in Britain goes by a box round it. Bots go only when it would save twice what it costs and they have their stamps, and then keep count of the days: they turn down a suite that would be too many at its first payday, and leave one in time.
- Nothing comes in the last two rounds. Saying nothing is saying no. What somebody cannot pay the Ministry comes out of their next payday, with what they owe the court (`owing`).
- Bots take ordinary advice when two paydays are left to use it. Only a provocateur joins a clever arrangement or hides anything, one time in four, and all of them own up once they are asked.
- Over 3,000 games of two bots, taking every ordinary plan wins 50.0% against taking none, since a player meets one only every other game, and joining every clever arrangement wins 49.5% against joining none. Hiding all there is and never answering a letter wins 49.2% against declaring everything, and hiding it but owning up when asked, or on getting their dream, 50.1%. Moving abroad whenever asked wins 50.2% against staying. With a big business to sell, going first wins 52.2% of 800 games, and with a big property 50.8%, which is within what chance alone would bring.

**The casino** can help, and the house always wins. It never comes twice within 4 of a player's turns, nor to somebody who could not make the smallest bet. Walking away costs nothing.
- It is a wheel with one zero, and the ball is drawn when the bet is placed. Half the numbers (18 in 37) pay 1 to 1, a dozen (12 in 37) pays 2 to 1 and one number (1 in 37) pays 35 to 1. So every bet loses 2.7% on average.
- `bet` names the bet (`option`), what it is on (`qty`: the number, the dozen from 1 to 3, or 1 for 1 to 18 and 2 for 19 to 36) and the stake (`amount`): 5, 20 or 50% of the player's best payday, out of cash in hand, or all
  that they have left on the table. A stake that matches what is on the table comes from there.
- At most 4 spins an evening, and at most 5 paydays won. A win that would pass that pays only up to it, and the table says so before the bet.
- What is won stays on the table until it is bet or goes home. `done` goes home. For somebody who bet, the card then says how the evening went and what the same bets lose on average, and a second `done` ends the turn.
- `house` is what the casino has made from everybody together this game.
- Bots: a provocateur has a small bet two evenings in three, and at times a second. The others do one evening in ten. None goes there to win a dream.

**Values**: each dream also has a `value`, shown in the lobby. It is a loose figure picked for the game, for show, and never affects play. `price` is presented as a deposit on something you own, or, where `yearly` is set, as money set aside for something that costs
`value` each year. Some began as a guess at what such a thing might sell for. None is a valuation, and where a dream is named after a real
place, its value says nothing about what that place is worth or how it is doing. Finca Cortesin's is simply sixteen times its `price`.

**Your dream**: buy it with at least its `stamps` requirement. It does not end the game: see The race, below. Everything on the ring stays open afterwards. Stamps are unique by name and carry over from The Grind.
Pricier dreams need fewer stamps, so all are roughly equal in difficulty. There are five pairs: £4.5m and 12 stamps, £6m and 11, £6.5m
and 10, £7m and 9, £7.5m and 8. A test plays 600 bot games or more at each table size, and fails if the
pair that wins most often does so more than 1.6 times as often as the pair that wins least. It holds the seats round the table to the same limit.

## Counting on you
What a player does on the way up leaves people who count on them. `relying` lists them for every player, for everybody to see, from the first one on, and `next` says who is first in line. Each group's `advice` is what would still make it smaller, or would have, and `next.cost` is what putting that problem right would take today, for somebody in The Good Life.
Each has a size from 0 to 3: what they did, less one if they prepared. Homes and businesses count when bought, whether or not they are sold later, and a fresh start wipes nothing. Hotels count while they are owned.
Forced loans, redundancy and fresh starts never count.

| Who | Size 1, 2, 3 | One size smaller if you once |
|---|---|---|
| Tenants | 1, 3, 5 homes bought that people live in: flats, terraces, student houses and blocks of flats | had home cover |
| Staff | 1, 2, 4 businesses bought or grown | had business cover |
| Savers | rang the bell once is 2, twice is 3 | paid into a pension on 4 paydays |
| People who followed your money | 1, 2, 4 strangers trusted without a check and different companies backed | had a stranger checked |
| Guests | 1, 3, 5 hotel stakes | fixed your rate |
| Family | married is 1, to somebody not discreet is 2, and a grown child adds 1 | married somebody discreet |
| The town | 2, from the day of your dream | gave something away |

A card for a property, a business or a stake that would make one of these bigger says so (`lifts`). Fixing a rate and marrying say what they do for guests and family, since by the time those are listed it is too late. A child is grown once their parent has reached The Good Life. One still at school is never mentioned.

**Letters** come before the dream, on a letter space or somebody else's dream. The first five groups write once a game each, the biggest first. Each has two letters, and nobody is sent one that the table has seen while the other is still to come. A letter is true or has nothing in it, at even odds, and the
words say which. Send `answer`: 0 puts it right, for a fifth of what it would cost after the dream, and 1 leaves it, for nothing. A `done` leaves it too.
- True and put right: that group is settled for the rest of the game, and your name goes up by 3. True and left: it goes up a size and is first in line after the dream, and your name goes down by 2.
- Nothing in it: it is settled either way, and paying was wasted.

**Problems** come after the dream. From then on one landing in four is public: three like anybody else's, then the press, three more, then a problem. With more than that, what somebody owns would hardly grow after their dream, just when the race asks for it. The first in line is anybody whose letter was left, then the biggest, then the order above. Everybody has a turn
before anybody has a second, and no card comes twice. With none left it is a press card. `next.in` counts the landings, from 8 to 1. No letters come after the dream, and nobody new is met.
- There are two versions and three answers, in any order, with a price on each (`costs`): all of what it takes, half that, or nothing. All of it is 2 of the player's best paydays (`scale`) at size 1, 3½ at size 2
  and 5 at size 3. At least one is always free. An answer you cannot pay for is refused.
  Paying the most is right in about half the versions, so the words have to be read.
- A gain is the same at any size. A loss is written for size 2: half as much at size 1, and half as much again at size 3. Not answering does whatever the worst free answer would have done, now and later,
  or the worst of them all where the free one is right, so it never pays to wait for the clock. Then your partner, your past mistakes and
  a gift count as they do with the press, but not your style or your manner. No problem costs more than 16 points on the day, or 16 more if something comes out later.
- Two answers also pay the other players, if they do not have their dream: a quarter of their own best payday in The Good Life, or half a month's salary in The Grind.
- An answer to one of those two that leaves suppliers without their money, or no answer, also gives one of the others without a dream grounds to sue (`unpaid`). It is drawn at random, and the card says who it was.
- The result ends with why it came, and what made it bigger or smaller (`because`).
- Hidden from clients until the answer is given: which version this is, what each answer is worth and what may come out.
- Bots answer about as well as a careful reader and can pay for the best answer 85 to 88% of the time. Where that is to put a very large one right in full, they can 32 to 39% of the time, and where it is
  half of that, 82 to 86%. One owner in eleven can pay for only one answer to their first problem. Over 12,000 games with four players, where somebody is first to a dream and another follows, a perfect
  reader wins 82%, always paying the most they can wins 64% and always taking the free answer 37%. Everything in the last column above, against none of it, is worth 75% against 65%, whoever they marry.
  Reading letters wins about 1 game in 100 more than always paying, or always leaving them.

## The wide world
One event a game touches everybody (`world`), drawn from three: the Narrow Sea is shut, the clever machines disappoint, or nobody can pay. It begins with the first dream, or 8 rounds after somebody first left The Grind if that is sooner, and its rounds are counted from there.
- **Round 1** brings the headline. It arrives in **round 3** and ends as **round 6** begins, or with the game. If the table plays on after the end, it runs its course.
- **While it lasts**, in The Good Life each payday is 5% smaller for each hotel you own, up to 30%. In The Grind it is one bill of 5% of salary, and never more than the cash you have. Money in shares is out of its reach, so putting it there beforehand is allowed.
- **Half as much** for anybody ready: somebody who once fixed their rate, who held at least two of property, businesses and shares on leaving The Grind (or, in The Grind, holds them now), or who once had any insurance.
- **Dreams** that somebody could still buy cost 15% less (`now`) once it has arrived and somebody has theirs, until the end of the game. That is there to help the others catch up. A dream brings the same points at any price.
- The first problem that a dream owner with a hotel meets while it lasts is its own, as big as their hotels make it. It takes the place of the next landing in public, press or problem. Without a hotel they meet whoever is next as usual. With the running start it has nearly always gone before anybody has a dream, so this seldom happens.

## Other people's governments
Now and then another country offers everybody in The Good Life a contract (`row`). It pays well because it leans on that one country. Then the papers bring trouble, and whoever signed is asked what they will do. It moves money and never points. The two countries, Perrimund and
Quorrow, are invented, and which is which is drawn each time. There are three stories, each told once a game at most: marmalade, hinges and quiet locks.
- **The contract**: it opens at the start of a round once somebody has had two paydays in The Good Life. Everybody there is asked once, when they have had two of their own, on a landing that is not an outing, a giving space, a dream, the press or a problem. Nobody is asked while somebody is within 15 points of the flag, where the papers never speak and it would be money for nothing. Signing pays 10% of your best payday
  and then 13% each payday until the papers speak. Saying no, or nothing, costs nothing. Nobody can leave early. If everybody has been asked and nobody has signed, it goes away after 4 rounds and does not count as one of those below.
- **When to sign**: the card says for about how many paydays the contract will pay, and what the trouble costs most people. The first is what is left of the 3 paydays below, and 2 more: 5 for whoever signs first, and 2 for whoever signs once somebody has held it for three. The second is the best answer to the notice for somebody who cannot tell what its words say: 72% of a best payday, or 78% for quiet locks. So it pays to go early, and costs to follow late.
- **The papers** speak once somebody has held it for 3 paydays and everybody has been asked, or for 6 whoever has not: a 50% chance at the start of each round. They never speak in a round when the wide world is in the headlines, when somebody is within 15 points of the flag, or in the last lap.
  From then on the contract pays nothing more. They speak at most once in a short game, twice in a normal one and three times in a long one.
- **The notice** comes on the first landing from the next round on. Only your own dream, or a turn of fame, comes before it. Its words say either what has been done (strong) or what has been said (weak), an even chance of each, and nothing else in it differs. There are three answers, sent as `answer` with the `option` and the
  `rowId` as `ref`: a sure cost, a middle way, and one that costs nothing unless it happens. Each is the best one for somebody, depending on what the words say and how much they can bear to lose. Saying nothing costs more than hoping for the best. For somebody away the table gives the story's fairest answer.
- **The news** comes three rounds after the first notices, and is one draw for the whole table: it happens 90% of the time after a strong sign and 10% after a weak one. Then the contract is over for everybody.
- **Neither card costs a turn**: once it is dealt with, what the player landed on comes as usual.
- **Paying**: everything is a share of the best payday on the day of signing. It comes off the next four paydays (`rowBill`), never takes more than a payday brings, and what it cannot take waits for the next one.
- **The last lap** settles all of it at once. Whoever has answered hears at the same odds, and pays from the cash they have, with any rest from their next payday. Whoever has not answered pays nothing, and a contract that the papers never spoke of ends, with what it paid kept. If the papers had spoken and nobody had answered, the matter is dropped. How it ended stays up to be read until the final count. Nothing of it is left after the end, or in a rematch.
- Hidden from clients until the news: whether the sign is strong, and what the draw will be. `most` says the most that any of the answers could cost, which leaves out saying nothing.
- **The microphone**: whoever has signed may be asked by the press what they make of the country's new rule. See In the public eye.

**How it plays**, between bots with the running start: 1,200 games for each size and length.

| | A row in | Rows met by each player | What signing comes to, in best paydays | Length of the game |
|---|---|---|---|---|
| Short, with 2, 4 and 6 players | 88, 95, 96% of games | 0.52, 0.30, 0.23 | +22, +7, +6% | 0, 0, -0.2% |
| Normal, with 2, 3, 4 and 6 | 98, 99, 100, 100% | 1.04, 0.81, 0.68, 0.58 | +20, +17, +17, +14% | -0.3, -0.2, 0, -0.4% |
| Long, with 2, 4 and 6 | 100, 100, 100% | 1.63, 1.17, 1.04 | +12, +12, +15% | -0.3, +0.1, -0.1% |

- That is for bots, which sign what the figures on the card are in favour of, nine times in ten, and read two notices in three rightly. Where everybody signs everything, with four players, the contracts that the card speaks for bring in 10 to 18% of a best payday, and the others, about three in ten, cost 24 to 30%. So neither always nor never is best. `TestAContractIsWorthAThought` holds them to it.
- Before this it paid 7% each payday, and 35% on signing in a short game. That was right until quarters and landmarks brought points faster and the flags moved further off: a contract then paid for fewer paydays, and the papers came before the last lap more often. Look at it again whenever the points or the flags change.

- The last lap cuts short at most 4 rows in 100. Every game ended.
- About one in seven of the contracts in a normal game is never tested, because the last lap comes first, and then what it paid is kept. That happens most to whoever leaves The Grind late, so a pilot gains more from a contract than a barista does.
- In 2,400 normal games, one player who always signs and reads the words right three times in four gains 15% of a best payday a contract with two players and 7% with four. They win as often as somebody who never signs, to within 2 games in 100. Reading that well saves 11 to 13% a row against always taking the sure answer, and always saying nothing costs the most of all.
- The microphone comes in 3 to 4% of normal games, in under 1% of short ones and in 9 to 15% of long ones.
- `go test -tags balance ./internal/game -run 'TestHowOftenOther|TestWaysOfAnswering' -v` measures it, with the same settings as the race.

## The four quarters
The Good Life has four quarters, one after each payday, and whoever's things in one pay the most runs it (`quarters.go`). `quarters` in the state is all four in order, each with its `name`, who runs it (`runnerId`, missing for nobody) and what everybody's
things there pay each payday (`strengths`, strongest first, without those whose things there pay nothing). Everybody sees all of it from the first turn.

| | Quarter | Spaces |
|---|---|---|
| 1 | The Harbour | 0 to 7 |
| 2 | The Market | 8 to 15 |
| 3 | The Gardens | 16 to 23 |
| 4 | The Old Town | 24 to 31 |

- **Every property, business and hotel out here stands in one quarter, for good** (`quarter` on what you own). Shares, a pension, cash, a dream, a contract abroad and fame stand nowhere, and nor does anything in The Grind.

| What | Where it stands |
|---|---|
| A hotel | The quarter of its space |
| A big deal | Where its buyer is standing, or the next quarter round, as they choose. `card.quarters` names both, and `buy` says which with `option`, 0 or 1. Saying nothing means where they stand. After the Old Town comes the Harbour |
| What you bring out of The Grind | It counts there only for what you add to it out here (see below). What pays most goes to the quarter of your own dream, the next to the quarter after it, and so on round. Things that pay the same go in the order you bought them |
| A business made from fifteen minutes of fame | Where its owner is standing or, if it began in The Grind, like everything else from there |

- **What counts** is what your things there pay each payday, with any work that has been paid for and has not stopped. A snag, a repair or damage counts for less until it is put right, and something that loses money takes away. Below nought is nought.
- **What you brought from The Grind counts for what has become of it since.** What it already paid as it arrived (`arrived` on what you own) is left out of its quarter, so it starts at nothing and grows as you build it up. If it comes to pay less than it did, it counts for nothing, but it takes nothing away from what stands beside it as long as it still pays something. Otherwise a healthy hotel that had run down would hurt its owner, who would do better to sell it. With all of it counted, the best paid jobs won twice as often as the worst: whoever
  arrived with the most ran the most quarters without lifting a finger.
- **Level** things leave the quarter with whoever ran it. If neither of them did, nobody runs it, and nobody runs one where nothing pays.
- **The page says so where it matters**: on what you own, how much of what it pays counts there. Before work on it, how much of what that adds would count, and whether it would win the quarter. Before a sale, whether it would lose you one.
- It is worked out again after every move and whenever somebody leaves, and the board is told (`quarter-taken`). There are no judging days. Missing turns or moving abroad changes nothing. Selling something, or a business closing, counts at once, and whatever somebody owned leaves with them.
- **Each is worth 15 points** with two players, 14 with three, 12 with four and 9 with five or six, since the end would otherwise be more of a lottery the more of you there are (`race.worth.quarter`). It is fixed as the game starts, whoever leaves.
- **Running one brings no points until the final count.** Until then `inHand` on each score says what those somebody runs would bring that day. It is never in a total, brings nobody nearer the flag and settles no tie.
- While a table plays on after the end there are no quarters. A rematch starts again.
- **Bots** have a big deal stand in the next quarter if it would win that one and not the one they are in. Before the last lap, winning a quarter is worth to them what rungs with as many points would be: three of their best paydays for 15. On their last turn they weigh up rungs and quarters together, for
  the most points and then the least money.
- In 1,200 games between bots for each length and size, with the running start, a quarter is taken from somebody 6, 7, 9 and 11 times in a normal game with 2, 3, 4 and 6 players, 5 to 9 times in a short one and 6 to 13 in a long one. A bot that pays quarters no heed wins as often as the rest, 0.9 to 1.04 of its share: building up what you own
  wins them anyway. `go test -tags balance ./internal/game -run 'TestBotsPlayForQuarters|TestTheEmpireIsWorthPlayingFor' -v` measures it, with the same settings as the race.

### The last money
Once everybody has had their last turn there is one more question for everybody in The Good Life with £10 or more left, all at the same time (`backing.go`): which quarter does the money you have left stand behind?

- First everything that could still change is settled, as it would be at the final count: the last letters, contracts abroad, leaving The Grind and work that has been paid for. So everybody answers by the quarters as they will be, unless a case in court still closes something.
- **Every £10 counts as £1 a payday** in the one quarter they choose (`backQuarter`, with `option` 1 to 4), on top of what their things there pay, even where they own nothing. If their things there lose money, it has to make up for that first. It is what they had as the question was put, with what is set aside for
  tax or put down on a dream. None of it is spent, and it still settles a tie.
- **It is a secret**, and cannot be changed. Everybody sees only who has yet to answer. A player's own answer is in `mine.backing`, with their money (`amount`) and what it counts for (`strength`).
- **Saying nothing** (`done`, or running out of time) lets the rules choose by what everybody can see: the quarter it would win them by most or, if there is none, the one where their things pay most.
- **Then the quarters are opened** one by one from the Harbour round, before anything else comes out. The strongest runs it and has its points. If the strongest are level, whichever of them ran it before the money came keeps it. If neither did, nobody has it.
  `result.quarters` has who ran each (`wasId`), who does now (`runnerId`), what everybody had there with how much of that was money, and the order after it.
- Everybody has the time of one turn to answer, from the moment it is put, and nobody's begins again when somebody leaves. The page counts down to the first of those who are still at the table.
- Whoever leaves before answering takes their money with them. Whoever is away is played for like a silent player.
- **Bots** go only by what everybody can see. They draw one from the quarters they could lose and those they could win, and lean towards those of whoever is in front.
- If everybody in a normal game puts their money against whoever is in front, that player seldom loses more than two quarters to it, and still wins 97, 84, 76 and 74% of the time with 2, 3, 4 and 6 players.

## Fifteen minutes
In about one game in four, one player suddenly becomes famous, for making a gas bill readable. In code it is a `craze`.
- **Who and when**: at the start of each round from 8 to 20 there is 1 chance in 45, once a game at most, and never after somebody has their dream. It goes to a random
  person, or to a bot if no person qualifies. They must be in The Grind, not missing turns, with £1,500 or a business, and with passive income under 60% of their expenses.
  Clients are not told until that player next rolls.
- **A famous turn**: they roll, move and are paid as usual. Then a `craze` card takes the place of whatever they landed on, good or bad, for four turns at most.
  They send `answer` with the `option`. The card shows what happened and why, and a `done` ends the turn. Missed turns and a fresh start pause it.
- **The clock** starts at 15 minutes and doubles to 30, an hour, and then for good. There are three turns to use, and on each one answer doubles it. It never goes down.

| Time | Worth if sold | Worth if kept |
|---|---|---|
| 15 minutes | nothing | nothing |
| 30 minutes | £1,500 | £150 a month |
| An hour | £3,500 | £250 a month |
| For good | £7,000 | £500 a month, or give it to everybody |

- **Card 1** brings a "Fifteen minutes" stamp. Setting it up properly costs £1,500, or nothing for somebody who already has a business, and doubles the time. The sofas pay £500. Or it can end there.
- **Card 2** pays £1,000, £250 or £750, and **card 3** £2,000, £250 or nothing. Each comes in versions that look and pay the same, and only the words say which
  answer doubles the time. The money is always paid. On card 3 half the offers are bad ones, and signing one of those ends it.
- **Card 4**, for anybody past 15 minutes: *keep it*, as a business with no mortgage, worth 40 times what it makes a month, that company cards can grow, float or close; *sell it*;
  or, if it has lasted for good, *give it to everybody*, for a £1,000 grant, a stamp and 5 points.
  After a bad offer: *put it right* for £2,000 and a stamp, or *say nothing*, and start on a reputation of 30, not 40, in The Good Life. Somebody who is there already loses the 10 at once.
- **The gift**: for the rest of the game every bill in The Grind is halved for everybody, and so is what it costs to put a letter right in The Good Life. Problems after the dream are not. `legacy` says who gave it, what they could have sold it for and what it has saved the table,
  the spaces are renamed, and each card's `saved` is what was taken off. Insurance quotes made afterwards use the halved bills. Redundancy and company costs do not change.
  It stays if its maker leaves, and goes at a rematch.
- **Not answering** stops it there: it is sold for what it is worth, and after a bad offer it counts as saying nothing. It never spends an absent player's money.
- **In The Good Life** it goes on with the same sums, and keeping it makes a business that pays 100 times its monthly figure every payday. Reaching your own dream with enough comes first, and buying it sells the rest of your fame.
- Hidden from clients until the answer is given: which version this is, and which answer doubles the time.
- Somebody right three times in four gets it to last for good 56% of the time and makes about £5,000, selling at the end. Taking the biggest payment every time makes £4,200 and spoils it half the time.
  Made famous at round 14, that careful player wins 27% of bot games with four players and 57% with two, where 25% and 50% would be even.
  Giving it away wins about as often as selling it with two players, and 6 games in 100 more with four.
  Where it lasted half an hour or an hour, keeping it wins 1 to 2 games in 100 more than selling it, with two players or four.

## Landmarks
Four things that the whole table can build in The Good Life, for everybody. Two are open at a time (`open`), in an order drawn as the game starts, and when one is finished the next comes up. Each has three `parts`.

| Landmark | Once it is finished, for everybody |
|---|---|
| The Ferry | Visiting a place costs half, on the board or not. A stay in somebody else's hotel is not a visit, or its owner would be paying for the Ferry |
| The Tram | Work on a property or a hotel is finished at the next payday and not the second. It can still overrun, and work that had already begun keeps its time |
| The Lookout | Looking into a big deal is free. An eye for it learnt from a hobby is not used up |
| The Workshop | Both answers to a repair that cost something cost half, and so does work that only puts something right. Doing something up, letters, problems and the card about spent VAT cost what they did |

- **Buying a part**: `buildPart` with `ref`, the landmark, on your own turn in The Good Life and before rolling. It is paid for at once and whole. There is no haggling over it, no selling it and no giving it away.
- **Five points a part**, which count towards the flag at once and are kept for good. They are in `lasting`, with the 5 for the Plain Bill, which is not a part.
- **The price** is 4 of your best payday (`scale`), counted as at least £450,000, to the nearest £10,000. It is the same for every part, and selling up makes it no cheaper. `building` on each player has what the next would cost them today (`cost`), how many they have (`bought`) and
  how many anybody may (`most`).
- **Limits**: 8 parts each. After buying one you wait two rounds: from round 10 to round 12, say. `building.from` is the round in which the wait is over. In the last round there is no wait, but only one part can be bought in it, even by whoever has it alone with two turns.
- There are 12 parts in all, so nobody can build everything alone and six may run out.
- Each part keeps the name and colour of whoever paid, so the parts of somebody who leaves stay built. Nobody else gets points for them.
- **Away**: nothing is ever bought for somebody else. The wait runs on, whether or not you are there or missing turns.
- In The Grind anybody can read about them, but not buy, and what is finished helps only once you are out.
- When a table plays on after the end nothing more is for sale, and whatever was finished goes on working. A rematch starts with four new ones.
- **Bots** buy a part with what is left once there is nothing better to do up, the next problem is provided for and their dream is not put off. They choose whichever landmark is nearest to being finished.
  One that is offered a free look at a big deal always takes it.

## Court
Four things that a player does in The Good Life harm another, and give them grounds to sue (`grounds`): cheap building work beside something of theirs (`works`), hiring
their people (`staff`), letting a hotel run down that they then stay in (`stay`), and not paying suppliers of whom they were one (`unpaid`). Nobody can sue over anything else.
- **The harm** is a quarter of the smaller of the two best paydays (`scale`), in whole thousands. It is taken there and then, never more than the victim has, except for `unpaid`, where it is what never came.
- **At the start of a turn** the victim may `sue` for a fee of a quarter of the harm, `forgive` for +1 to their name, or wait. Grounds last three of their turns. At most one thing is
  asked in a turn: a case to answer, then a gift, then the oldest grounds. The rest wait (`waits`), and their clocks stop.
- **Whoever is sued** answers with `plead` before they can roll.

| Answer or result | Whoever was sued | Whoever sued |
|---|---|---|
| Settle | pays 1½ times the harm | gets that and the fee back |
| Say sorry | pays the harm, -1 | gets that and the fee back, +1 |
| Fight | pays a quarter of the harm in costs | |
| Then loses | pays 3 times the harm and the fee, -3 | gets that, +2 |
| Then wins | gets the costs back, +3 | loses the fee and pays those costs, -3 |

- **The hearing** is at the start of the next turn of whoever sued. Nobody presses anything. Three facts were drawn when the harm was done, and each helps the victim 60% of the time. Their
  chance is 10%, and 20 more if what everybody saw helps them, 25 for what they kept and 35 for what the other side kept. That last one helps them only 40% of the time against somebody who
  once had home cover (`works`, `stay`), business cover (`staff`) or paid into a pension on 4 paydays (`unpaid`). A witness, brought by a trusted name or against a doubted one, moves it by 10.
  It is never below 10% or above 90%.
- What a side kept is sent only to that side, in `mine`, until the hearing. Then everybody is shown all three facts, the chance and the result. A case that is settled never tells.
- **Limits**: one open case against a player and one brought by them. After a case, nobody may sue the same player for two rounds. Nobody can be harmed twice by the same rival within three rounds.
  The court takes at most 2 of a player's best paydays and 9 points of their name in a game. Once it could no longer have them pay for the harm, they pay for any further harm at once, and it is closed.
  Fees and costs count towards the 2 paydays until they come back. Somebody close to that limit pays only as much of a fee as is left, or none, and may still sue. Whoever wins always gets back what
  they paid the court: if the other side cannot be made to pay all of it, the court gives back the rest itself.
- **Nobody goes into debt**: what cash does not cover comes out of the next payday (`owing`), and reaches the other side then. Paid-up cover halves one award, and so does the address of Grandvenor House, once.
- **Away**: nobody can be sued while they are away, which is once a turn has been played for them and not as soon as a connection drops, and nor does the clock run for somebody who has. A case that nobody answers is settled, and `missed` says so. If either side leaves, the
  case is dropped and the fee or the costs are returned.
- **In The Grind** nobody can sue or be sued. Grounds for an unpaid bill wait until their owner arrives.
- **The end**: no case starts once the last lap has been called. Any still open is heard before the points are counted.
- What a case does to the name of somebody still in The Grind counts from the day they leave it.

## Your name
Everybody has a reputation from the day they reach The Good Life. It starts at 40 (30 after saying nothing about a bad offer), stays between 0 and 100, and brings 1 point for every 2 above 40. Under 30 it costs 5. `fame` holds it, so having `fame` does
not mean having a dream: `dreamTurn` does. `standing` gives the name that goes with it and what that does, and the board is told when it changes (`name-changed`).

| Name | Reputation | Sellers | Buyers | Problems and letters | A witness in court |
|---|---|---|---|---|---|
| Doubted | under 30 | will not haggle | pay 10% less | full price | for the other side |
| Known | 30 to 59 | as usual | as usual | full price | none |
| Trusted | 60 or more | their lowest price is 5% lower | as usual | cost 15% less | for you |

- **What moves it before the dream**: giving +3, a true letter put right +3 or left -2, work done properly and repairs that mattered +1 each, presents and the court as described there. From 80 upwards gains are halved.
- **After the dream** all of that still counts, and so do the press and problems.
- Nobody has a name in The Grind. Sellers and buyers there treat everybody alike.

## Honours
A good enough name may bring a knighthood (`honours.go`). The Cabinet Office writes in confidence, to ask whether somebody would be content for their name to go forward to the King, and is answered in writing. Only then is the list published, and the Palace holds its ceremony. Its dice are its own, apart from the game's, so every other card and roll is what it would have been.
- **Who**: somebody in The Good Life who begins two of their own turns running with a reputation of 60 or more, or 80 in a long game (`race.worth.honourFrom`). A longer game leaves more time to earn a name. From the second of those turns on there is a chance each turn, from 20% at
  that figure to 35% at 100. Only the name decides: never what they own or have given. It is offered once and never again. Nobody is offered one once the last lap has been called, while the table plays on, or while they are away, in bed or played for.
- **The letter** is private (`mine.honours`), and `answerHonour` answers it at any time, without needing a turn: 0 as Sir, 1 as Dame, 2 to accept and use no title, 3 to decline. It never accepts by itself. Until it is answered it is there on every turn of theirs, through the last lap too, and
  it lapses when the last question of the game is asked. Four tellings take turns, through a rematch as well.
- **Accepting** puts the title before their name wherever the table reads it, with a small medal on their row (`honour`), and the board shows a short ceremony (`honoured`). It brings no points. With 5, it changed who won in 4 to 7% of normal games and 5 to 12% of long ones, which is too much for a matter of luck.
- **Declining** brings nothing at all, neither points nor reputation, so that it is never the better move. Nothing is logged or shown.
- **Losing it**: a name that falls under 30 forfeits the title, and the table is told (`honour-lost`). They read of it there and then, and at the start of their next turn. A letter not yet answered goes too, and nobody is told of that. Neither comes back.
- **A hint** (`mine.honours.near`) comes to somebody within 10 of the figure, or past it, who could still be offered one.
- **It cannot be bought.** Somebody within 10 below the figure may have a visitor (`caller`) at the end of a turn, once a game, with a chance of 3% each turn. He asks for 40% of a best payday to "have a word". Saying yes brings nothing, rules out a real letter, and comes out 75% of the time, for 10 off
  their name. Showing him out, or saying nothing, costs nothing. Bots always show him out. Selling honours has been a crime in Britain since 1925. This is no part of How well you chose.
- **How often**, in 400 games between bots for each length and size, with 2, 3, 4, 5 and 6 players: somebody at the table is honoured in 30, 28, 31, 34 and 37% of normal games, 13, 14, 17, 24 and 30% of long ones and 1 to 4% of short ones, which end before a name has grown.
  Two or more are in 2 to 5% of normal games and up to 6% of long ones. The visitor calls on somebody in 37 to 51% of normal games.
  Bots accept 19 times in 20, and which title is drawn. `go test -tags balance ./internal/game -run HowOftenSomebodyIsHonoured -v` measures it, and fails if the winner is ever another than without honours.

## A table in the sky
Once in a while somebody who is doing well is asked to dinner on a glass balcony, hung off the side of a skyscraper (`sky_dinner.go`). It has dice of its own, apart from the game's and from those of the honours, so if they decline, every other card, roll and number is what it would have been.
- **Whether there is one** is drawn once in a game, the first time anybody could be asked, and nobody is told. It is 12% in a short game and 20% in a long one. In a normal one it is 27%, or 37% with one person among bots, as only they can be asked.
- **Who**: in such a game, whoever may be asked as their own turn begins is, on the toss of a coin. It comes once for the whole table, also if they decline. They have begun two turns in The Good Life, this one included, have a reputation of 50 or more, and run things that pay £250,000 or more each payday.
  Nobody is asked who is away, in bed, played for or resting, nor once the last lap has been called or while the table plays on. Bots are never asked.
- **The invitation** is private (`mine.dinner`). `answerInvitation` answers it without needing a turn: 0 to accept, 1 to decline. Nothing is logged or shown unless they accept, and then the table reads one line. Accepting costs nothing.
- **The three seats** come with that, in an order that differs, and `answerDinner` takes one, also without a turn. Nobody waits: the others play on. Sums are parts of their best payday as they accepted, to the nearest £1,000 and never under it.
  - Seeing to the bill costs 2%, and brings 1 to their name. It takes cash, and its price stands on the button.
  - Talking business has an even chance of bringing 4%, and otherwise costs 1 of their name.
  - Listening to somebody who reads small print brings 1%, for certain.
- **Lapsing**: either question waits through the turn it came up on, and lapses when they roll or fly on a later one, whoever does that for them, or when the last question of the game is asked. It costs nothing. In the last lap an open one can still be answered.
- It is no part of How well you chose, and brings no stamp and no point for having been. Four tellings take turns, through a rematch as well, and a rematch may have an evening of its own. If whoever was asked leaves, it passes to nobody else.
- **How often**, in 400 games played by bots for each length and size, with 2, 3, 4, 5 and 6 players. They accept 9 times in 10 and sit anywhere. Among people, somebody is asked in 25, 27, 26, 27 and 27% of normal games, 20% of long ones and 7 to 10% of short ones.
  With one person among bots it is 27, 24, 19, 19 and 19% of normal games, 15 to 19% of long ones and 3 to 4% of short ones. The winner is another than without it in at most 1.8% of the games of any length and size, and never if everybody declines.
  `go test -tags balance ./internal/game -run HowOftenSomebodyIsAskedToDinner -v` measures it in about four minutes, and `RACE_LENGTH=normal` takes one length alone.

## In the public eye
Whoever has their dream goes on rolling round the outer ring and being paid. The fourth landing brings a `publicity` card (an interview, a leak, an award, an inquiry), the eighth
a problem, and so on: see Counting on you. The rest are like anybody else's. The reputation they answer for is the one they came with: see Your name.
- **Who you are**: how you have played makes you one of five public figures, fixed when you buy your dream. Going out, hotels and ringing the bell make a showman.
  Haggling, checking and walking away from deals make a perfectionist. Staying in makes a recluse. Borrowing, big deals, investing and unchecked strangers make a
  provocateur. Buying and growing things makes a builder. Your job and your dream each lean you a little one way.
- **Answering**: there are three answers, in any order, sent as `answer` with the `option`. Each situation comes in versions that look alike and call for different answers, and the words of the
  card say which this is. The result (from -10 to +6) is the same for everybody, and then your kind of public figure moves it by up to 3 either way: a joke suits a showman and puzzles people
  from a perfectionist, and a written statement suits a recluse and looks like hiding from a showman. Apologies, and dodging the question, work the same for nearly everybody.
  Not answering costs 4. The card then shows what happened, why, and what to take from it, and a second `done` ends the turn.
- **What else counts**: the third answer running in the same manner, -3 (never for an apology). Each earlier loss of 4 or more makes the next loss a point worse, up to 3. A discreet
  husband or wife takes 2 off a loss. One whose taste for company balances yours (outgoing for a
  recluse, a perfectionist or a builder, quiet for a showman or a provocateur) adds 1 to a gain. From 80 upwards, gains are halved.
- **Goodwill**: every gift made on the way, in either ring, halves one answer that loses 4 or more, and is then used up. `goodwill` on each player counts those left.
  It does nothing for small losses, or for lies and family news that come out later.
- **Hiding things**: two of the lies on offer work on the day and come out later 75-80% of the time, for 9 or 10 points. Anything still hidden when the game
  ends comes out before the final scores, one thing at a time, with what it cost. `news.about` names the card it was kept back on, and `news.last` marks what came out at the end.
- **Family**: each turn there is a 30% chance that the person you married is noticed (+2 if discreet, -3 if not), and otherwise 15% that a grown child is (+2 or -3). Some situations
  come only to people with a partner or children. A child still at school never does anything: the only question is whether you protect their privacy, and it is always right to.
- **The microphone** ("What do you make of Perrimund?") comes only to somebody with a contract abroad. Whether to speak up depends on whether the rule is still open and you have read it. The third answer sends a present to the official who decides. That is bribery, a crime at any size, and it is found out 75% of the time for 14 points. Of the bots, only a provocateur ever tries it.
- Hidden from clients until the answer is given: what each answer is worth, and which version this is.

## The race
Everybody plays for points, which everybody sees from the first turn to the last (`scores`, best first). The first to reach the flag calls the last lap, and then the most points wins.

**Points**, all in fives but for a name and the quarters:

| | Points | |
|---|---|---|
| Leaving The Grind | 10 | Kept |
| Your dream, whichever it is | 20 | Kept |
| What you run (`kept`): what your businesses, properties and hotels pay each payday in The Good Life | 5 for each rung below | Can fall |
| Your name (`reputation`) | 1 for every 2 above 40, up to 30. Under 30 costs 5 | Can fall |
| Giving the Plain Bill to everybody (`lasting`) | 5 | Kept |
| Each part of a landmark, also in `lasting` (see Landmarks) | 5, up to 40 | Kept |
| Each quarter you run (see The four quarters) | 15 with two players, 14 with three, 12 with four, 9 with five or six | Only at the final count |
| Coming back from a real loss (`comebacks`) | 5, or 10 after going broke | Kept |

The rungs are £180k, £250k, £350k, £500k, £700k, £1m, £1.4m, £2m and £2.8m, so every second one is about twice as much. Shares, a pension and cash count for nothing, and nor do stamps, which are only for the dream.
A total is never below nought.

**The flag** (`race`):

| | Flag | Middle game in rounds, with 2, 3, 4, 5 and 6 players | It walks from round, with 2, 3, 4, 5 and 6 |
|---|---|---|---|
| Short | 65 | 45, 42, 40, 38, 37 | 66, 58, 54, 52, 49 |
| Normal | 80 | 54, 51, 50, 48, 47 | 78, 71, 66, 64, 61 |
| Long | 95 | 64, 61, 60, 59, 59 | 95, 90, 90, 89, 88 |

- Without the running start a game takes 5 to 11 rounds more, and the flag walks 17, 13, 12, 11 and 10 rounds later.
- **It walks** in a game that has gone on for very long: 5 points closer at the start of every round, whatever anybody does. If it gets to nought, the last lap is called. So every game ends. No more than 2 games in 100 come to that.
- Totals are compared with the flag once, as each turn ends. A comeback completed on that turn counts.

**The last lap** (`closing`) is called when somebody reaches the flag (`why` is `flag`), when everybody agrees to it (`called`) or when the flag has walked all the way (`late`). The round is finished, and then everybody
has one more turn. **With two players**, where somebody reached the flag, the other one has that last round alone, with two turns in it, one after the other. As it begins they get what the page says a payday leaves them, before anything that a problem of the whole world would take, in cash and on top of any payday they pass; where a payday would cost them something, they get nothing and pay nothing. Whoever got there first sits it out (`closing.aloneId` is who does not), and is only asked what becomes of what they own. Nothing calls it off, even if the points of whoever reached the flag then fall. `left` counts the rounds, with this one: 2 and then 1.
- From then on no lawsuit starts, no weekend is sent, nobody offers advice about tax and nobody lends: `borrow` and `remortgage` are refused. A cost that has to be met is still lent for.
- **The last round**: whatever is bought counts. Each thing can go up one level at most, over both turns for whoever has two, and builders can be found for several things at once, so that property is no worse to have than businesses.
- **Calling time**: `callTime` asks the table, before a roll on your own turn and once every 5 rounds at most (`callIn`). Every person who is not away answers with `vote`, 0 for yes and 1 for no, whoever has the turn
  (`call`). One no ends it. Bots are not asked. The question lapses when a new turn of whoever asked it begins, but not at their second turn of the same round.

**Two turns a round**: once somebody has left The Grind, whoever is last in it has two turns a round, one after the other. With five or six players it is the last two. It stops once their things pay 90% of what they spend, or they could stay to buy
cheap things that pay a hundred times as much outside. A missed turn uses up one of the two, and there are none in the last round, but for whoever has it alone.

**Comebacks** (`comebacks` on each player, from the day of the loss). Each kind pays once:

| Loss | It counts if | You are back when |
|---|---|---|
| A business (`business`) | a card closed it, you had it for 4 paydays, and it brought in at least a tenth of what your things paid | your things pay 10% more than before it closed |
| A case in court (`case`), on either side | the court gave you at least an even chance, it cost you at least a tenth of your best payday, and your name suffered | it is all paid, and your reputation is back where it was |
| Going broke (`broke`) | your things paid at least half of what you spent | you leave The Grind |

Selling, settling and walking away never count. Leaving The Grind multiplies the mark to beat by 100 along with everything you own, so it is not a recovery by itself.

**The last choice**: after the final card, anybody who owns something says what becomes of it with `lastChoice`: keep it running (0), hand it on (1) or give it away (2). It changes no
points, and settles what is said about them afterwards. Saying nothing keeps it running. Bots go by the public figure they are.

**The final count**: the server settles everything at once, so nothing waits for a browser. Anybody whose things cover what they spend leaves The Grind, since they have no other turn to do it on. Work that has been paid for counts as finished, unless it had stopped for want of money. Then comes the one question that is left (see The last money), and once everybody has answered it, open lawsuits are heard and the quarters are opened. Last of all, whatever was kept back comes out, one
thing at a time. `result` holds the winners, the scores, everybody's place with the source of points that did most for them (`places`: where they were furthest above the table's average, or else their biggest), the order before any secret came out
(`before`), what settled it (`decided`), each loose end with what it cost (`points`) and any new order after it (`order`), and three true lines about each player ten years on, with one kind line for whoever
had left.
- **Best moments** (`places[].moments`): up to four things from each player's game that everybody saw at the time, in the order they came. Coming back from a loss, reaching the flag first, climbing back from far behind, the dream, leaving The Grind, winning in court,
  a knighthood, the dearest thing bought, floating a business and the best payday. Nothing private is among them. Climbing back means finishing first after being 15 points or more behind, or two places higher than their lowest.
- **How it is shown**: the last day, the cases that were still open, the count as it stood before the quarters, the quarters one by one with everybody's last money and who each puts in front, each secret with what it cost and who that puts in front, whoever had left, and then the podium from the last place to the first, with
  each player's story. It takes 45 to 90 seconds, and anybody may skip it (`watched`). A rematch or playing on waits until everybody connected has seen it, or for 90 seconds. The podium can be seen again at any time while the table plays on.

Level totals go to whoever has their dream, then the earlier dream, then whoever's things pay more, then the most cash, with what is set aside for tax or put down on a dream. If they are still level, they share the place.

**Carrying on**: after the result, `carryOn` asks everybody connected whether to play on, for a minute at most. Whoever says no, or nothing, is played for as if they were away
(`resting`), and can join in later. The same board goes on from the first seat with `encore` set: no flag, no points, and a postcard every 10 rounds. No loss opens a comeback any more, and whatever went up a level in the last lap may go up again. The result
is kept as it was. `stopHere` goes back to it, for the host or for anybody while the host is not connected.

**Leaving**: whoever leaves is not ranked, and their lawsuits lapse. The last lap goes on without whoever called it. Once only one person is left with bots, `callTime` in the last lap takes
them straight to the final count (`skip`).

**How it plays**, in 20,000 games between bots for each length and size, with the running start:
- Whoever reaches the flag wins 71 to 78% of the time. With two players only one rival can overtake, and they won 82 to 85% before that rival had the last round alone. The lead changes between the flag and the podium in 22 to 29% of games.
- Two are level on points at the top in 1 to 4% of games. When a name brought its points in fives, like nearly everything else, 12 to 15% of games with six players ended so.
- Whoever is really in front as the last lap is called, with quarters in hand counted, loses 19 to 30% of the time with three players or more, and 14 to 17% with two. Whoever leads half way to the flag goes on to win 40 to 69% of the time with three or more, and 67 to 72% with two.
- In a normal game the first dream comes about 12 rounds before the flag is reached. Whoever has it goes on to win 56, 48, 44 and 38% of the time with 2, 3, 4 and 6 players. In a short game it comes about 3 rounds before, and they win 59, 59, 55 and 49%.
- Somebody wins without a dream in 8 to 14% of normal games, 11 to 15% of short ones and 3 to 9% of long ones. It is a way for somebody whose dream has got too far away. A bot that never buys one wins less than its share: 0.97 of it in a normal game with two players, and 0.4 with six.
- In a normal game 97 to 100% of players leave The Grind, and 0 to 2% finish on nought. In a short one 91 to 99% leave it, and 1, 5, 8 and 8% finish on nought.
- **What a dream asks**: with up to four players no kind wins more than 1.2 times as often as another, and with six never more than 1.5 times.
- **The job** counts for more: the luckiest wins 1.1 to 1.7 times as often as the unluckiest, whatever the length and the size, with the running start or without it. The best paid do best with it. **The seat** hardly matters: 1.0 to 1.3 times.
- A bot that plays for points wins 1.3 times its share against three that play for money until the last turn. Building up what you own is good for both.
- What is bought on the last turn seldom settles it: a bot that spends nothing then wins about as often as the rest. Nor does it cost much to say nothing about your last money, since the rules choose as well as a bot does. Choosing a quarter blindly costs about a tenth of your share. Selling what counts for nothing, to have more last money, gains nothing (0.94 to 1.02 of a share).
- A bot that goes to court and to ruin for the sake of a comeback wins less than its share.
- `go test -tags balance ./internal/game -run 'TestTheRace|TestWhenEveryFlag|TestNoWayOfPlaying|TestPointsAreWorth|TestTheEmpireIsWorthPlayingFor' -v` measures all of it. `RACE_GAMES`, `RACE_PLAYERS`, `RACE_START`, `RACE_LENGTH` and `RACE_SEED` choose how much and which.

`race.worth` (what leaving The Grind, each rung and each step of a name bring) and each score's `dreamWorth` say what there is to earn, so that the interface never keeps a copy of it. Each score has what somebody's things pay each payday (`pays`) and what
work they have paid for will add (`coming`). `race.second` is set while somebody is on their second turn of a round. `closing.firstId` and each score's `dreamTurn` keep who was first after players have left.

**The pace of the table** (`race.minutes`): once five whole rounds have been played, the server knows how long a round takes at this table, and says how many minutes are left if the race takes as many rounds as the middle one of many (`race.rounds`). It
counts neither pauses nor time with nobody there, and is missing once the last lap is called, or when a game has gone on for longer than that. In the logs the server also adds up how long people's own turns take, without a name or a game, so that the guess in the lobby can be put right.

**What may come out** (`mine.secrets`): everybody has a list, which only they can see, of whatever may cost them points at the end: what they have not declared, every arrangement they joined and every public answer that could come back. It never says how
likely that is or how much it would cost, and it has everything of the kind on it, so nothing can be told from what is there. It is gone once the game is over.

**Two questions** after a game, for whoever makes it: "When did you know who would win?" and "What were you about to do next?" (`tellUs`). Each person may answer each once, by choosing from a few answers. Nobody else is told, and the server counts only how
many chose which.

**On the page**, from the first turn to the last, everybody's points, the flag and what a player's next points need are always in view. That line opens the whole race: where all the points came from, which of them can still be lost, and everything that
would bring this player more. On a last turn it lists what their cash can still pay for and what each thing brings, alone or together.
The wide world and a contract abroad each have a line beneath it while they last. On a phone on its side, or a short one, those two give way to a long card and come back after it.

## How well you chose
Once the result is fixed, each player is told how well they chose, apart from how lucky they were (`judge*.go`). It is in their own `mine.chose` and never touches the points. Nothing hints at it before. The judge only looks: it draws nothing from the dice and changes nothing.

- **Only what anybody could know** counts: what the card says, and clues at their usual reliability. Changing every hidden fact leaves every mark as it was, and a test sees to that.
- **Both ends**: whatever nobody can know is taken at both ends of a range, and the kinder answer counts. Something in The Grind is kept for 6 to 24 months and in The Good Life for 3 to 10 paydays, and a point of name is worth 20% to 60% of a payday. What is good at one end and poor at the other is too close to judge.
- **The stake** is the best answer less the worst, in paydays: the salary in The Grind, the best payday so far in The Good Life. Under 5% is too close to judge. A choice weighs its stake, up to one payday, or a third of one for haggling.
- **The score** is 100 less the percentage of all the stakes that was given up. A choice that gives up 10% of its own is good, up to half is a slip, and more is poor. With fewer than eight choices there is no score.
- **Judged**: small deals (and the loans taken out with one on the table), haggling, strangers, repairs, letters and tax returns. Shares on cards, big deals and everything else are not.
  - A **small deal** is what it pays over the time, less what its loan costs, plus what similar ones sell for, less what is owed on it and the cash put in. One that has its buyer out of The Grind on their next turn is never poor. Leaving a sound one counts only for somebody who could pay the deposit and keep a month's costs and any tax that is due, and who had no good reason to leave it: words on the card that would put a careful reader off (`worry` in `small_deals.json`), more people counting on them, or a loan that costs more than the deal pays.
  - **VAT** comes off what a business pays, where the card says that it takes any. Nobody is judged on a business that would take them past the line.
  - A **loan** is taken both ways: kept all the time, and paid back as fast as its borrower could. What it cost for as long as it was owed counts in how the deal turned out.
  - An **offer** is judged by what it saves on average, by the clue. Losing the deal costs nothing at one end and all that it would have brought at the other. An offer on a deal that is not worth its price is not judged, nor is one on a big deal whose words or survey say that something is wrong, or by somebody who could not pay the asking price. Paying the asking price is a mistake only where the seller seems to be in a hurry, and never for the deal that gets its buyer out of The Grind.
  - A **stranger** is judged by the number of warning signs. Saying yes after a clean check is never held against anybody, and nor is walking away from a single sign.
  - A **repair** or a **letter** is judged by its words. What a true letter would cost after the dream is left out. Nobody is blamed for not paying what they could not spare, or what would have put a dream that they could buy that day out of reach.
  - A **return** that was put off is judged once it is sent or collected, by what the waiting came to.
- **Only moves of their own** count, and only until the last lap is called. Whatever the game does for somebody away, asleep or out of time is left out.
- **Reading the clues** has a count of its own and is no part of the score: hotels, letters, snags in big deals, repairs, and false letters from the Ministry. Buying after a clean survey is never counted. Leaving a good hotel or a repair says nothing about how it was read, so it is not counted either.
- **The lists** have the three best and the three worst, one of each kind, and are never padded. A good choice with bad luck always has a place among the best. No list says what the best answer was. Turning down something that then went wrong is never listed as a mistake.
- **Luck** is what strangers, sellers and news about a business brought, against what they bring on average.
- **A fault in the judge** never stops a table. The game goes on, the log says so once, and nobody has a report from that game.
- **Showing it**: `showChoosing` puts a player's own score, and nothing else, in `result.shown`. It cannot be taken back, and nobody is told who did not.

Over 1,000 games between five kinds of bot at a table of four, the score averages 100 for careful ones, 90 for ordinary ones, which misread a letter one time in three, 85 for those that are careless half the time, 72 for careless ones and 49 for those that say yes to everything.
Luck and the score have nothing to do with each other (a correlation between -0.10 and 0.01). About seven games in ten have eight choices. `go test -tags balance ./internal/game -run TheJudgeKnows -v` measures it.

## A second game
Rematches should not tell the same stories. The server remembers what the table met in its last game, and nothing from before that: problems, letters, companies open to investors and big deals in either ring.
- Decks are shuffled as usual, and then whatever was met last time goes to the bottom. A problem or a letter is drawn from those the table has gone longest without, in this game and then in the last.
- **Other words**: every property and business among the small and big deals of The Grind has three titles and stories, over the same figures, class and clues. Which one it has is drawn as a game starts, apart from the game's dice, and
  lasts for that game. A rematch moves each on to its next, so a table hears all three before one comes back (`wordings.go`). The six share companies keep their words.
- It only changes the order. When nothing else is left, a card comes back, and nothing about what it is worth is different.
- It is never sent to a client, holds only names from the content files, and goes when the room closes.
- Over 150 tables and a rematch at each, with two and four players: no company comes twice in a game (26 and 15% did), a rematch brings back none of the big deals in The Grind (25 and 44% did), 0 and 3% of those in
  The Good Life (24 and 37%), none of the small deals in the same words (19 and 32%), 51 and 31% of the companies (all of them) and 9 and 12% of the problems (23 and 25%). `go test -tags balance ./internal/game -run HowOftenCardsRepeat -v` measures it.

## The start of a turn
A turn opens with at most three pieces of news, the most urgent first: what is told only once, then what changes this turn, then what brought or cost the player something, and last how older choices turned out. The rest is behind
one line ("4 more pieces of news"). Letters from the Ministry and anything to decide are never folded away. Each letter takes the place of one piece of news, and everything to decide takes the place of one between them, but at least one piece of news
always shows. A verdict, an event in the papers that is coming or has just arrived, and a row with another country as it breaks and as it ends, are told on one turn only, so they are always in view, however many there are. Advice waits for a turn with less to read.

## Away from the table
- **Pausing**: anybody may ask, and the game pauses once everybody connected has agreed. Nothing moves and no clock runs until somebody resumes it, which anybody may do, or for 30 minutes at most.
- **Dropping out**: the table waits up to 2 minutes 30 seconds in all, while anybody is there to wait, for a player who loses their connection, then 20 seconds each time they drop again. Time in bed is not counted. Everybody sees
  the wait counting down. After that the server makes their moves, which never spend by choice, until they are back.
- **Going to bed** (`goToBed`): somebody who has to go while others play on. It is dropping out on purpose, so nobody waits for them (`asleep`), and the table is told, once a turn at most. Their place is kept, they are not asked to vote, and coming back is the same. The page
  offers it only while somebody else is there, because a table with nobody at it stops, and closes after ten minutes. Pausing is for when everybody goes.
- **The clock for a turn** is 3 minutes, or 90 seconds with four or more people at the table. Bots do not count.
- **Sitting still** (`still`): somebody who is connected, but lets their clock run out in two turns in a row without pressing anything, is played for at the pace of somebody away. The table is told. Their first press, whatever it is on (`here`), gives them all their
  time back, and `missed` tells them what was done. It only happens while somebody else at the table is moving, so nobody alone with bots is hurried, and a table where everybody has gone quiet waits as it always did. A pause and a vote still ask them, and somebody who then
  loses their connection is waited for like anybody else.
- **Coming back**: `missed` holds the turns taken for them, the offers passed on for them by name, the tax sent for them, their cash before and after, and the three biggest reasons it changed (`reasons`, added up by what each was for). It stays until they next roll.
- **Cash**: `cashMoves` holds the last eight changes to each player's cash, each with its reason. Only that player is sent them. `toward` marks an insurance claim or a forced loan
  that went straight to the cost after it, so the two can be shown as one change.

## What everybody is told
The server sends each player all of themselves, and of anybody else only what is listed in `public.go`. The log is the same for everybody but for these lines:
- **For all**: what somebody buys, sells, builds, grows and wins, and for how much; where they go and where they live; their job and losing it; a baby, a wedding, a hobby; cases in court; a fresh start, with what had to be sold; and whatever moves their name.
- **For their own player alone**: their credit score and what the bank charges them, loans and paying them off, a fixed rate, a remortgage, their pension, insurance and what it pays, and the tax on a sale. So is what came of a letter from the Ministry, a check or a survey, what a stranger turned out to be,
  what a seller would have taken, and who it is that they are seeing, until they marry. Cash and what somebody's things pay are there for all to see, and so are their sums. Their place card shows what comes in by itself of what they spend, since that is the race to leave The Grind. From 90% of the way the server sends a second figure that is higher than it is, so that VAT nobody has sent on does not show, and the card says "90% or more" in place of both. The page says nothing of why a sum has changed, but whoever watches it can come to an opinion: more spent every month may be a loan, insurance or company, a business past the line for VAT that pays as much after a letter as before it has probably not been registered, and a visitor in The Grind can only be a hard month. That is reading the table, and allowed.
- **Of somebody else's card** the others get what it is called, the one figure it is about and what was answered. What it says, what each answer would cost, a stranger's clues and what a seller says are for its player. A letter with the seal, a question about VAT, a hard month and a visitor with a word about a title come to them as `sealed`.
- **A dinner in the sky** is its player's own affair until they accept, and then the table reads that they have gone. Which seat they took is told only if it moved their name.
- **In court**, `lose` is what losing would cost before any cover. Whoever is sued is sent what it would cost them.

## Turn flow
`roll` -> (inner opportunity: `choose`) -> `card` -> next player's `roll`. Every landing produces a card, including payday.
In `card`, `waiting` lists players who still have to respond: the current player, plus holders who could sell. Each may act, then
sends `done`. When `waiting` is empty the turn passes, except that the last turn of the game ends with one more card (`last`). A skipped turn is logged and passed automatically.
Target length: see The race. Every game is won, and none stalls.
