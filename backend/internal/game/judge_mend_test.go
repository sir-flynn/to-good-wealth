package game

import (
	"slices"
	"strings"
	"testing"
)

// lastJudged is the choice of a player that was judged last, of one kind, or nil.
func lastJudged(p *Player, kind string) *judged {
	for i := len(p.chose.judged) - 1; i >= 0; i-- {
		if p.chose.judged[i].kind == kind {
			return &p.chose.judged[i]
		}
	}
	return nil
}

func months(p *Player, n int) {
	for range n {
		p.tallyDear()
	}
}

func TestADealIsNotSaidToHavePaidWhenItsLoanAteIt(t *testing.T) {
	buy := func(lent int) *Player {
		g, p, _ := small(t, "Garage with a workbench", moodFirm, 2_000)
		if lent > 0 {
			p.Cash = 0
			p.Living += p.Finances.Cashflow // so that the bank lends nothing
			p.refresh()
			do(t, g, p, p.borrowing(lent))
		}
		do(t, g, p, Action{Type: "buy"})
		return p
	}
	p := buy(2_000) // which costs £340 a month for the £1,700 it took, where the garage pays £125
	months(p, 3)
	p.chose.settleAll(p)
	equal(t, "a dear loan", lastJudged(p, choiceDeal).words(), "The sums were against it.")

	p = buy(2_000)
	p.dropLoan(dearLoanID) // paid back at once
	months(p, 3)
	p.chose.settleAll(p)
	equal(t, "one that was paid back", lastJudged(p, choiceDeal).words(), "You got away with that one.")

	p = buy(0)
	months(p, 3)
	p.chose.settleAll(p)
	equal(t, "no loan", lastJudged(p, choiceDeal).words(), "Good decision, and it paid.")
}

func TestAFeeAndABiggerMortgageCountToo(t *testing.T) {
	c := choices{judged: make([]judged, 2)}
	c.things = []thing{
		{holdingID: "a", judged: 0, paid: 1_000 + 80, lending: 80, loan: cardLoan{mortgaged: 30}},
		{holdingID: "b", judged: 1, paid: 1_000, loan: cardLoan{monthly: 100}},
	}
	p := &Player{Loans: []Loan{{ID: bankLoanID, Balance: 600, Payment: 60}}, Holdings: []Holding{}}
	for range 2 {
		c.monthOf(p)
	}
	equal(t, "the mortgage stays", c.things[0].brought, -60)
	equal(t, "the loan costs no more than is still paid for it", c.things[1].brought, -120)
	c.settled("a", 1_139)
	c.settled("b", 1_120)
	equal(t, "a pound short", c.judged[0].paid, false)
	equal(t, "just enough", c.judged[1].paid, true)
	equal(t, "and only the borrowing did it", c.judged[0].words(), "Good decision, but the loan cost more than it brought in.")
	c.monthOf(p)
	equal(t, "nothing once it has gone", c.things[0].brought, -60)
}

func TestALoanThatCanBePaidBackAtOnceIsNoMistake(t *testing.T) {
	g, p, _ := small(t, "Garage with a workbench", moodFirm, 0) // with £1,000 left each month
	do(t, g, p, p.borrowing(2_000))
	do(t, g, p, Action{Type: "buy"})
	if j := lastJudged(p, choiceDeal); j != nil && j.mark() == markPoor {
		t.Errorf("two months of a loan were held against them: %+v", j)
	}
	l := cardLoan{lent: 1_000, monthly: 200, mortgaged: 10, fee: 5}
	equal(t, "kept", l.costs(6, 0), 6*210+5.0)
	equal(t, "kept by somebody who loses money every month", l.costs(6, -100), 6*210+5.0)
	equal(t, "paid back in two months", l.costs(6, 500), 300+65.0)
}

// shopFor offers a business to somebody whose cafes already take in this much more or less than the line for VAT.
func shopFor(t *testing.T, takes int) (*Game, *Player, *Card) {
	t.Helper()
	g := table(t, 2)
	p := trading(t, g, 40_000, takes)
	all := content().small
	card := all[slices.IndexFunc(all, func(d deal) bool { return d.Title == "Vending round" })].card()
	g.show(p, card)
	return g, p, g.state.Card
}

func TestNobodyIsJudgedOnABusinessThatTakesThemPastTheLineForVAT(t *testing.T) {
	line := content().taxFacts.VATLine.Value
	for _, move := range []string{"buy", "done", "haggle"} {
		g, p, card := shopFor(t, 1_400)
		if p.VAT.Turnover > line || card.Trade.Total <= line {
			t.Fatalf("it does not cross the line: %+v", card.Trade)
		}
		do(t, g, p, Action{Type: move, Amount: card.Offers[0]})
		equal(t, move, len(p.chose.judged), 0)
	}
	g, p, card := shopFor(t, 100)
	equal(t, "far below it", card.Trade.Total < line, true)
	do(t, g, p, Action{Type: "buy"})
	equal(t, "judged", lastJudged(p, choiceDeal) != nil, true)
}

func TestWhatVATTakesComesOffTheIncome(t *testing.T) {
	g := table(t, 2)
	p := trading(t, g, 40_000, 1_400)
	g.registerVAT(p)
	all := content().small
	g.show(p, all[slices.IndexFunc(all, func(d deal) bool { return d.Title == "Toastie trailer" })].card())
	card := g.state.Card
	if card.Trade.Takes <= 0 {
		t.Fatalf("VAT takes nothing: %+v", card.Trade)
	}
	equal(t, "over ten months", card.comesTo(10), float64(10*(card.Cashflow-card.Trade.Takes)))
	do(t, g, p, Action{Type: "buy"})
	equal(t, "somebody registered is judged", lastJudged(p, choiceDeal) != nil, true)

	// Somebody who has yet to register has the VAT in their till, and it is not theirs.
	p.till.registered, p.till.split = false, true
	h := &p.Holdings[len(p.Holdings)-1]
	h.vat = 0
	before := p.chose.things[0].brought
	p.chose.monthOf(p)
	equal(t, "off what it brought", p.chose.things[0].brought, before-h.Cashflow*vatFromPublic/100)
}

// nearlyOut gives somebody just so much income that whatever is on the table would have them out.
func nearlyOut(p *Player, card *Card) {
	p.Holdings = []Holding{{ID: "h", Kind: kindProperty, Class: "flat", Name: "Flat", Price: 1, Cashflow: p.Finances.Expenses - card.pays() + 1, Qty: 1, Plot: p.freePlot()}}
	p.refresh()
}

func TestThePriceOfTheDealThatFreesThemIsNotJudged(t *testing.T) {
	for _, moves := range [][]Action{
		{{Type: "buy"}}, {{Type: "haggle", Amount: 74_100}, {Type: "buy"}}, {{Type: "haggle", Amount: 66_300}},
	} {
		g, p, card := small(t, "One-bed flat", moodEager, 20_000)
		nearlyOut(p, card)
		for _, a := range moves {
			if a.Type == "buy" && card.gone() {
				break
			}
			do(t, g, p, a)
		}
		equal(t, "haggling", lastJudged(p, choiceHaggle) == nil, true)
	}
	// An offer made before they paid off what kept them in.
	g, p, card := small(t, "One-bed flat", moodEager, 20_000)
	p.Loans = []Loan{{ID: "card", Name: "Credit card", Balance: 1_000, Payment: 50}}
	p.refresh()
	nearlyOut(p, card)
	p.Holdings[0].Cashflow -= 40
	p.refresh()
	do(t, g, p, Action{Type: "haggle", Amount: 74_100})
	if card.gone() {
		t.Fatal("an offer close to the price lost the deal")
	}
	equal(t, "judged at first", lastJudged(p, choiceHaggle) != nil, true)
	do(t, g, p, Action{Type: "repay", LoanID: "card", Amount: 1_000})
	do(t, g, p, Action{Type: "buy"})
	equal(t, "out", p.isFree(), true)
	equal(t, "and then not", lastJudged(p, choiceHaggle) == nil, true)
}

func TestADealThatWasBoughtToGetOutHasPaidOnceTheyAreOut(t *testing.T) {
	g, p, card := small(t, "Soup van", moodFirm, 20_000)
	card.Cashflow = 40 // a poor one that pays a little all the same
	nearlyOut(p, card)
	do(t, g, p, Action{Type: "buy"})
	g.crossOver(p)
	equal(t, "whatever it would fetch", lastJudged(p, choiceDeal).words(), "Good decision, and it paid.")

	g, p, card = small(t, "Soup van", moodFirm, 20_000)
	card.Cashflow = 40 // a poor one that pays a little all the same
	nearlyOut(p, card)
	do(t, g, p, Action{Type: "done"})
	equal(t, "leaving it is not praised", len(p.chose.judged), 0)

	g, p, card = small(t, "Soup van", moodFirm, 20_000)
	card.Cashflow = 40 // a poor one that pays a little all the same
	nearlyOut(p, card)
	p.Holdings[0].Cashflow += 1_000
	p.refresh()
	do(t, g, p, Action{Type: "buy"})
	equal(t, "somebody who was free already gained nothing by it", lastJudged(p, choiceDeal).mark(), markPoor)
}

func TestNobodyGotAwayWithTurningSomethingDown(t *testing.T) {
	refuse := func(kind string, back int) *Player {
		g, p := stranger(t, 0)
		g.truth.kind, g.truth.back = kind, back
		do(t, g, p, Action{Type: "done"})
		return p
	}
	p := refuse(approachScam, 0)
	equal(t, "the sums are the same", oneChoice(t, p).mark(), markPoor)
	equal(t, "it was a scam, and nothing said so", oneChoice(t, p).words(), "On the whole, the card was in its favour.")
	equal(t, "and it is on no list", len(p.chose.worst())+len(p.chose.best()), 0)
	p = refuse(approachPaid, 1_270)
	equal(t, "it was genuine", p.chose.worst()[0].Words, "On the whole, the card was in its favour.")

	g, p, _ := small(t, "Vending round", moodFirm, 20_000)
	do(t, g, p, Action{Type: "done"})
	equal(t, "a sound deal", oneChoice(t, p).words(), "On the whole, the card was in its favour.")
}

func TestOneSignIsEnoughToWalkAwayAndTooFewToBlameAnybody(t *testing.T) {
	for signs := 1; signs <= 5; signs++ {
		g, p := stranger(t, signs)
		do(t, g, p, Action{Type: "done"})
		if len(p.chose.judged) > 0 && oneChoice(t, p).mark() != markGood {
			t.Errorf("walking away from %d signs: %+v", signs, p.chose.judged)
		}
	}
	for pays := 1_100; pays <= 2_000; pays += 50 {
		g, p := stranger(t, 1)
		g.state.Card.Approach.Pays = pays
		do(t, g, p, Action{Type: "buy"})
		good := (1-strangerOdds(g.state.Card.Approach))*(0.88*float64(pays)+0.12*flopBack*850) > 850
		if len(p.chose.judged) > 0 && good && oneChoice(t, p).mark() == markPoor {
			t.Errorf("one sign, with the odds in its favour at %d: %+v", pays, p.chose.judged)
		}
	}
}

func TestAGoodReasonToLeaveADealIsNoMistake(t *testing.T) {
	left := func(title string, change func(g *Game, p *Player, card *Card)) int {
		g, p, card := small(t, title, moodFirm, 20_000)
		change(g, p, card)
		do(t, g, p, Action{Type: "done"})
		return len(p.chose.judged)
	}
	owing := func(id string, balance, payment int) func(*Game, *Player, *Card) {
		return func(_ *Game, p *Player, _ *Card) {
			p.Loans = []Loan{{ID: id, Name: "Loan", Balance: balance, Payment: payment}}
			p.refresh()
		}
	}
	nothing := func(*Game, *Player, *Card) {}
	equal(t, "nothing in the way", left("Vending round", nothing), 1)
	equal(t, "a dear loan to pay off", left("Vending round", owing(dearLoanID, 2_000, 0)), 0)
	equal(t, "a cheap one", left("Vending round", owing("student", 9_000, 45)), 1)
	equal(t, "a dear one that they could not clear", left("Vending round", owing("car", 30_000, 9_000)), 1)
	equal(t, "many would count on them", left("Vending round", func(_ *Game, _ *Player, c *Card) { c.Lifts = &Lift{Size: 2} }), 0)
	equal(t, "a first few would", left("Vending round", func(_ *Game, _ *Player, c *Card) { c.Lifts = &Lift{Size: 1} }), 1)
	equal(t, "tax to pay", left("Vending round", func(_ *Game, p *Player, _ *Card) {
		p.Ministry = &Ministry{DueIn: 1, ToCome: 15_000}
	}), 0)
	equal(t, "with it set aside", left("Vending round", func(_ *Game, p *Player, _ *Card) {
		p.Ministry = &Ministry{DueIn: 1, ToCome: 15_000, Pot: 15_000}
	}), 1)
	equal(t, "out already", left("Vending round", func(_ *Game, p *Player, c *Card) {
		nearlyOut(p, c)
		p.Holdings[0].Cashflow += 1_000
		p.refresh()
	}), 0)
	for _, title := range []string{"One-bed flat", "Shepherd's hut", "Flat with potential"} {
		equal(t, title, left(title, nothing), 0)
	}
}

func TestTheClueToASellerIsNotAlwaysTheWholeStory(t *testing.T) {
	g, p, card := small(t, "One-bed flat", moodEager, 4_400) // for which the deposit is 4,500
	do(t, g, p, Action{Type: "haggle", Amount: card.Offers[2]})
	equal(t, "an offer that they could pay", len(p.chose.judged), 0)

	g, p = dealt(t, offices, true, 1_000_000)
	do(t, g, p, Action{Type: "haggle", Amount: g.state.Card.Offers[2]})
	equal(t, "a low offer on something with a snag", len(p.chose.judged), 0)
	g, p = dealt(t, offices, false, 1_000_000)
	do(t, g, p, Action{Type: "check"})
	g.state.Card.Approach.Check.Clean = false
	do(t, g, p, Action{Type: "buy"})
	equal(t, "after a bad survey", lastJudged(p, choiceHaggle) == nil, true)
	g, p = dealt(t, offices, false, 1_000_000)
	p.Standing = &Standing{Name: nameTrusted}
	do(t, g, p, Action{Type: "buy"})
	equal(t, "sellers who come down further", lastJudged(p, choiceHaggle) == nil, true)

	for _, mood := range []string{moodFirm, moodOrdinary} {
		for _, title := range []string{"Flat over a dance school", "Vending round"} { // the first barely pays, so little is lost with it
			g, p, _ = small(t, title, mood, 20_000)
			do(t, g, p, Action{Type: "buy"})
			if j := lastJudged(p, choiceHaggle); j != nil && j.mark() != markGood {
				t.Errorf("the price of %s, from a seller who is %s: %+v", title, mood, j)
			}
		}
	}

	g, p, _ = small(t, "Vending round", moodEager, 20_000)
	do(t, g, p, Action{Type: "buy"})
	if j := lastJudged(p, choiceHaggle); j.mark() == markPoor && !j.paid {
		equal(t, "a clue to the seller is no sum", j.words(), "The clue was in the card.")
	}
}

func TestNobodyHasToMendOrPutRightWhatTheyCannotSpare(t *testing.T) {
	for _, short := range []bool{false, true} {
		g, p := outThere(t, 2)
		p.own("flat").Cashflow = 58_000
		p.refresh()
		card := broken(t, g, p, true)
		if short { // the dream is within reach today, and would not be after this
			d := g.dream(p.DreamID)
			p.Stamps = make([]Stamp, d.Stamps)
			p.Cash = g.dreamToPay(p) + card.Repair.Costs[mendCause] - 10
		}
		do(t, g, p, Action{Type: "answer", Option: mendShows})
		equal(t, "a cheap repair is judged", len(p.chose.judged) == 1, !short)
	}
	for _, short := range []bool{false, true} {
		g, p := outThere(t, 2)
		if short {
			p.Cash = 45_000
			p.Finances.Expenses = 6_000
		}
		l := content().letters.Letters[0]
		g.letter = letterTruth{real: true, from: Relying{Group: l.Group, Size: 1}, words: l.Real}
		g.show(p, Card{Kind: kindLetter, Title: l.Title, Body: l.Real.Body, Publicity: &Publicity{Answers: []string{"Right", "Leave"}, Costs: []int{40_000, 0}, Problem: &Problem{Group: l.Group}}})
		if short {
			p.Finances.Expenses = 6_000
		}
		do(t, g, p, Action{Type: "answer", Option: answerLeave})
		equal(t, "a true letter left is judged", len(p.chose.judged) == 1, !short)
	}
}

func TestAFaultInTheJudgeStopsOnlyTheJudge(t *testing.T) {
	told := func(g *Game) int {
		n := 0
		for _, l := range g.state.Log {
			if strings.Contains(l.Text, "how well everybody chose") {
				n++
			}
		}
		return n
	}
	broken := thing{holdingID: "x", judged: 99, payday: 1}
	for name, breaks := range map[string]func(t *testing.T) *Game{
		"weighing a move": func(t *testing.T) *Game {
			g, p := outThere(t, 2)
			l := content().letters.Letters[0]
			g.letter = letterTruth{real: true, from: Relying{Group: l.Group, Size: 1}, words: l.Real}
			g.show(p, Card{Kind: kindLetter, Title: l.Title, Body: l.Real.Body, Publicity: &Publicity{Answers: []string{"Right"}, Costs: []int{40_000, 0}, Problem: &Problem{Group: l.Group}}})
			do(t, g, p, Action{Type: "done"})
			equal(t, "the move was made", g.state.Card.Taken, true)
			return g
		},
		"selling": func(t *testing.T) *Game {
			g, p, _ := small(t, "Vending round", moodFirm, 20_000)
			do(t, g, p, Action{Type: "buy"})
			p.chose.things[0].judged = 99
			g.partWith(p, &p.Holdings[0], 1, 9_000, "buyer")
			equal(t, "it was sold", len(p.Holdings), 0)
			g.seeFaults()
			return g
		},
		"news": func(t *testing.T) *Game {
			g, p, _ := small(t, "Vending round", moodFirm, 20_000)
			do(t, g, p, Action{Type: "buy"})
			p.chose.things[0].judged = 99
			g.happen(p, &p.Holdings[0], companyEvent{Effect: effectClose}, &Card{Effect: effectClose, HoldingID: p.Holdings[0].ID})
			equal(t, "it was closed", len(p.Holdings), 0)
			g.seeFaults()
			return g
		},
		"the reports": func(t *testing.T) *Game {
			g := table(t, 2)
			p := current(g)
			p.Holdings, p.chose.things = []Holding{{ID: "x", Kind: kindProperty, Class: "flat", Name: "Flat", Price: 1, Qty: 1}}, []thing{broken}
			return g
		},
	} {
		t.Run(name, func(t *testing.T) {
			g := breaks(t)
			g.startClosing(closingCalled, "")
			g.finish()
			equal(t, "it ended", g.state.Phase, phaseOver)
			equal(t, "said once", told(g), 1)
			for _, p := range g.state.Players {
				if m := g.Mine(p.ID); m != nil && m.Chose != nil {
					t.Errorf("%s has a report", p.ID)
				}
				refused(t, g.Apply(p.ID, Action{Type: "showChoosing"}))
			}
			g.StopWatching()
			must(t, g.Rematch("p0"))
			equal(t, "a rematch is judged again", g.unjudged, false)
		})
	}
}

func TestComingBackByRollingStillTellsWhatWasMissed(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	roll := func() {
		g.state.Card, g.state.Waiting, g.state.Phase, g.state.TurnID, p.SkipTurns = nil, []string{}, phaseRoll, p.ID, 0
		do(t, g, p, g.IdleAction(p.ID))
	}
	g.SetStill(p.ID, true)
	must(t, g.PlayFor(p.ID))
	g.state.TurnNo++
	g.SetStill(p.ID, false) // as the room does on any press
	roll()
	equal(t, "told after the roll that brought them back", p.Missed != nil && p.Missed.Turns == 1, true)
	g.state.TurnNo++
	roll()
	equal(t, "and gone by the next", p.Missed == nil, true)

	g.SetConnected(p.ID, false)
	p.Missed.Turns = 1
	g.SetConnected(p.ID, true)
	g.state.TurnNo++
	roll()
	equal(t, "gone after a roll in a later turn", p.Missed == nil, true)
}
