package game

import (
	"fmt"
	"slices"
)

// The three losses that somebody can come back from.
const (
	lossBusiness = "business"
	lossCase     = "case"
	lossBroke    = "broke"
)

const (
	businessPaydays = 4   // that somebody must have had a business for
	businessShare   = 10  // it brought in at least one part in this many of what their things pay
	businessBack    = 110 // percent of what they paid the day before
	caseShare       = 10  // losing cost at least one part in this many of their best payday
	caseEven        = 50  // percent: the least chance that the court gave them
	brokeCovered    = 50  // percent of their outgoings that their things paid
)

// comebackPoints is what each is worth. Every one of them pays once. Somebody who goes broke a second time still has the first to come back from.
var comebackPoints = map[string]int{lossBusiness: 5, lossCase: 5, lossBroke: 10}

// noteLoss opens a comeback, unless the table is playing on, when nothing is counted. While one is open, another loss of the same kind
// changes nothing about it.
func (g *Game) noteLoss(p *Player, kind string, mark int, ref string) {
	if g.state.Encore != nil || slices.ContainsFunc(p.Comebacks, func(c Comeback) bool { return c.Kind == kind }) {
		return
	}
	p.Comebacks = append(p.Comebacks, Comeback{Kind: kind, Mark: mark, Points: comebackPoints[kind], ref: ref})
}

// thingsPay is what everything a player owns pays, by the month or by the payday.
func (p *Player) thingsPay() int {
	sum := 0
	for _, h := range p.Holdings {
		sum += h.Cashflow
	}
	return sum
}

// lostBusiness is for one that a card has closed. Before is what everything paid until then. Selling one never comes here, and nor does
// one that hardly mattered.
func (g *Game) lostBusiness(p *Player, was Holding, before int) {
	if was.paydays >= businessPaydays && before > 0 && was.Cashflow > 0 && was.Cashflow*businessShare >= before {
		g.noteLoss(p, lossBusiness, (before*businessBack+99)/100, "")
	}
}

// lostCase is for whichever side the court decided against. Chance is what it gave them, which both sides are shown at the hearing.
func (g *Game) lostCase(p *Player, ref string, chance, cost, before int) {
	if chance >= caseEven && cost*caseShare >= p.Scale && p.Fame != nil && p.Fame.Reputation < before {
		g.noteLoss(p, lossCase, before, ref)
	}
}

// wentBroke is for a fresh start, before anything has been sold.
func (g *Game) wentBroke(p *Player) {
	if p.Finances.Passive*100 >= p.Finances.Expenses*brokeCovered {
		g.noteLoss(p, lossBroke, 0, "")
	}
}

// carryComebacks keeps the mark to beat in step with what leaving The Grind does to everything somebody owns. Leaving is not a recovery.
func (p *Player) carryComebacks() {
	for i := range p.Comebacks {
		if p.Comebacks[i].Kind == lossBusiness {
			p.Comebacks[i].Mark *= outerIncomeMultiple
		}
	}
}

// seeComebacks gives the points for every recovery there has been. They are kept, whatever happens afterwards.
func (g *Game) seeComebacks() {
	if g.state.Encore != nil {
		return
	}
	for _, p := range g.state.Players {
		for i := range p.Comebacks {
			c := &p.Comebacks[i]
			if c.Back || !g.hasRecovered(p, c) {
				continue
			}
			c.Back = true
			p.remember(Moment{Kind: momentBack, Round: g.state.Race.Round, Amount: c.Points, What: c.Kind})
			g.log(p.ID, fmt.Sprintf("%s has come back from %s: %d points.", p.Name, lossWords[c.Kind], c.Points))
			g.tell(Happening{Kind: saysCameBack, PlayerID: p.ID, Result: c.Kind, Amount: c.Points})
		}
	}
}

var lossWords = map[string]string{lossBusiness: "losing a business", lossCase: "losing in court", lossBroke: "going broke"}

func (g *Game) hasRecovered(p *Player, c *Comeback) bool {
	switch c.Kind {
	case lossBusiness:
		return p.thingsPay() >= c.Mark
	case lossCase:
		owes := slices.ContainsFunc(g.court.debts, func(d debt) bool { return d.from == p.ID && d.ref == c.ref })
		return !owes && p.Fame != nil && p.Fame.Reputation >= c.Mark
	}
	return p.Ring == ringOuter
}

func (p *Player) cameBack() int {
	sum := 0
	for _, c := range p.Comebacks {
		if c.Back {
			sum += c.Points
		}
	}
	return sum
}
