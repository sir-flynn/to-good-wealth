package game

import "testing"

// inTheGrind is a table with the door open and the player whose turn it is still inside.
func inTheGrind(t *testing.T, left int) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	g.state.Closing = &Closing{Left: left}
	ready(g, p)
	return g, p
}

func TestWalkingOutByTheOpenDoor(t *testing.T) {
	g, p := inTheGrind(t, doorRounds+1)
	refused(t, g.Apply(p.ID, Action{Type: "goNow"}))
	g, p = inTheGrind(t, doorRounds)
	refused(t, g.Apply(after(g, p).ID, Action{Type: "goNow"}))
	cash := p.Cash
	p.Loans = []Loan{{ID: "car", Name: "Car loan", Balance: 40_000}}
	do(t, g, p, Action{Type: "goNow"})
	equal(t, "out", p.Ring, ringOuter)
	equal(t, "a first payday worth having, less what they owed", p.Cash, cash+walkPayday-40_000)
	equal(t, "said", p.Carried.Paid, walkPayday)
	equal(t, "half the points for freedom", p.score(g).Freedom, walkPoints)
	equal(t, "and still their turn", g.state.Phase == phaseRoll && g.state.TurnID == p.ID, true)
	refused(t, g.Apply(p.ID, Action{Type: "goNow"}))
}

func TestWhoeverWalksOutIsNeverLeftOwing(t *testing.T) {
	g, p := inTheGrind(t, 3)
	p.Cash = 500
	p.Loans = []Loan{{ID: "card", Name: "Card", Balance: 90_000}, {ID: bankLoanID, Name: "Bank", Balance: 60_000}}
	do(t, g, p, Action{Type: "goNow"})
	equal(t, "cash", p.Cash, 0)
	equal(t, "loans", len(p.Loans), 0)
	equal(t, "paid", p.Carried.Cleared, walkPayday+500)
}

func TestSomebodyWhoDropsJustBeforeTheirLastTurnIsNotLeftBehind(t *testing.T) {
	g, p := inTheGrind(t, 1)
	equal(t, "somebody who is there may stay", g.IdleAction(p.ID).Type, "roll")
	g.SetConnected(p.ID, false)
	must(t, g.PlayFor(p.ID))
	equal(t, "out", p.Ring, ringOuter)
}

func TestWhoeverWalksOutCanStillSueInTheLastRoundForIt(t *testing.T) {
	g, p, other := courtTable(t, 2)
	g.wrong(groundWorks, other, p, nil)
	id := p.Grounds[0].ID
	p.Ring = ringInner
	g.state.Closing = &Closing{Left: lastCases + 1}
	ready(g, p)
	g.attendCourt(p)
	equal(t, "not from The Grind", p.Grounds[0].Waits, true)
	do(t, g, p, Action{Type: "goNow"})
	do(t, g, p, Action{Type: "sue", Ref: id})
	equal(t, "in court", len(g.state.Suits), 1)
}

func TestTaxThatNothingIsLeftForIsLetGoAtTheDoor(t *testing.T) {
	g, p := inTheGrind(t, 3)
	p.Cash = 500
	p.Loans = []Loan{{ID: bankLoanID, Name: "Bank", Balance: walkPayday}}
	p.Ministry = &Ministry{ToCome: 4_000, Pot: 300}
	do(t, g, p, Action{Type: "goNow"})
	equal(t, "cash", p.Cash, 0)
	equal(t, "tax, from what was set aside and what the bank left", p.Carried.Tax, 800)
	equal(t, "the file is closed", p.Ministry == nil, true)
}

func TestSomebodySittingOutHasTheirLateReturnSent(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	ready(g, p)
	p.Cash = 50_000
	p.Ministry = &Ministry{Late: &LateReturn{Tax: 1_000, Left: 2}}
	equal(t, "somebody playing may leave it", g.IdleAction(p.ID).Type, "roll")
	p.Resting = true
	equal(t, "but nobody is fined for sitting out", g.IdleAction(p.ID).Type, "sendReturn")
}

func TestWhatWalksOutComesByTheSameRules(t *testing.T) {
	g, p := inTheGrind(t, 3)
	wellOff(p)
	do(t, g, p, Action{Type: "goNow"})
	equal(t, "paid as anybody would be", p.Carried.Paid, p.OuterIncome)
	equal(t, "the flat brings a hundred times as much", p.Holdings[0].Cashflow, 26_000)
}

func TestBotsAndTheAbsentTakeTheDoor(t *testing.T) {
	g, p := inTheGrind(t, 4)
	equal(t, "somebody connected may stay", g.IdleAction(p.ID).Type, "roll")
	g.SetConnected(p.ID, false)
	equal(t, "so may somebody who has only just dropped", g.IdleAction(p.ID).Type, "roll")
	p.Missed.Turns = 1
	must(t, g.PlayFor(p.ID))
	equal(t, "whoever is away goes", p.Ring, ringOuter)
	equal(t, "and is still away", p.Missed.Turns, 1)

	for _, tc := range []struct {
		passive, left int
		goes          bool
	}{{0, 4, true}, {89, 4, true}, {90, 4, false}, {90, 1, true}} {
		g, p := inTheGrind(t, tc.left)
		p.Finances.Expenses, p.Finances.Passive = 1_000, tc.passive*10
		_, goes := g.botLeaves(p)
		equal(t, "goes", goes, tc.goes)
	}
}
