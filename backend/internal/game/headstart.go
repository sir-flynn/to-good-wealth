package game

import "slices"

const (
	headStartPays    = 600 // a month that the two things pay between them, whatever the job
	headStartPercent = 10  // and this much of what it spends
	headStartClose   = 5   // percent either side of that, among which the pair is drawn
	headStartRounds  = 5   // in which nobody may sell them
)

// headStartGoal is what the two things pay between them. Everything is multiplied by 100 on the way out while the rungs stay where they are,
// so with a plain share of what each job spends, the best paid won nearly twice as often as the rest.
func headStartGoal(spends int) int { return headStartPays + spends*headStartPercent/100 }

// headStart gives somebody two businesses or properties from the ordinary packs, with the deposits already paid. A pilot
// begins with bigger things than a barista, though not by as much as a pilot earns more.
func (g *Game) headStart(p *Player) {
	pairs := headStartPairs(headStartGoal(p.Finances.Expenses))
	for _, d := range pick(g, pairs) {
		card := g.cardFor(d)
		p.holding(g.addAsset(p, &card)).Tied = true
	}
	p.refresh()
}

// headStartPairs are all the pairs that come close enough to paying so much, or whichever comes closest.
func headStartPairs(goal int) [][2]deal {
	sound := slices.DeleteFunc(slices.Concat(content().small, content().big), func(d deal) bool {
		return d.Kind == kindShares || d.Cashflow <= 0 || d.Worth > 0 && d.Worth < d.Price
	})
	var close [][2]deal
	var closest [2]deal
	least := -1
	for i, a := range sound {
		for _, b := range sound[i+1:] {
			off := max(a.Cashflow+b.Cashflow-goal, goal-a.Cashflow-b.Cashflow)
			if off*100 <= goal*headStartClose {
				close = append(close, [2]deal{a, b})
			}
			if least < 0 || off < least {
				closest, least = [2]deal{a, b}, off
			}
		}
	}
	if len(close) == 0 {
		return [][2]deal{closest}
	}
	return close
}

// untie lets everybody sell what they began with, once the first rounds are over.
func (g *Game) untie() {
	if g.state.Race.Round != headStartRounds+1 {
		return
	}
	for _, p := range g.state.Players {
		for i := range p.Holdings {
			p.Holdings[i].Tied = false
		}
	}
}
