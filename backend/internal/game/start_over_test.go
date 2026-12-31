package game

import "testing"

// goBroke leaves somebody with a bill they can never pay.
func goBroke(g *Game, p *Player) *FreshStart {
	p.Cash = 0
	g.state.LastRoll = &Roll{PlayerID: p.ID}
	g.charge(p, 200_000, "A bill")
	return g.state.LastRoll.FreshStart
}

func TestTheSecondTimeIsAnotherJobFromTheBottom(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Pos, p.Children = 9, 1
	job := p.Profession
	first := goBroke(g, p)
	equal(t, "the first time they keep their job", p.Profession+first.Job, job)
	equal(t, "and miss two turns", p.SkipTurns, turnsMissed)

	flat := aFlat()
	g.addAsset(p, &flat)
	p.SkipTurns = 0
	second := goBroke(g, p)
	next := content().profession(p.Profession)
	equal(t, "another job", p.Profession != job && second.Job == p.Profession, true)
	equal(t, "its ordinary savings", p.Cash, next.Savings)
	equal(t, "said truly", second.Cash, next.Savings)
	equal(t, "its pay", p.Salary, next.Salary)
	equal(t, "its loans and no others", len(p.Loans), len(next.Loans))
	equal(t, "nothing owned", len(p.Holdings), 0)
	equal(t, "no turns to miss", p.SkipTurns, 0)
	equal(t, "the children come too", p.Children, 1)
	equal(t, "not moved while the card is up", p.Pos, 9)
	g.endTurn()
	equal(t, "then back to the first space", p.Pos, 0)

	again := goBroke(g, p)
	equal(t, "and so every time after that", again.Job != "" && again.Job != next.Name, true)
}

func TestGoingBrokeTwiceIsOneComeback(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	for range 2 {
		p.Holdings = []Holding{{ID: "a", Kind: kindBusiness, Name: "A shop", Cashflow: 9_000, Qty: 1, Plot: at(0)}}
		p.refresh()
		p.Cash = 0
		g.charge(p, 150_000, "A bill")
	}
	equal(t, "went broke", p.timesBroke, 2)
	equal(t, "one to come back from", len(p.Comebacks), 1)
	g.crossOver(p)
	g.seeComebacks()
	equal(t, "ten points, not twenty", p.cameBack(), comebackPoints[lossBroke])
}
