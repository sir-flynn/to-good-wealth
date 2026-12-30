package game

import (
	"fmt"
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

// courtTable is two or more players in The Good Life whose best payday was 400,000, so that the harm is 100,000. The first has the turn.
func courtTable(t *testing.T, players int) (g *Game, p, other *Player) {
	t.Helper()
	g = table(t, players)
	for _, x := range g.state.Players {
		sendOut(x, 1_000_000)
		x.Scale = 400_000
		x.refresh()
		g.becomeKnown(x)
	}
	p = current(g)
	return g, p, after(g, p)
}

// turnTo begins a player's turn, as many turns later as it takes to get there.
func turnTo(g *Game, p *Player) {
	to := g.indexOf(p.ID)
	for {
		g.beginTurn(g.indexOf(g.state.TurnID) + 1)
		g.takeStock(p.ID)
		if g.indexOf(g.state.TurnID) == to {
			return
		}
	}
}

// sued has one player harmed by another and suing them, and leaves the turn with the one who has to answer.
func sued(t *testing.T, g *Game, by, victim *Player) *Suit {
	t.Helper()
	g.wrong(groundWorks, by, victim, nil)
	return suedOver(t, g, by, victim)
}

// suedOver is the same, for harm that has been done already.
func suedOver(t *testing.T, g *Game, by, victim *Player) *Suit {
	t.Helper()
	turnTo(g, victim)
	do(t, g, victim, Action{Type: "sue", Ref: victim.Grounds[0].ID})
	turnTo(g, by)
	s := g.caseToAnswer(by)
	if s == nil {
		t.Fatal("there is no case to answer")
	}
	return s
}

// settleFacts makes a case as sure as cases get, for either side.
func settleFacts(g *Game, id string, helps bool) {
	f := g.court.facts[id]
	f.everybody.helps, f.victim.helps, f.defendant.helps = helps, helps, helps
	g.court.facts[id] = f
}

// decide has the judge find one way, whatever the chance was.
func decide(g *Game, won bool) {
	for seed := uint64(0); ; seed++ {
		rng := rand.New(rand.NewPCG(seed, 5))
		if n := rng.IntN(100); won && n < leastChance || !won && n >= mostChance {
			g.rng = rand.New(rand.NewPCG(seed, 5))
			return
		}
	}
}

func lastSuit(g *Game) Suit { return g.state.Suits[len(g.state.Suits)-1] }

func TestAWrongIsARealLossAndGrounds(t *testing.T) {
	g, p, other := courtTable(t, 2)
	p.Scale *= 2 // the harm goes by the smaller of the two
	g.addAsset(other, &Card{Kind: kindProperty, Class: "flat", Title: "A flat", Price: 1})
	flat := other.Holdings[0]
	g.told.newMove()
	g.wrong(groundWorks, p, other, &flat)
	equal(t, "cash", other.Cash, 900_000)
	equal(t, "why", strings.Contains(other.CashMoves[len(other.CashMoves)-1].Why, p.Name), true)
	told(t, g, Happening{Kind: saysHarmed, PlayerID: p.ID, OtherID: other.ID, HoldingID: flat.ID, Plot: at(0), Class: "flat", Amount: 100_000, Result: groundWorks, Shot: shotAll})
	gr := other.Grounds[0]
	if gr.ByID != p.ID || gr.Kind != groundWorks || gr.Left != groundTurns || gr.Seen == "" || !strings.Contains(gr.What, p.Name) || !gr.Waits {
		t.Fatalf("grounds: %+v", gr)
	}
	equal(t, "fee", gr.Fee, 25_000)
	equal(t, "to win", gr.Win, 325_000)
	equal(t, "to lose", gr.Lose, 25_000)

	other.Cash = 40_500
	g.court.harmed = map[pair]int{}
	g.wrong(groundStaff, p, other, nil)
	equal(t, "never more than they have", other.Cash, 500)
	g.court.harmed = map[pair]int{}
	g.wrong(groundStaff, p, other, nil)
	equal(t, "nothing lost, no grounds", len(other.Grounds), 2)
	g.court.harmed = map[pair]int{}
	g.wrong(groundUnpaid, p, other, nil)
	equal(t, "what never came is not taken", other.Cash, 500)
	equal(t, "but is owed", other.Grounds[2].Harm, 100_000)
}

func TestNobodyIsWrongedInTheGrindExceptByNotBeingPaid(t *testing.T) {
	g, p, other := courtTable(t, 2)
	other.Ring, other.Scale, other.Cash = ringInner, 0, 5_000
	other.refresh()
	g.wrong(groundWorks, p, other, nil)
	g.wrong(groundUnpaid, other, p, nil)
	g.wrong("nonsense", p, other, nil)
	g.wrong(groundUnpaid, p, nil, nil)
	g.wrong(groundUnpaid, p, p, nil)
	equal(t, "nothing", len(other.Grounds)+len(p.Grounds), 0)
	g.wrong(groundUnpaid, p, other, nil)
	equal(t, "goes by the least payday out there", other.Grounds[0].Harm, leastScale/harmShare)
	for range 5 {
		turnTo(g, other)
		refused(t, g.Apply(other.ID, Action{Type: "sue", Ref: other.Grounds[0].ID}))
		g.passGrounds(other)
	}
	equal(t, "and waits", other.Grounds[0].Left, groundTurns)
	sendOut(other, 50_000)
	turnTo(g, other)
	do(t, g, other, Action{Type: "sue", Ref: other.Grounds[0].ID})
}

func TestAnsweringACase(t *testing.T) {
	for _, c := range []struct {
		option              int
		result              string
		paid, name, namesTo int
	}{
		{pleadSettle, endSettled, 150_000, 0, 0},
		{pleadSorry, endSorry, 100_000, -1, 1},
		{pleadSilent, endSettled, 150_000, 0, 0},
	} {
		t.Run(fmt.Sprint(c.option), func(t *testing.T) {
			g, p, other := courtTable(t, 2)
			winDream(g, p)
			winDream(g, other)
			s := sued(t, g, p, other)
			equal(t, "the fee is paid", other.Cash, 1_000_000-100_000-25_000)
			equal(t, "settle", s.Settle, 150_000)
			equal(t, "sorry", s.Sorry, 100_000)
			equal(t, "costs", s.Costs, 25_000)
			equal(t, "lose", s.Lose, 325_000)
			refused(t, g.Apply(p.ID, Action{Type: "roll", Dice: 2}))
			refused(t, g.Apply(p.ID, Action{Type: "plead", Ref: "case-99", Option: 0}))
			refused(t, g.Apply(p.ID, Action{Type: "plead", Ref: s.ID, Option: 3}))
			refused(t, g.Apply(p.ID, Action{Type: "plead", Ref: s.ID, Option: -2}))
			do(t, g, p, Action{Type: "plead", Ref: s.ID, Option: c.option})
			over := lastSuit(g)
			equal(t, "phase", over.Phase, suitOver)
			equal(t, "result", over.Outcome.Result, c.result)
			equal(t, "paid", over.Outcome.Paid, c.paid)
			equal(t, "cash", p.Cash, 1_000_000-c.paid)
			equal(t, "the fee comes back", other.Cash, 900_000+c.paid)
			equal(t, "name", p.Fame.Reputation, startReputation+c.name)
			equal(t, "their name", other.Fame.Reputation, startReputation+c.namesTo)
			equal(t, "nothing left in anybody's file", g.Mine(p.ID) == nil && g.Mine(other.ID) == nil, true)
			refused(t, g.Apply(p.ID, Action{Type: "plead", Ref: s.ID, Option: c.option}))
			do(t, g, p, Action{Type: "roll", Dice: 2})
		})
	}
}

func TestAHearing(t *testing.T) {
	for _, won := range []bool{true, false} {
		t.Run(fmt.Sprint(won), func(t *testing.T) {
			g, p, other := courtTable(t, 2)
			winDream(g, p)
			winDream(g, other)
			s := sued(t, g, p, other)
			do(t, g, p, Action{Type: "plead", Ref: s.ID, Option: pleadFight})
			equal(t, "costs", p.Cash, 975_000)
			settleFacts(g, s.ID, won)
			decide(g, won)
			g.told.newMove()
			turnTo(g, other)
			out := lastSuit(g).Outcome
			equal(t, "facts shown", len(out.Facts), 3)
			told := latest(t, g)
			if won {
				equal(t, "chance", out.Chance, mostChance)
				equal(t, "result", out.Result, endWon)
				equal(t, "paid", out.Paid, 325_000)
				equal(t, "who lost", p.Cash, 1_000_000-350_000)
				equal(t, "who won", other.Cash, 1_000_000-100_000-25_000+325_000)
				equal(t, "names", fmt.Sprint(p.Fame.Reputation, other.Fame.Reputation), fmt.Sprint(startReputation-3, startReputation+2))
				equal(t, "told", fmt.Sprint(told.Kind, told.Amount, told.Result), fmt.Sprint(saysSuitHeard, 325_000, endWon))
			} else {
				equal(t, "chance", out.Chance, leastChance)
				equal(t, "result", out.Result, endLost)
				equal(t, "paid", out.Paid, -25_000)
				equal(t, "who was sued", p.Cash, 1_000_000)
				equal(t, "who sued", other.Cash, 1_000_000-100_000-25_000-25_000)
				equal(t, "names", fmt.Sprint(p.Fame.Reputation, other.Fame.Reputation), fmt.Sprint(startReputation+3, startReputation-3))
				equal(t, "told", fmt.Sprint(told.Kind, told.Amount, told.Result), fmt.Sprint(saysSuitHeard, 25_000, endLost))
			}
			if strings.ContainsAny(out.Line, "{}") {
				t.Errorf("a name is missing: %q", out.Line)
			}
		})
	}
}

func TestTheChanceIsTheFactsAndTheNames(t *testing.T) {
	yes, no := drawn{helps: true}, drawn{}
	for _, c := range []struct {
		facts   caseFacts
		witness int
		want    int
	}{
		{caseFacts{no, no, no}, 0, 10}, {caseFacts{yes, no, no}, 0, 30}, {caseFacts{no, yes, no}, 0, 35}, {caseFacts{no, no, yes}, 0, 45},
		{caseFacts{yes, yes, yes}, 0, 90}, {caseFacts{yes, no, no}, 10, 40}, {caseFacts{yes, no, no}, -10, 20},
		{caseFacts{yes, yes, yes}, 10, 90}, {caseFacts{no, no, no}, -10, 10},
	} {
		equal(t, fmt.Sprintf("%+v", c), c.facts.chance(c.witness), c.want)
	}
	named := func(name string) *Player { return &Player{Standing: &Standing{Name: name}} }
	for _, c := range []struct {
		from, to string
		want     int
	}{
		{nameKnown, nameKnown, 0}, {nameTrusted, nameKnown, 10}, {nameKnown, nameTrusted, -10}, {nameTrusted, nameTrusted, 0},
		{nameDoubted, nameKnown, -10}, {nameKnown, nameDoubted, 10}, {nameDoubted, nameDoubted, 0}, {nameTrusted, nameDoubted, 10},
	} {
		equal(t, c.from+" against "+c.to, witness(named(c.from), named(c.to)), c.want)
	}
	equal(t, "before anybody has a name", witness(&Player{}, &Player{}), 0)
}

func TestWhoeverKeepsRecordsHasRecords(t *testing.T) {
	for kind, prepare := range map[string]func(*deeds){
		groundWorks:  func(d *deeds) { d.insuredHome = true },
		groundStay:   func(d *deeds) { d.insuredHome = true },
		groundStaff:  func(d *deeds) { d.insuredFirm = true },
		groundUnpaid: func(d *deeds) { d.saved = savedPaydays },
	} {
		g, p, _ := courtTable(t, 2)
		count := func() (seen, victim, theirs int) {
			for range 4_000 {
				f := g.drawFacts(kind, p)
				if f.everybody.helps {
					seen++
				}
				if f.victim.helps {
					victim++
				}
				if f.defendant.helps {
					theirs++
				}
			}
			return seen / 40, victim / 40, theirs / 40
		}
		near := func(what string, got, want int) {
			t.Helper()
			if got < want-4 || got > want+4 {
				t.Errorf("%s, %s: %d%%, want about %d%%", kind, what, got, want)
			}
		}
		seen, victim, theirs := count()
		near("seen", seen, factHelps)
		near("victim", victim, factHelps)
		near("defendant", theirs, factHelps)
		prepare(&p.deeds)
		seen, victim, theirs = count()
		near("seen, prepared", seen, factHelps)
		near("victim, prepared", victim, factHelps)
		near("defendant, prepared", theirs, factHelpsLess)
	}
}

func TestLettingItGo(t *testing.T) {
	g, p, other := courtTable(t, 2)
	winDream(g, other)
	g.wrong(groundWorks, p, other, nil)
	id := other.Grounds[0].ID
	refused(t, g.Apply(p.ID, Action{Type: "forgive", Ref: id})) // it is not theirs
	refused(t, g.forgive(other, id))                            // it is not their turn
	turnTo(g, other)
	refused(t, g.Apply(other.ID, Action{Type: "sue", Ref: "case-77"}))
	do(t, g, other, Action{Type: "forgive", Ref: id})
	equal(t, "name", other.Fame.Reputation, startReputation+1)
	equal(t, "closed", len(other.Grounds), 0)
	equal(t, "and the file with it", g.Mine(other.ID) == nil && len(g.court.facts) == 0, true)
	refused(t, g.Apply(other.ID, Action{Type: "forgive", Ref: id}))
}

func TestGroundsLastThreeTurns(t *testing.T) {
	g, p, other := courtTable(t, 2)
	g.wrong(groundWorks, p, other, nil)
	for left := groundTurns; left > 0; left-- {
		turnTo(g, other)
		equal(t, "left", other.Grounds[0].Left, left)
		do(t, g, other, Action{Type: "roll", Dice: 2})
	}
	equal(t, "gone", len(other.Grounds), 0)
	equal(t, "file", g.Mine(other.ID) == nil, true)
}

func TestOnlyOneThingIsAskedATurn(t *testing.T) {
	g, p, other := courtTable(t, 3)
	third := after(g, other)
	g.wrong(groundWorks, p, other, nil)
	g.wrong(groundWorks, third, other, nil)
	turnTo(g, other)
	equal(t, "the oldest first", fmt.Sprint(other.Grounds[0].Waits, other.Grounds[1].Waits), "false true")
	second := other.Grounds[1].ID
	do(t, g, other, Action{Type: "forgive", Ref: other.Grounds[0].ID})
	refused(t, g.Apply(other.ID, Action{Type: "sue", Ref: second}))
	do(t, g, other, Action{Type: "roll", Dice: 2})
	equal(t, "its clock stood still", other.Grounds[0].Left, groundTurns)

	other.Gifts = []Gift{{ID: "gift-1", FromID: p.ID, Kind: "garden"}}
	turnTo(g, other)
	equal(t, "a gift comes first", other.Grounds[0].Waits, true)
	other.Gifts[0].Answered = "kept"
	turnTo(g, other)
	equal(t, "then this", other.Grounds[0].Waits, false)

	g.wrong(groundWorks, other, p, nil)
	turnTo(g, p)
	do(t, g, p, Action{Type: "sue", Ref: p.Grounds[0].ID})
	turnTo(g, other)
	equal(t, "a case to answer comes before everything", other.Grounds[0].Waits, true)
}

func TestNoPilingOnAndNoRepeats(t *testing.T) {
	g, p, other := courtTable(t, 3)
	third := after(g, other)
	g.wrong(groundWorks, p, other, nil)
	g.wrong(groundStaff, p, other, nil)
	equal(t, "once in three rounds", len(other.Grounds), 1)
	equal(t, "and the answer is not to be offered", g.mayHarm(groundStaff, p, other), false)
	g.wrong(groundWorks, p, third, nil)
	turnTo(g, other)
	id := other.Grounds[0].ID
	do(t, g, other, Action{Type: "sue", Ref: id})
	refused(t, g.Apply(other.ID, Action{Type: "sue", Ref: id}))
	turnTo(g, third)
	equal(t, "one case at a time", third.Grounds[0].Waits, true)
	refused(t, g.Apply(third.ID, Action{Type: "sue", Ref: third.Grounds[0].ID}))
	turnTo(g, p)
	do(t, g, p, Action{Type: "plead", Ref: id, Option: pleadSettle})
	for range restRounds {
		turnTo(g, third)
		equal(t, "then two rounds of peace", third.Grounds[0].Waits, true)
		g.passGrounds(third)
	}
	turnTo(g, third)
	equal(t, "with the clock standing still", third.Grounds[0].Left, groundTurns)
	do(t, g, third, Action{Type: "sue", Ref: third.Grounds[0].ID})
	equal(t, "by now they could be harmed again", g.mayHarm(groundWorks, p, other), true)
}

func TestTheCourtTakesOnlySoMuch(t *testing.T) {
	g, p, other := courtTable(t, 2)
	winDream(g, p)
	winDream(g, other)
	p.Cash = 5_000_000
	g.court.taken[p.ID] = 2*p.Scale - 120_000
	s := sued(t, g, p, other)
	equal(t, "settle", s.Settle, 120_000)
	equal(t, "sorry", s.Sorry, 100_000)
	equal(t, "to lose", s.Lose+s.Costs, 120_000)
	do(t, g, p, Action{Type: "plead", Ref: s.ID, Option: pleadSettle})
	cash, theirs := p.Cash, other.Cash
	g.court.harmed = map[pair]int{}
	g.wrong(groundWorks, p, other, nil)
	equal(t, "after that they pay for the harm", p.Cash, cash-100_000)
	equal(t, "at once", other.Cash, theirs)
	equal(t, "and it is closed", len(other.Grounds), 0)

	g, p, other = courtTable(t, 2)
	winDream(g, p)
	winDream(g, other)
	g.court.shamed[p.ID] = mostShamed - 2
	s = sued(t, g, p, other)
	do(t, g, p, Action{Type: "plead", Ref: s.ID, Option: pleadFight})
	settleFacts(g, s.ID, true)
	decide(g, true)
	turnTo(g, other)
	equal(t, "nine points at most", p.Fame.Reputation, startReputation-2)
	equal(t, "and it says so", lastSuit(g).Outcome.Changes[0], NameChange{p.ID, -2})
	equal(t, "enough", g.courtDone(p, 1_000), true)
}

// Whoever wins has back what they paid the court, and the other side pays no more than the court may take.
func TestWhoeverWinsIsNeverOutOfPocket(t *testing.T) {
	for _, c := range []struct{ room, fee, costs int }{{0, 0, 0}, {10_000, 10_000, 0}, {30_000, 25_000, 5_000}, {60_000, 25_000, 25_000}} {
		t.Run(fmt.Sprint(c.room), func(t *testing.T) {
			g, p, other := courtTable(t, 2)
			g.court.taken[other.ID] = mostTaken*other.Scale - c.room
			g.wrong(groundWorks, p, other, nil)
			equal(t, "fee", other.Grounds[0].Fee, c.fee)
			equal(t, "to lose", other.Grounds[0].Lose, c.costs)
			s := suedOver(t, g, p, other)
			do(t, g, p, Action{Type: "plead", Ref: s.ID, Option: pleadFight})
			settleFacts(g, s.ID, false)
			decide(g, false)
			turnTo(g, other)
			out := lastSuit(g).Outcome
			equal(t, "who was sued", p.Cash, 1_000_000)
			equal(t, "who sued", other.Cash, 1_000_000-100_000-c.fee-c.costs)
			equal(t, "paid", out.Paid, -c.costs)
			equal(t, "said", strings.Contains(out.Line, "The court itself"), c.costs < 25_000)
			equal(t, "taken", fmt.Sprint(g.court.taken[p.ID], g.courtRoom(other)), fmt.Sprint(0, c.room-c.fee-c.costs))
		})
	}

	// Whoever was sued lost so much in another case meanwhile that they cannot be made to pay even the fee.
	g, p, other := courtTable(t, 2)
	s := sued(t, g, p, other)
	g.court.taken[p.ID] = mostTaken*p.Scale - 30_000
	g.takeStock(p.ID)
	do(t, g, p, Action{Type: "plead", Ref: s.ID, Option: pleadFight})
	settleFacts(g, s.ID, true)
	decide(g, true)
	turnTo(g, other)
	equal(t, "won", lastSuit(g).Outcome.Paid, 5_000)
	equal(t, "and the fee is back", other.Cash, 900_000)
	equal(t, "taken", fmt.Sprint(g.courtRoom(p), g.court.taken[other.ID]), "0 0")
}

func TestAFeeCountsOnlyWhileTheCourtHasIt(t *testing.T) {
	for _, option := range []int{pleadSettle, pleadSorry} {
		g, p, other := courtTable(t, 2)
		s := sued(t, g, p, other)
		equal(t, "while the case is open", g.court.taken[other.ID], 25_000)
		do(t, g, p, Action{Type: "plead", Ref: s.ID, Option: option})
		equal(t, "given back", g.court.taken[other.ID], 0)
	}
	g, p, other := courtTable(t, 3)
	sued(t, g, p, other)
	g.RemovePlayer(p.ID)
	equal(t, "given back when they leave", g.court.taken[other.ID], 0)
}

// Grounds that somebody already held when the court had taken all it may are paid off too, once the one who did it is here.
func TestOldGroundsArePaidOffOnceTheCourtHasTakenItsMost(t *testing.T) {
	g, p, other := courtTable(t, 2)
	g.wrong(groundWorks, p, other, nil)
	g.court.shamed[p.ID] = mostShamed
	g.SetConnected(p.ID, false)
	must(t, g.PlayFor(p.ID))
	p.Cash = 1_000_000 // whatever they landed on
	turnTo(g, other)
	equal(t, "not while they are away", len(other.Grounds), 1)
	g.SetConnected(p.ID, true)
	turnTo(g, other)
	equal(t, "closed", len(other.Grounds), 0)
	equal(t, "made good", fmt.Sprint(p.Cash, other.Cash), fmt.Sprint(900_000, 1_000_000))
}

func TestNobodyInTheGrindIsPaidGoodLifeMoney(t *testing.T) {
	g, p, other := courtTable(t, 2)
	other.Ring, other.Scale, other.Cash = ringInner, 0, 500
	other.refresh()
	g.court.shamed[p.ID] = mostShamed
	g.wrong(groundUnpaid, p, other, nil)
	turnTo(g, other)
	equal(t, "nothing yet", other.Cash, 500)
	equal(t, "but it is kept for them", len(other.Grounds), 1)
	sendOut(other, 50_000)
	turnTo(g, other)
	equal(t, "made good once they are here", other.Cash, 50_000+leastScale/harmShare)
	equal(t, "and closed", len(other.Grounds)+len(g.court.facts), 0)
}

func TestWhatCashDoesNotCoverComesOutOfTheNextPayday(t *testing.T) {
	g, p, other := courtTable(t, 2)
	s := sued(t, g, p, other)
	p.Cash = 30_000
	theirs := other.Cash
	do(t, g, p, Action{Type: "plead", Ref: s.ID, Option: pleadSettle})
	equal(t, "cash", p.Cash, 0)
	equal(t, "owing", p.Owing, 120_000)
	equal(t, "they get what there is", other.Cash, theirs+s.Fee+30_000)
	equal(t, "and are told", strings.Contains(lastSuit(g).Outcome.Line, "£120,000"), true)
	g.outerPayday(p)
	equal(t, "the whole of one payday", p.Cash, 0)
	equal(t, "is not enough", p.Owing, 20_000)
	g.outerPayday(p)
	equal(t, "and part of the next", p.Cash, 80_000)
	equal(t, "to them", other.Cash, theirs+s.Fee+150_000)
	equal(t, "clear", p.Owing, 0)

	// Costs that were owed to the court, and then won back.
	g, p, other = courtTable(t, 2)
	s = sued(t, g, p, other)
	p.Cash = 5_000
	do(t, g, p, Action{Type: "plead", Ref: s.ID, Option: pleadFight})
	equal(t, "owing", p.Owing, 20_000)
	decide(g, false)
	settleFacts(g, s.ID, false)
	turnTo(g, other)
	equal(t, "won back", p.Cash-p.Owing, 5_000)
}

func TestPaidUpCoverHalvesOneAward(t *testing.T) {
	g, p, other := courtTable(t, 2)
	p.Cover = true
	g.wrong(groundWorks, p, other, nil)
	equal(t, "to win", other.Grounds[0].Win, 162_500)
	turnTo(g, other)
	do(t, g, other, Action{Type: "sue", Ref: other.Grounds[0].ID})
	turnTo(g, p)
	s := g.caseToAnswer(p)
	equal(t, "to lose", s.Lose, 162_500)
	equal(t, "settling is not an award", s.Settle, 150_000)
	do(t, g, p, Action{Type: "plead", Ref: s.ID, Option: pleadFight})
	settleFacts(g, s.ID, true)
	decide(g, true)
	turnTo(g, other)
	equal(t, "paid", lastSuit(g).Outcome.Paid, 162_500)
	equal(t, "used", p.Cover, false)
	equal(t, "said", strings.Contains(lastSuit(g).Outcome.Line, "cover"), true)
}

func TestSomebodyAwayIsNotSued(t *testing.T) {
	g, p, other := courtTable(t, 2)
	g.wrong(groundWorks, p, other, nil)
	missATurn := func() {
		g.SetConnected(p.ID, false)
		turnTo(g, p)
		must(t, g.PlayFor(p.ID))
	}
	missATurn()
	turnTo(g, other)
	refused(t, g.Apply(other.ID, Action{Type: "sue", Ref: other.Grounds[0].ID}))
	do(t, g, other, Action{Type: "roll", Dice: 2})
	equal(t, "the clock stops", other.Grounds[0].Left, groundTurns)
	g.SetConnected(p.ID, true)
	turnTo(g, other)
	g.SetConnected(other.ID, false)
	must(t, g.PlayFor(other.ID))
	equal(t, "nor does it run for somebody who is away", other.Grounds[0].Left, groundTurns)
}

// Dropping out for a moment as somebody else's turn begins used to put a case off for ever.
func TestAMomentsSilenceKeepsNobodyOutOfCourt(t *testing.T) {
	g, p, other := courtTable(t, 2)
	g.wrong(groundWorks, p, other, nil)
	g.SetConnected(p.ID, false)
	turnTo(g, other)
	g.SetConnected(p.ID, true)
	equal(t, "asked", other.Grounds[0].Waits, false)
	g.SetConnected(p.ID, false)
	do(t, g, other, Action{Type: "sue", Ref: other.Grounds[0].ID})
	equal(t, "in court", len(g.state.Suits), 1)
}

func TestCoverIsKeptWhereItWouldNotHelp(t *testing.T) {
	for room, used := range map[int]bool{50_000: false, 800_000: true} {
		g, p, other := courtTable(t, 2)
		sued(t, g, p, other)
		s := &g.state.Suits[0]
		p.Cover = true
		g.court.taken[p.ID] = mostTaken*p.Scale - room
		g.priceSuit(s)
		equal(t, "helps", g.coverHelps(s), used)
	}
}

func TestANameThatLooksLikeATemplate(t *testing.T) {
	g, p, other := courtTable(t, 2)
	sued(t, g, p, other)
	p.Name = "{from}"
	g.endSuit(&g.state.Suits[0], SuitOutcome{Result: endWon, Changes: []NameChange{}, Line: "{to} loses."}, " The cover that {from} had paid up has gone.")
	equal(t, "told", lastSuit(g).Outcome.Line, "{from} loses. The cover that {from} had paid up has gone.")
}

func TestACaseIsSettledForSomebodyWhoIsAway(t *testing.T) {
	g, p, other := courtTable(t, 2)
	s := sued(t, g, p, other)
	g.SetConnected(p.ID, false)
	must(t, g.PlayFor(p.ID))
	equal(t, "settled", lastSuit(g).Outcome.Result, endSettled)
	equal(t, "for", lastSuit(g).Outcome.Paid, s.Settle)
	equal(t, "still their turn", g.state.Phase, phaseRoll)
	must(t, g.PlayFor(p.ID))
	g.SetConnected(p.ID, true)
	if m := p.Missed; m == nil || len(m.Settled) != 1 || m.Settled[0] != other.Name || m.Turns != 1 {
		t.Fatalf("missed: %+v", m)
	}
}

func TestLeavingTheTableEndsACase(t *testing.T) {
	g, p, other := courtTable(t, 3)
	third := after(g, other)
	g.wrong(groundWorks, p, third, nil)
	sued(t, g, p, other)
	before := other.Cash
	g.RemovePlayer(p.ID)
	equal(t, "the fee comes back", other.Cash, before+25_000)
	equal(t, "nothing is left of it", len(g.state.Suits)+len(third.Grounds)+len(g.court.facts), 0)
	equal(t, "for anybody", g.Mine(other.ID) == nil && g.Mine(third.ID) == nil, true)
	checkInvariants(t, g)

	g, p, other = courtTable(t, 3)
	s := sued(t, g, p, other)
	p.Cash = 10_000
	do(t, g, p, Action{Type: "plead", Ref: s.ID, Option: pleadFight})
	g.RemovePlayer(other.ID)
	equal(t, "costs that were paid come back", p.Cash, 10_000)
	equal(t, "and the rest is forgotten", p.Owing, 0)
	equal(t, "taken", g.court.taken[p.ID], 0)
	checkInvariants(t, g)
}

// The round that the table is told is the last for a lawsuit has to be one in which the court still takes it.
func TestTheLastRoundToSueIsTheOneThatIsSaid(t *testing.T) {
	g, p, other := courtTable(t, 2)
	g.wrong(groundWorks, p, other, nil)
	g.state.Closing = &Closing{Left: lastCases + 2, Total: 11}
	g.closeRound()
	equal(t, "said", strings.Contains(g.state.Log[len(g.state.Log)-1].Text, "last round in which anybody can start a lawsuit"), true)
	turnTo(g, other)
	do(t, g, other, Action{Type: "sue", Ref: other.Grounds[0].ID})
}

func TestTheCourtAtTheEndOfTheGame(t *testing.T) {
	g, p, other := courtTable(t, 2)
	g.wrong(groundWorks, p, other, nil)
	g.state.Closing = &Closing{Left: lastCases}
	turnTo(g, other)
	equal(t, "no new cases", other.Grounds[0].Waits, true)
	refused(t, g.Apply(other.ID, Action{Type: "sue", Ref: other.Grounds[0].ID}))

	g, p, other = courtTable(t, 2)
	winDream(g, p)
	winDream(g, other)
	s := sued(t, g, p, other)
	g.state.Closing = &Closing{Left: 1}
	settleFacts(g, s.ID, false)
	decide(g, false)
	g.finish()
	out := lastSuit(g).Outcome
	equal(t, "heard, though never answered", out.Result, endLost)
	equal(t, "with no costs", out.Paid, 0)
	equal(t, "and counted", g.state.Scores[0].Reputation, startReputation+3)
}

func TestANameIsRememberedUntilSomebodyIsKnown(t *testing.T) {
	g, p, other := courtTable(t, 2)
	s := sued(t, g, p, other)
	do(t, g, p, Action{Type: "plead", Ref: s.ID, Option: pleadSorry})
	equal(t, "said", len(lastSuit(g).Outcome.Changes), 2)
	winDream(g, p)
	winDream(g, other)
	equal(t, "names", fmt.Sprint(p.Fame.Reputation, other.Fame.Reputation), fmt.Sprint(startReputation-1, startReputation+1))
	p.Fame.Reputation = hardToImprove
	equal(t, "halved from 80", g.changeName(p, 3), 2)
}

func TestARunDownHotel(t *testing.T) {
	g, p, other := courtTable(t, 2)
	pos := spaceOf(g.state.Outer, kindVenture)
	g.holdStake(other, pos)
	p.Pos = pos
	g.landVenture(p, &g.state.Outer[pos])
	equal(t, "a sound one harms nobody", len(p.Grounds), 0)
	other.Holdings[0].RunDown = true
	fee := g.state.Outer[pos].Price / 10
	before := p.Cash
	g.landVenture(p, &g.state.Outer[pos])
	equal(t, "grounds", p.Grounds[0].Kind, groundStay)
	equal(t, "the bill and the suitcase", p.Cash, before-fee-p.Grounds[0].Harm)
	equal(t, "said", strings.Contains(g.state.Card.Body, pounds(p.Grounds[0].Harm)), true)
	h := g.state.Happenings[len(g.state.Happenings)-2]
	equal(t, "told", fmt.Sprint(h.Kind, h.Result, number(h.Space)), fmt.Sprint(saysHarmed, groundStay, pos))
}

func TestMakingPeace(t *testing.T) {
	g, p, other := courtTable(t, 2)
	g.wrong(groundWorks, p, other, nil)
	g.makePeace(p, other, 3)
	equal(t, "closed", len(other.Grounds)+len(g.court.facts), 0)
	g.court.harmed = map[pair]int{}
	g.wrong(groundWorks, p, other, nil)
	turnTo(g, other)
	equal(t, "and no new case for a while", other.Grounds[0].Waits, true)
	for range 3 {
		turnTo(g, other)
	}
	equal(t, "then as before", other.Grounds[0].Waits, false)
}

func TestARematchForgetsTheCourt(t *testing.T) {
	g, p, other := courtTable(t, 2)
	g.wrong(groundWorks, p, other, nil)
	g.openLobby()
	equal(t, "nothing kept", len(g.court.facts)+len(g.court.harmed), 0)
	equal(t, "but the numbers go on", g.court.last, 1)
}

func TestTheBoardAndTheLogKeepSecrets(t *testing.T) {
	g, p, other := courtTable(t, 3)
	s := sued(t, g, p, other)
	facts := g.court.facts[s.ID]
	equal(t, "one side's", g.Mine(other.ID).Evidence[s.ID], facts.victim.text)
	equal(t, "the other's", g.Mine(p.ID).Evidence[s.ID], facts.defendant.text)
	equal(t, "nobody else's", g.Mine(after(g, other).ID) == nil, true)
	do(t, g, p, Action{Type: "plead", Ref: s.ID, Option: pleadFight})
	if state := snapshot(t, g); strings.Contains(state, facts.victim.text) || strings.Contains(state, facts.defendant.text) || !strings.Contains(state, facts.everybody.text) {
		t.Fatal("the state says too much, or too little")
	}
}

func TestBotsUseTheCourt(t *testing.T) {
	g, p, other := courtTable(t, 2)
	g.wrong(groundWorks, p, other, nil)
	id := other.Grounds[0].ID
	turnTo(g, other)
	settleFacts(g, id, true)
	sues, lets := 0, 0
	for range 300 {
		if a := g.BotAction(other.ID); a.Type == "sue" {
			sues++
		} else if a.Type == "forgive" {
			lets++
		}
	}
	equal(t, "always decides", sues+lets, 300)
	if sues < 230 {
		t.Errorf("with everything on its side it sued %d times in 300", sues)
	}
	settleFacts(g, id, false)
	sues = 0
	for range 300 {
		if g.BotAction(other.ID).Type == "sue" {
			sues++
		}
	}
	if sues > 200 {
		t.Errorf("with nothing on its side it sued %d times in 300", sues)
	}
	other.Cash = 10_000
	if a, ok := g.botCourt(other); ok {
		t.Errorf("it cannot pay the fee, and has time: %+v", a)
	}
	other.Grounds[0].Left = 1
	a, _ := g.botCourt(other)
	equal(t, "on the last day it lets go", a.Type, "forgive")

	other.Cash = 1_000_000
	do(t, g, other, Action{Type: "sue", Ref: id})
	turnTo(g, p)
	plea := g.BotAction(p.ID)
	equal(t, "answers first", plea.Type, "plead")
	settleFacts(g, id, false)
	fights := 0
	for range 300 {
		if g.BotAction(p.ID).Option == pleadFight {
			fights++
		}
	}
	settleFacts(g, id, true)
	fightsAgainst := 0
	for range 300 {
		if g.BotAction(p.ID).Option == pleadFight {
			fightsAgainst++
		}
	}
	if fights <= fightsAgainst {
		t.Errorf("it fought %d times in 300 with the facts, and %d against them", fights, fightsAgainst)
	}
}

func TestTheCourtHasAllItsWords(t *testing.T) {
	c := content().court
	words := func(line string) int { return len(strings.Fields(line)) }
	for kind, e := range c.Evidence {
		equal(t, "descriptions of "+kind, len(c.Grounds[kind]), 2)
		for _, what := range c.Grounds[kind] {
			if !strings.HasPrefix(what, "{name} ") || words(what) > 35 {
				t.Errorf("%q does not begin with who did it, or is too long", what)
			}
		}
		for _, lines := range [][]string{e.Everybody.Victim, e.Everybody.Defendant, e.Victim.Victim, e.Victim.Defendant, e.Defendant.Victim, e.Defendant.Defendant} {
			equal(t, "wordings for "+kind, len(lines), 3)
			for _, line := range lines {
				if words(line) > 18 {
					t.Errorf("%q is too long to weigh up", line)
				}
			}
		}
	}
	equal(t, "kinds", len(c.Evidence), 4)
	equal(t, "said by the court", len(slices.Concat(c.Won, c.Lost, c.Settled, c.Sorry, c.Silent)), 22)
}
