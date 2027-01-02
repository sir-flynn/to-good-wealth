package game

import (
	"math"
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

// oneChoice is the only choice that has been judged of a player.
func oneChoice(t *testing.T, p *Player) judged {
	t.Helper()
	if len(p.chose.judged) != 1 {
		t.Fatalf("%d choices were judged, want 1: %+v", len(p.chose.judged), p.chose.judged)
	}
	return p.chose.judged[0]
}

func near(t *testing.T, what string, got, want, give float64) {
	t.Helper()
	if math.Abs(got-want) > give {
		t.Errorf("%s: %.3f, want %.3f", what, got, want)
	}
}

// stranger puts Biscuit Coin on the table for 850, with this many warning signs, whatever it really is.
func stranger(t *testing.T, signs int) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	p.Salary = 3_050
	p.refresh()
	a := &Approach{Fee: 50, Pays: 1_270, Clues: []Clue{}}
	truth := approachTruth{kind: approachPaid, back: 1_270, signs: []Sign{}}
	for i, c := range content().approach.Clues {
		text := c.Plain[0]
		if i < signs {
			text = c.Odd[0].Text
			truth.signs = append(truth.signs, Sign{Key: c.Key, Text: text})
		}
		a.Clues = append(a.Clues, Clue{Key: c.Key, Text: text})
	}
	g.truth = truth
	g.show(p, Card{Kind: kindApproach, Title: "Biscuit Coin", Cost: 850, Approach: a})
	return g, p
}

// small puts one of the small deals on the table, with a seller whose words suggest this mood.
func small(t *testing.T, title, mood string, cash int) (*Game, *Player, *Card) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	p.Cash = cash
	all := slices.Concat(content().small, content().big)
	g.show(p, all[slices.IndexFunc(all, func(d deal) bool { return d.Title == title })].card())
	card := g.state.Card
	card.Seller = content().haggling.Clues[slices.IndexFunc(content().haggling.Clues, func(c sellerClue) bool { return c.Mood == mood })].Body
	return g, p, card
}

// The examples that were worked out by hand when the score was designed.
func TestAStrangerIsJudgedByTheClues(t *testing.T) {
	for _, tc := range []struct {
		name    string
		signs   int
		moves   []string
		lost    float64
		give    float64
		mark    string
		because string
	}{
		{"two signs, yes", 2, []string{"buy"}, 1, 0, markPoor, "You said yes without a check."},
		{"two signs, checked", 2, []string{"check", "done"}, 0, 0.35, "", ""},
		{"four signs, yes", 4, []string{"buy"}, 1, 0, markPoor, "You said yes without a check."},
		{"four signs, no", 4, []string{"done"}, 0, 0, markGood, "You turned it down."},
		{"no signs, yes", 0, []string{"buy"}, 0, 0, markGood, "You said yes without a check."},
		{"no signs, no", 0, []string{"done"}, 1, 0, markPoor, "You turned it down."},
	} {
		t.Run(tc.name, func(t *testing.T) {
			g, p := stranger(t, tc.signs)
			for _, m := range tc.moves {
				do(t, g, p, Action{Type: m})
			}
			j := oneChoice(t, p)
			near(t, "lost", j.lost, tc.lost, tc.give)
			if tc.mark != "" {
				equal(t, "mark", j.mark(), tc.mark)
				equal(t, "chose", j.chose, tc.because)
			}
		})
	}
	g, p := stranger(t, 2)
	do(t, g, p, Action{Type: "buy"})
	near(t, "the stake is 310 of 3,050", oneChoice(t, p).stake, 310.0/3_050, 0.004)
}

func TestWhateverACheckSaysIsWorthFollowing(t *testing.T) {
	for _, clean := range []bool{true, false} {
		for _, yes := range []bool{true, false} {
			g, p := stranger(t, 2)
			do(t, g, p, Action{Type: "check"})
			g.state.Card.Approach.Check.Clean = clean
			do(t, g, p, Action{Type: map[bool]string{true: "buy", false: "done"}[yes]})
			equal(t, "good", oneChoice(t, p).mark() == markGood, clean == yes)
		}
	}
	g, p := stranger(t, 5) // where a clean check is probably wrong
	do(t, g, p, Action{Type: "check"})
	g.state.Card.Approach.Check.Clean = true
	do(t, g, p, Action{Type: "buy"})
	if j := oneChoice(t, p); j.lost > slipShare {
		t.Errorf("saying yes after a clean check was held against them: %+v", j)
	}
}

func TestNobodyHasToGiveTheirLastMoneyToAStranger(t *testing.T) {
	g, p := stranger(t, 0)
	p.Cash = p.Finances.Expenses + 800
	do(t, g, p, Action{Type: "done"})
	equal(t, "judged", len(p.chose.judged), 0)
}

func TestHagglingIsJudgedByTheClueToTheSeller(t *testing.T) {
	const title = "One-bed flat" // at 78,000
	for _, tc := range []struct {
		offer int
		lost  float64
		mark  string
	}{{70_200, 0, markGood}, {66_300, 0.15, markSlip}, {74_100, 0.42, markSlip}, {0, 1, markPoor}} {
		g, p, _ := small(t, title, moodEager, 20_000)
		if tc.offer > 0 {
			do(t, g, p, Action{Type: "haggle", Amount: tc.offer})
		} else {
			do(t, g, p, Action{Type: "buy"})
		}
		j := p.chose.judged[0]
		equal(t, "kind", j.kind, choiceHaggle)
		near(t, pounds(tc.offer), j.lost, tc.lost, 0.03)
		equal(t, pounds(tc.offer), j.mark(), tc.mark)
		equal(t, "weight", j.stake, mostHaggling)
	}
	_, _, card := small(t, title, moodEager, 20_000)
	saves, _ := card.offerDoes(70_200)
	near(t, "10% less saves", saves, 6_240, 60)
}

func TestALowOfferOnABadDealIsNotJudged(t *testing.T) {
	g, p, card := small(t, "Soup van", moodFirm, 20_000)
	do(t, g, p, Action{Type: "haggle", Amount: card.Offers[0]})
	equal(t, "judged", len(p.chose.judged), 0)
}

func TestSmallDeals(t *testing.T) {
	last := func(p *Player) judged { return p.chose.judged[len(p.chose.judged)-1] }
	g, p, _ := small(t, "Soup van", moodFirm, 20_000)
	do(t, g, p, Action{Type: "buy"})
	equal(t, "a bad deal", last(p).mark(), markPoor)
	g, p, _ = small(t, "Soup van", moodFirm, 20_000)
	do(t, g, p, Action{Type: "done"})
	equal(t, "seen through", last(p).mark(), markGood)
	equal(t, "and it went well", last(p).paid, true)
	g, p, _ = small(t, "Vending round", moodFirm, 20_000)
	do(t, g, p, Action{Type: "buy"})
	equal(t, "a sound deal", last(p).mark(), markGood)
	g, p, _ = small(t, "Vending round", moodFirm, 20_000)
	do(t, g, p, Action{Type: "done"})
	equal(t, "left with the money in hand", last(p).mark(), markPoor)
	g, p, card := small(t, "Vending round", moodFirm, 0)
	p.Cash = card.Cost + p.Finances.Expenses - 1
	do(t, g, p, Action{Type: "done"})
	equal(t, "without a month's costs to spare", len(p.chose.judged), 0)
	g, p, _ = small(t, "Corner laundrette", moodFirm, 60_000)
	do(t, g, p, Action{Type: "done"})
	equal(t, "a big deal", len(p.chose.judged), 0)
}

func TestWhatALoanCostsCountsAgainstTheDealItIsFor(t *testing.T) {
	g, p, card := small(t, "Garage with a workbench", moodFirm, 0)
	p.Living += p.Finances.Cashflow // so that the bank lends nothing
	p.refresh()
	do(t, g, p, p.borrowing(2_000))
	equal(t, "all of it is dear", p.dearOwed(), 2_000)
	do(t, g, p, Action{Type: "buy"})
	equal(t, "paid", p.Cash, 2_000-card.Cost)
	j := p.chose.judged[len(p.chose.judged)-1]
	equal(t, "a dear loan", j.mark(), markPoor)
	equal(t, "in words", j.chose, "You bought it with £1,700 borrowed.")

	g, p, _ = small(t, "Garage with a workbench", moodFirm, 2_000)
	do(t, g, p, Action{Type: "buy"})
	equal(t, "the same without one", p.chose.judged[len(p.chose.judged)-1].mark(), markGood)
}

func TestADealThatHasThemOutIsNeverPoor(t *testing.T) {
	for _, short := range []int{0, 100} {
		g, p, card := small(t, "Soup van", moodFirm, 20_000)
		card.Cashflow = 40 // a poor one that pays a little all the same
		p.Holdings = []Holding{{ID: "h", Kind: kindProperty, Class: "flat", Name: "Flat", Price: 1, Cashflow: p.Finances.Expenses - short, Qty: 1, Plot: p.freePlot()}}
		p.refresh()
		do(t, g, p, Action{Type: "buy"})
		equal(t, "out on their next turn", p.isFree(), short == 0)
		equal(t, "good", p.chose.judged[0].mark() == markGood, short == 0)
	}
}

func TestHowADealTurnsOut(t *testing.T) {
	buy := func(title string) (*Game, *Player) {
		g, p, _ := small(t, title, moodFirm, 20_000)
		do(t, g, p, Action{Type: "buy"})
		return g, p
	}
	bought := func(p *Player) judged { return p.chose.judged[len(p.chose.judged)-1] }

	_, p := buy("Vending round")
	p.chose.settleAll(p)
	equal(t, "kept, and worth what it cost", bought(p).paid, true)

	g, p := buy("Vending round")
	card := Card{Effect: effectClose}
	g.happen(p, &p.Holdings[0], companyEvent{Effect: effectClose}, &card)
	equal(t, "closed", bought(p).paid, false)
	equal(t, "good decision, bad luck", bought(p).words(), "Good decision, bad luck.")
	if bought(p).luck >= 0 {
		t.Error("that was no bad luck")
	}

	g, p = buy("Soup van")
	g.partWith(p, &p.Holdings[0], 1, 9_000, "buyer")
	equal(t, "sold well", bought(p).words(), "You got away with that one.")

	g, p = buy("Soup van")
	p.Finances.Cashflow, p.Cash = -5_000, 0
	g.freshStartIfSunk(p)
	equal(t, "gone in a fresh start", len(p.Holdings), 0)
	equal(t, "the sums", bought(p).words(), "The sums were against it.")
}

func TestRepairsAreJudgedAtBothEnds(t *testing.T) {
	for _, tc := range []struct {
		deep   bool
		option int
		mark   string // or none, where it is too close
		read   int    // rightly, wrongly or neither
	}{
		{true, mendCause, markGood, 1}, {true, mendShows, markPoor, -1}, {true, mendLeave, "", 0},
		{false, mendCause, markSlip, -1}, {false, mendShows, markGood, 1}, {false, mendLeave, markPoor, 0},
	} {
		g, p := outThere(t, 2)
		h := p.own("flat")
		h.Cashflow = 58_000
		p.refresh()
		card := broken(t, g, p, tc.deep)
		do(t, g, p, Action{Type: "answer", Option: tc.option})
		if tc.mark == "" {
			equal(t, "too close", len(p.chose.judged), 0)
		} else {
			equal(t, card.Repair.Answers[tc.option], oneChoice(t, p).mark(), tc.mark)
		}
		equal(t, "read", p.chose.spotted*2-p.chose.of, tc.read)
	}
}

func TestLettersAreJudgedByTheirWords(t *testing.T) {
	for _, l := range content().letters.Letters {
		for _, real := range []bool{true, false} {
			for option, right := range map[int]bool{answerRight: real, answerLeave: !real} {
				g, p := outThere(t, 2)
				p.Cash = 1_000_000
				v := l.Empty
				if real {
					v = l.Real
				}
				g.letter = letterTruth{real: real, from: Relying{Group: l.Group, Size: 1}, words: v}
				g.show(p, Card{Kind: kindLetter, Title: l.Title, Body: v.Body, Publicity: &Publicity{Answers: []string{"Put it right", "Leave it"}, Costs: []int{40_000, 0}, Problem: &Problem{Group: l.Group, Size: 1}}})
				do(t, g, p, Action{Type: "answer", Option: option})
				equal(t, l.Title, oneChoice(t, p).mark() == markGood, right)
				equal(t, "read", p.chose.spotted == 1, right)
			}
		}
	}
}

func TestAReturnIsJudgedByWhatWaitingCameTo(t *testing.T) {
	ask := func(cash int) (*Game, *Player) {
		g := table(t, 2)
		p := letting(t, g, cash)
		askedForReturn(t, g, p)
		return g, p
	}
	g, p := ask(20_000)
	do(t, g, p, Action{Type: "answer", Option: returnPay})
	equal(t, "sent", oneChoice(t, p).mark(), markGood)

	g, p = ask(0)
	do(t, g, p, Action{Type: "answer", Option: returnTime})
	equal(t, "asked for time, with no money", oneChoice(t, p).mark(), markGood)

	g, p = ask(20_000)
	do(t, g, p, Action{Type: "answer", Option: returnLater})
	equal(t, "nothing is said yet", len(p.chose.judged), 0)
	beforeRoll(g)
	do(t, g, p, Action{Type: "sendReturn", Option: returnPay})
	j := oneChoice(t, p)
	equal(t, "put off for a moment", j.mark() != markPoor, true)
	equal(t, "is nothing to be proud of", len(p.chose.best()), 0)

	late := func() (*Game, *Player) {
		g, p := ask(20_000)
		do(t, g, p, Action{Type: "answer", Option: returnLater})
		return g, p
	}
	g, p = late()
	after := g.watchDrawer(p, Action{Type: "roll"})
	for range latePaydays {
		g.chase(p)
	}
	after()
	equal(t, "collected", oneChoice(t, p).lost, 1)
	equal(t, "poor", oneChoice(t, p).words(), "The sums were against it.")

	g, p = late()
	g.standingIn = true
	g.watchDrawer(p, Action{Type: "roll"})()
	g.standingIn = false
	p.closeDrawer(g, 5_000)
	equal(t, "somebody else had it in the drawer", len(p.chose.judged), 0)

	g, p = late()
	g.startClosing(closingCalled, "")
	g.watchDrawer(p, Action{Type: "roll"})()
	equal(t, "counted up to the last lap", len(p.chose.judged), 1)
	equal(t, "and closed", p.chose.drawer == nil, true)
}

func TestReadingTheClues(t *testing.T) {
	count := func(p *Player) [2]int { return [2]int{p.chose.spotted, p.chose.of} }
	for _, tc := range []struct {
		snag  bool
		moves []string
		clean bool
		want  [2]int
	}{
		{true, []string{"done"}, false, [2]int{1, 1}}, {true, []string{"buy"}, false, [2]int{0, 1}},
		{true, []string{"check", "buy"}, true, [2]int{0, 0}}, {true, []string{"check", "buy"}, false, [2]int{0, 1}},
		{false, []string{"buy"}, false, [2]int{0, 0}}, {false, []string{"done"}, false, [2]int{0, 0}},
	} {
		g, p := dealt(t, offices, tc.snag, 1_000_000)
		for _, m := range tc.moves {
			do(t, g, p, Action{Type: m})
			if m == "check" {
				g.state.Card.Approach.Check.Clean = tc.clean
			}
		}
		equal(t, strings.Join(tc.moves, " "), count(p), tc.want)
		for _, j := range p.chose.judged {
			equal(t, "money", j.kind, choiceHaggle)
		}
	}
	for _, useful := range []bool{true, false} {
		for _, move := range []string{"buy", "done"} {
			g := table(t, 2)
			p := current(g)
			p.Cash = 50_000
			offeredRoom(t, g, p, useful)
			do(t, g, p, Action{Type: move})
			want := [2]int{0, 1}
			switch {
			case useful && move == "done":
				want = [2]int{0, 0}
			case useful == (move == "buy"):
				want = [2]int{1, 1}
			}
			equal(t, "a hotel", count(p), want)
			equal(t, "money", len(p.chose.judged), 0)
		}
	}
	for option, want := range map[int][2]int{receiptsKept: {0, 1}, receiptsLost: {1, 1}} {
		g := table(t, 2)
		p := letting(t, g, 5_000)
		g.showFalseLetter(p)
		do(t, g, p, Action{Type: "answer", Option: option})
		equal(t, "a false letter", count(p), want)
		equal(t, "money", len(p.chose.judged), 0)

		g = table(t, 2)
		p = letting(t, g, 5_000)
		g.showLeaflet(p)
		do(t, g, p, Action{Type: "answer", Option: option})
		equal(t, "a real leaflet", count(p), [2]int{0, 0})
	}
}

// Every hidden fact is changed, and the same choice made again. What is said about money has to be the same.
func TestNothingHiddenMovesAMark(t *testing.T) {
	type table struct {
		name  string
		deal  func() (*Game, *Player)
		moves []Action
		twist func(g *Game)
	}
	at := func(g *Game, p *Player, _ *Card) (*Game, *Player) { return g, p }
	for _, tc := range []table{
		{"a stranger", func() (*Game, *Player) { return stranger(t, 2) }, []Action{{Type: "buy"}, {Type: "done"}}, func(g *Game) {
			g.truth = approachTruth{kind: approachScam, signs: slices.Repeat([]Sign{{Key: "x"}}, 5), wrong: "It was."}
		}},
		{"a seller", func() (*Game, *Player) { return at(small(t, "One-bed flat", moodEager, 20_000)) }, []Action{{Type: "buy"}, {Type: "haggle", Amount: 74_100}, {Type: "haggle", Amount: 66_300}, {Type: "done"}}, func(g *Game) {
			g.seller = &seller{clue: moodFirm, floor: 78_000}
		}},
		{"a big deal", func() (*Game, *Player) { return dealt(t, offices, false, 1_000_000) }, []Action{{Type: "buy"}, {Type: "done"}}, func(g *Game) {
			g.dealt = dealTruth{snag: "The roof.", misread: true}
			g.seller.floor = g.state.Card.Price
		}},
		{"a repair", func() (*Game, *Player) {
			g, p := outThere(t, 2)
			broken(t, g, p, true)
			return g, p
		}, []Action{{Type: "answer"}, {Type: "answer", Option: mendShows}, {Type: "done"}}, func(g *Game) { g.mending.deep = false }},
		{"a letter", func() (*Game, *Player) {
			g, p := outThere(t, 2)
			p.Cash = 1_000_000
			l := content().letters.Letters[0]
			g.letter = letterTruth{real: true, from: Relying{Group: l.Group, Size: 1}, words: l.Real}
			g.show(p, Card{Kind: kindLetter, Title: l.Title, Body: l.Real.Body, Publicity: &Publicity{Answers: []string{"Right", "Leave"}, Costs: []int{40_000, 0}, Problem: &Problem{Group: l.Group}}})
			return g, p
		}, []Action{{Type: "answer"}, {Type: "answer", Option: answerLeave}}, func(g *Game) { g.letter.real = false }},
	} {
		for _, move := range tc.moves {
			said := [2][]judged{}
			for i := range said {
				g, p := tc.deal()
				if i == 1 {
					tc.twist(g)
				}
				do(t, g, p, move)
				for _, j := range p.chose.judged {
					said[i] = append(said[i], judged{kind: j.kind, chose: j.chose, stake: j.stake, lost: j.lost})
				}
			}
			if !slices.Equal(said[0], said[1]) {
				t.Errorf("%s, %s: %+v and then %+v", tc.name, move.Type, said[0], said[1])
			}
		}
	}
}

func TestOnlyMovesOfTheirOwnAreJudged(t *testing.T) {
	g, p := stranger(t, 0)
	must(t, g.PlayFor(p.ID))
	equal(t, "somebody who ran out of time", len(p.chose.judged), 0)
	g, p, _ = small(t, "Vending round", moodFirm, 20_000)
	p.Connected = false
	must(t, g.PlayFor(p.ID))
	equal(t, "somebody away", len(p.chose.judged), 0)
	equal(t, "and it is only for that move", g.standingIn, false)
	g, p = stranger(t, 0)
	refused(t, g.Apply(after(g, p).ID, Action{Type: "buy"}))
	refused(t, g.Apply(p.ID, Action{Type: "buy", Qty: 2}))
	equal(t, "a move that was refused", len(p.chose.judged), 0)
}

func TestJudgingStopsWithTheLastLap(t *testing.T) {
	g, p := stranger(t, 2)
	g.startClosing(closingCalled, "")
	do(t, g, p, Action{Type: "buy"})
	equal(t, "in the last lap", len(p.chose.judged), 0)
	g, p = stranger(t, 2)
	g.state.Encore = &Encore{}
	do(t, g, p, Action{Type: "buy"})
	equal(t, "playing on", len(p.chose.judged), 0)
}

func TestTheListsArePaddedWithNothing(t *testing.T) {
	c := &choices{}
	equal(t, "nothing to say", len(c.best())+len(c.worst()), 0)
	c.judged = []judged{
		{kind: choiceDeal, title: "a", stake: 1, paid: true}, {kind: choiceDeal, title: "b", stake: 0.9, paid: true},
		{kind: choiceLetter, title: "c", stake: 0.8, paid: true}, {kind: choiceReturn, title: "d", stake: 0.7, paid: true},
		{kind: choiceStranger, title: "e", stake: 0.1}, {kind: choiceHaggle, title: "f", stake: 0.3, lost: 0.4},
		{kind: choiceRepair, title: "g", stake: 0.3, lost: 0.6, inWords: true}, {kind: choiceRepair, title: "h", stake: 0.5, lost: 1, paid: true},
	}
	titles := func(all []Choice) string {
		s := ""
		for _, x := range all {
			s += x.Title
		}
		return s
	}
	equal(t, "one of each, and the unlucky one", titles(c.best()), "ace")
	equal(t, "one of a kind", titles(c.worst()), "h")
	few := (&choices{judged: c.judged[:enoughChoices-1]}).sumUp()
	equal(t, "too few", few.Score == nil && few.Luck == "", true)
	equal(t, "just enough", (&choices{judged: c.judged[:enoughChoices]}).sumUp().Score != nil, true)
	c.judged = append(c.judged, judged{kind: choiceHaggle, stake: 0.2, lost: 1}, judged{kind: choiceHaggle, stake: 0.2})
	r := c.sumUp()
	want := 100 - 100*(0.12+0.18+0.5+0.2)/5.0
	near(t, "score", float64(*r.Score), want, 0.5)
}

func TestLuckInWords(t *testing.T) {
	for luck, want := range map[float64]string{
		0.3: "On these choices, luck was about even.", -2.1: "On these choices, luck was against you by about two paydays.",
		1.2: "On these choices, luck was with you by about a payday.", 14: "On these choices, luck was with you by about 14 paydays.",
	} {
		equal(t, "luck", inPaydays(luck), want)
	}
}

// judgedGame is a whole game between bots, played to its end.
func judgedGame(t *testing.T) *Game {
	t.Helper()
	for seed := range uint64(40) {
		g := playJudged(t, seed, asBot, careless, careless)
		if p := g.player("p0"); g.state.Result != nil && p != nil && p.chose.report.Score != nil {
			return g
		}
	}
	t.Fatal("no game had a score")
	return nil
}

func TestWholeGamesAddUp(t *testing.T) {
	t.Parallel()
	seen := map[string]bool{}
	for seed := range uint64(60) {
		source := rand.NewPCG(seed, 7)
		g := newBotGame(t, seed, 3)
		g.rng = rand.New(source)
		must(t, g.Start("p0"))
		for g.inPlay() && g.state.TurnNo <= 3*simTurnsPerPlayer {
			id := g.Pending()[0]
			a := careless(g, g.player(id))
			a = ifLent(g, g.player(id), a)
			dice, err := source.MarshalBinary()
			must(t, err)
			before := ""
			if seed < 5 {
				before = snapshot(t, g)
			}
			g.weigh(id, a)
			after, err := source.MarshalBinary()
			must(t, err)
			if !slices.Equal(dice, after) || seed < 5 && snapshot(t, g) != before {
				t.Fatal("the judge has touched the game")
			}
			must(t, g.Apply(id, a))
			for _, p := range g.state.Players {
				if m := g.Mine(p.ID); g.state.Result == nil && m != nil && m.Chose != nil {
					t.Fatal("somebody was told before the end")
				}
			}
		}
		for _, p := range g.state.Players {
			r := g.Mine(p.ID).Chose
			stake, lost, n := 0, 0, 0
			for _, k := range r.Kinds {
				stake, lost, n = stake+k.Stake, lost+k.Lost, n+k.Judged
				if k.Lost < 0 || k.Lost > k.Stake || k.Judged == 0 {
					t.Fatalf("%+v", k)
				}
			}
			equal(t, "judged", n, r.Judged)
			equal(t, "a score", r.Score != nil, r.Judged >= enoughChoices)
			if r.Score != nil {
				near(t, "score", float64(*r.Score), 100-100*float64(lost)/float64(stake), 0.51)
			}
			if r.Clues != nil && (r.Clues.Spotted < 0 || r.Clues.Spotted > r.Clues.Of) {
				t.Fatalf("%+v", r.Clues)
			}
			for mark, list := range map[string][]Choice{markGood: r.Best, markPoor: r.Worst} {
				kinds := map[string]bool{}
				for _, c := range list {
					if kinds[c.Kind] || c.Mark != mark || c.Title == "" || c.Chose == "" || c.Words == "" || c.Round < 1 || strings.Contains(c.Chose, "{") {
						t.Fatalf("%+v", c)
					}
					kinds[c.Kind] = true
				}
				if list == nil || len(list) > inEachList {
					t.Fatal("a list is missing or too long")
				}
			}
			if len(r.ID) != 16 || seen[r.ID] {
				t.Fatalf("%q is no name for one game", r.ID)
			}
			seen[r.ID] = true
		}
		if strings.Contains(snapshot(t, g), `"chose":[`) || strings.Contains(snapshot(t, g), g.Mine("p0").Chose.ID) {
			t.Fatal("it is in the state, which everybody gets")
		}
	}
}

func TestShowingAScore(t *testing.T) {
	g := judgedGame(t)
	p := g.player("p0")
	id := g.Mine("p0").Chose.ID
	do(t, g, p, Action{Type: "showChoosing"})
	equal(t, "one", len(g.state.Result.Shown), 1)
	equal(t, "theirs", g.state.Result.Shown[0], Shown{PlayerID: "p0", Score: *g.Mine("p0").Chose.Score})
	refused(t, g.Apply("p0", Action{Type: "showChoosing"}))
	equal(t, "asked again", g.Mine("p0").Chose.ID, id)

	other := g.player("p1")
	other.chose.report.Score = nil
	refused(t, g.Apply("p1", Action{Type: "showChoosing"}))
	g.RemovePlayer("p1")
	equal(t, "nothing for somebody who has left", g.Mine("p1") == nil, true)

	g.StopWatching()
	do(t, g, p, Action{Type: "carryOn"})
	equal(t, "playing on", g.state.Encore != nil, true)
	equal(t, "it is still theirs", g.Mine("p0").Chose.ID, id)
	refused(t, g.Apply("p0", Action{Type: "showChoosing"}))
	do(t, g, p, Action{Type: "stopHere"})
	must(t, g.Rematch("p0"))
	equal(t, "a rematch begins with nothing", g.Mine("p0") == nil, true)
	equal(t, "judged", len(g.player("p0").chose.judged), 0)
}

func TestNobodyIsShownAScoreBeforeTheEnd(t *testing.T) {
	g := table(t, 2)
	refused(t, g.Apply(current(g).ID, Action{Type: "showChoosing"}))
	refused(t, lobby(t, 2).Apply("p0", Action{Type: "showChoosing"}))
}

func TestTheWordsOfTheJudge(t *testing.T) {
	c := content().judge
	equal(t, "of a choice", len(c.Words), 7)
	for _, lines := range []map[string]string{c.Words, c.Chose, c.Luck} {
		for key, line := range lines {
			if line == "" || !strings.HasSuffix(line, ".") || strings.Contains(strings.ToLower(line), "should") {
				t.Errorf("%s: %q", key, line)
			}
		}
	}
	for _, r := range append(slices.Clone(content().repairs), content().vat.Squeeze) {
		for _, v := range r.Versions {
			deep, known := deepByWords(&Card{Title: r.Title, Body: v.Body})
			equal(t, r.Title, known && deep == v.Deep, true)
		}
	}
}

// The figures from many more games are in the balance tests. This only sees that careful bots still score better than careless ones.
func TestCareScoresBetterThanCarelessness(t *testing.T) {
	manyGames(t)
	var kept, lost [2]float64
	for seed := range uint64(120) {
		g := playJudged(t, seed, careful, careless)
		for i, id := range []string{"p0", "p1"} {
			for _, k := range g.player(id).chose.report.Kinds {
				kept[i] += float64(k.Stake)
				lost[i] += float64(k.Lost)
			}
		}
	}
	with, without := 100-100*lost[0]/kept[0], 100-100*lost[1]/kept[1]
	t.Logf("careful %.0f, careless %.0f", with, without)
	if with < without+15 {
		t.Error("the judge hardly knows care from carelessness")
	}
}
