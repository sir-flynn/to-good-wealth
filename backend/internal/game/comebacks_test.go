package game

import "testing"

// closes has a card close somebody's cafe, which they have had for so many paydays. The other business pays them the rest.
func closes(t *testing.T, paydays, cafe, rest int) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	p.Holdings = []Holding{
		{ID: "cafe", Kind: kindBusiness, Class: "cafe", Name: "A cafe", Cashflow: cafe, Qty: 1, Plot: at(0), paydays: paydays},
		{ID: "rest", Kind: kindBusiness, Class: "gym", Name: "A gym", Cashflow: rest, Qty: 1, Plot: at(1)},
	}
	p.refresh()
	card := Card{Kind: kindCompany, HoldingID: "cafe", Title: "Closed"}
	g.happen(p, p.holding("cafe"), companyEvent{Effect: effectClose, Title: "Closed"}, &card)
	equal(t, "closed", p.holding("cafe") == nil, true)
	return g, p
}

func TestWhichLostBusinessesCount(t *testing.T) {
	for _, tc := range []struct {
		name                string
		paydays, cafe, rest int
		counts              bool
	}{
		{"four paydays and a tenth", 4, 100, 900, true},
		{"three paydays", 3, 500, 500, false},
		{"less than a tenth", 9, 99, 901, false},
		{"one that lost money", 9, -100, 900, false},
	} {
		_, p := closes(t, tc.paydays, tc.cafe, tc.rest)
		equal(t, tc.name, len(p.Comebacks) == 1, tc.counts)
	}
}

func TestComingBackFromALostBusiness(t *testing.T) {
	g, p := closes(t, 4, 100, 900)
	equal(t, "a tenth more than the day before", p.Comebacks[0].Mark, 1_100)
	p.holding("rest").Cashflow = 1_099
	g.takeStock(p.ID)
	equal(t, "nothing yet", p.cameBack(), 0)
	p.holding("rest").Cashflow = 1_100
	g.takeStock(p.ID)
	equal(t, "back", p.score(g).Comebacks, comebackPoints[lossBusiness])
	told := latest(t, g)
	equal(t, "and the board is told", told.Kind == saysCameBack && told.PlayerID == p.ID && told.Result == lossBusiness && told.Amount == 5, true)
	p.Holdings = []Holding{}
	g.takeStock(p.ID)
	equal(t, "and theirs for good", p.score(g).Comebacks, comebackPoints[lossBusiness])
	g.noteLoss(p, lossBusiness, 1, "")
	equal(t, "once", len(p.Comebacks), 1)
}

func TestLeavingTheGrindIsNoRecovery(t *testing.T) {
	g, p := closes(t, 4, 100, 900)
	g.crossOver(p)
	g.takeStock(p.ID)
	equal(t, "the mark goes with them", p.Comebacks[0].Mark, 1_100*outerIncomeMultiple)
	equal(t, "still open", p.Comebacks[0].Back, false)
}

func TestSellingIsNoLoss(t *testing.T) {
	g, p := outThere(t, 2)
	p.own("cafe").paydays = 9
	do(t, g, p, Action{Type: "quickSale", HoldingID: p.own("cafe").ID, Qty: 1})
	equal(t, "their own doing", len(p.Comebacks), 0)
}

func TestPaydaysCountInBothRings(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	wellOff(p)
	g.innerPayday(p)
	g.crossOver(p)
	before := p.holding("cafe").paydays
	g.outerPayday(p)
	equal(t, "since it was theirs", before >= 1 && p.holding("cafe").paydays == before+1, true)
}

func TestComingBackFromALostCase(t *testing.T) {
	for _, tc := range []struct {
		name              string
		chance, cost, was int
		counts            bool
	}{
		{"even, and dear", caseEven, 40_000, 47, true},
		{"never likely", caseEven - 1, 40_000, 47, false},
		{"cheap", 90, 39_999, 47, false},
		{"with a name none the worse", 90, 90_000, 40, false},
	} {
		g, p := outThere(t, 2)
		p.Scale = 400_000
		p.Fame.Reputation = 40
		g.lostCase(p, "case-1", tc.chance, tc.cost, tc.was)
		equal(t, tc.name, len(p.Comebacks) == 1, tc.counts)
		if !tc.counts {
			continue
		}
		p.Fame.Reputation = tc.was - 1
		g.seeComebacks()
		equal(t, "a name still short", p.cameBack(), 0)
		p.Fame.Reputation = tc.was
		g.court.debts = []debt{{from: p.ID, ref: "case-1"}}
		g.seeComebacks()
		equal(t, "still paying", p.cameBack(), 0)
		g.court.debts = nil
		g.seeComebacks()
		equal(t, "back", p.cameBack(), comebackPoints[lossCase])
	}
}

func TestLosingInCourtOpensAComeback(t *testing.T) {
	for _, facts := range []bool{false, true} { // which speak for whoever was sued, or against them
		g, p, other := courtTable(t, 2)
		s := sued(t, g, p, other)
		settleFacts(g, s.ID, facts)
		do(t, g, p, Action{Type: "plead", Ref: s.ID, Option: pleadFight})
		p.Scale, p.Fame.Reputation = 1_000, 60
		decide(g, true)
		g.hear(g.openSuit(func(o Suit) bool { return o.ID == s.ID }))
		equal(t, "lost", lastSuit(g).Outcome.Result, endWon)
		equal(t, "a comeback, if the court had thought them the likelier to win", len(p.Comebacks) == 1, !facts)
	}
}

func TestComingBackFromBankruptcy(t *testing.T) {
	for _, tc := range []struct {
		passive int
		counts  bool
	}{{999, false}, {1_000, true}} {
		g := table(t, 2)
		p := current(g)
		p.Holdings = []Holding{{ID: "a", Kind: kindBusiness, Name: "A shop", Cashflow: tc.passive, Qty: 1, Plot: at(0)}}
		p.refresh()
		p.Finances.Expenses = 2_000
		g.wentBroke(p)
		equal(t, "half of what they spend", len(p.Comebacks) == 1, tc.counts)
		if tc.counts {
			g.seeComebacks()
			equal(t, "not in The Grind", p.cameBack(), 0)
			g.crossOver(p)
			g.seeComebacks()
			equal(t, "out again", p.cameBack(), comebackPoints[lossBroke])
		}
	}
}

// What a bill added to their loan counts among what they spend.
func TestAFreshStartOpensAComeback(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Holdings = []Holding{{ID: "a", Kind: kindBusiness, Name: "A shop", Cashflow: 9_000, Qty: 1, Plot: at(0)}}
	p.refresh()
	p.Cash = 0
	g.charge(p, 130_000, "A bill")
	equal(t, "sold", len(p.Holdings), 0)
	equal(t, "judged on what they had before it was sold", len(p.Comebacks) == 1 && p.Comebacks[0].Kind == lossBroke, true)
}
