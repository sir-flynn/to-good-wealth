package game

import "testing"

// somebodyElsesCard puts a card that asks nothing of the others in front of whoever has the turn.
func somebodyElsesCard(g *Game) { g.show(current(g), Card{Kind: kindBill, Title: "A bill"}) }

func TestSharesChangeHandsInOtherPeoplesTurns(t *testing.T) {
	g := table(t, 3)
	p, q := current(g), after(g, current(g))
	l := story(g, 20, 3)
	do(t, g, q, g.trading(q, "invest", l.ID, 100))
	equal(t, "before they roll", q.sharesIn(l.ID), 100)
	g.state.Phase = phaseChoose
	do(t, g, q, g.trading(q, "divest", l.ID, 10))
	somebodyElsesCard(g)
	do(t, g, q, g.trading(q, "divest", l.ID, 90))
	equal(t, "with their card on the table", q.Cash, 5_000)
	equal(t, "whose turn it is", g.state.TurnID, p.ID)
	equal(t, "who is waited for", len(g.state.Waiting), 1)
	refused(t, g.Apply(q.ID, Action{Type: "borrow", Amount: 1_000})) // which still waits for a turn
}

func TestTheMarketIsShutBetweenARollAndTheEndOfTheTurn(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	l := story(g, 20, 3)
	do(t, g, p, g.trading(p, "invest", l.ID, 10))
	for _, phase := range []string{phaseChoose, phaseCard} {
		if g.state.Phase = phase; phase == phaseCard {
			somebodyElsesCard(g)
		}
		refused(t, g.Apply(p.ID, g.trading(p, "divest", l.ID, 1)))
		refused(t, g.Apply(p.ID, g.trading(p, "invest", l.ID, 1)))
	}
	do(t, g, p, Action{Type: "done"})
	do(t, g, p, g.trading(p, "divest", l.ID, 10))
	equal(t, "open again", p.sharesIn(l.ID), 0)
}

func TestSomebodyTheTableWaitsForAnswersBeforeTheyTrade(t *testing.T) {
	g := table(t, 2)
	q := after(g, current(g))
	l := story(g, 20, 3)
	q.Holdings = append(q.Holdings, Holding{ID: "flat", Kind: kindProperty, Class: "flat", Name: "Flat", Qty: 1, Worth: 90_000})
	g.show(current(g), Card{Kind: kindMarket, Class: "flat", Mult: 120})
	equal(t, "waited for", len(g.state.Waiting), 2)
	refused(t, g.Apply(q.ID, g.trading(q, "invest", l.ID, 1)))
	do(t, g, q, Action{Type: "done"})
	do(t, g, q, g.trading(q, "invest", l.ID, 1))
}

func TestSomebodyMissingTurnsMayTrade(t *testing.T) {
	g := table(t, 2)
	q := after(g, current(g))
	q.SkipTurns = turnsMissed
	do(t, g, q, g.trading(q, "invest", story(g, 20, 3).ID, 1))
}

func TestATradeIsForWhatWasOnThePage(t *testing.T) {
	g := table(t, 2)
	q := after(g, current(g))
	l := story(g, 20, 3)
	asked := g.trading(q, "invest", l.ID, 10)
	do(t, g, q, asked)
	refused(t, g.Apply(q.ID, asked)) // the second half of a double press
	equal(t, "bought once", q.sharesIn(l.ID), 10)
	asked = g.trading(q, "invest", l.ID, 10)
	g.publish()
	refused(t, g.Apply(q.ID, asked)) // at a price they never saw
	refused(t, g.Apply(q.ID, Action{Type: "invest", CompanyID: l.ID, Qty: 1}))
	do(t, g, q, g.trading(q, "invest", l.ID, 10))
	equal(t, "bought at the new one", q.sharesIn(l.ID), 20)
}

func TestTwoBuyersAtOnceBothGetTheirs(t *testing.T) {
	g := table(t, 3)
	p, q := current(g), after(g, current(g))
	l := story(g, 20, 3)
	first, second := g.trading(p, "invest", l.ID, 5), g.trading(q, "invest", l.ID, 7)
	do(t, g, p, first)
	do(t, g, q, second)
	equal(t, "the price", l.Price, 20)
	equal(t, "both", p.sharesIn(l.ID)+q.sharesIn(l.ID), 12)
}

func TestSixTradesInATurnAreEnough(t *testing.T) {
	g := table(t, 2)
	p, q := current(g), after(g, current(g))
	l := story(g, 20, 9)
	for range tradesEach {
		do(t, g, q, g.trading(q, "invest", l.ID, 1))
	}
	refused(t, g.Apply(q.ID, g.trading(q, "invest", l.ID, 1)))
	do(t, g, p, g.trading(p, "invest", l.ID, 1)) // everybody has their own
	somebodyElsesCard(g)
	do(t, g, p, Action{Type: "done"})
	do(t, g, q, g.trading(q, "divest", l.ID, tradesEach))
}

func TestABotAsksForNoMoreTradesThanItMayMake(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	l := story(g, 20, 9)
	l.Reports[len(l.Reports)-1].Bosses = 3
	p.Cash = 1_000_000
	if a, ok := g.botTrade(p); !ok || a.CompanyID != l.ID {
		t.Fatalf("it sees nothing to buy: %+v", a)
	}
	p.trades = trades{turn: g.state.TurnNo, made: tradesEach}
	if a, ok := g.botTrade(p); ok {
		t.Errorf("it asks for what would be refused: %+v", a)
	}
}

func TestTradingToAndFroIsOneLineOfTheLog(t *testing.T) {
	g := table(t, 2)
	p, q := current(g), after(g, current(g))
	l := story(g, 20, 9)
	lines := len(g.state.Log)
	do(t, g, q, g.trading(q, "invest", l.ID, 5))
	equal(t, "one trade", g.state.Log[lines].Text, q.Name+" bought 5 shares in "+l.Name+".")
	do(t, g, p, g.trading(p, "invest", l.ID, 1))
	do(t, g, q, g.trading(q, "divest", l.ID, 2))
	do(t, g, q, g.trading(q, "invest", l.ID, 1))
	equal(t, "a line each", len(g.state.Log), lines+2)
	equal(t, "what it came to", g.state.Log[lines+1].Text, q.Name+" has traded in "+l.Name+" this turn: 6 shares bought and 2 sold.")
	somebodyElsesCard(g)
	do(t, g, p, Action{Type: "done"})
	lines = len(g.state.Log)
	do(t, g, q, g.trading(q, "invest", l.ID, 1))
	equal(t, "another turn has its own", len(g.state.Log), lines+1)
}

func TestTheMarketShutsAfterYourLastTurn(t *testing.T) {
	g := table(t, 3)
	g.state.Closing = &Closing{Left: 1, Total: 5}
	g.beginTurn(1)
	early, late := g.state.Players[0], g.state.Players[2]
	l := story(g, 20, 3)
	refused(t, g.Apply(early.ID, g.trading(early, "invest", l.ID, 1)))
	do(t, g, late, g.trading(late, "invest", l.ID, 1))
	g.state.Closing.Left = 2
	do(t, g, early, g.trading(early, "invest", l.ID, 1))
}

func TestNobodyTradesOnceItIsOver(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	a := g.trading(p, "invest", story(g, 20, 3).ID, 1)
	g.state.Phase = phaseOver
	refused(t, g.Apply(p.ID, a))
}
