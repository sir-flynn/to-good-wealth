package game

import (
	"cmp"
	"slices"
)

// openTheQuarters opens them one by one at the final count, from the Harbour round, with everybody's last money. From then on they are points.
// Somebody level with the strongest keeps what they ran before the money came.
func (g *Game) openTheQuarters() []Opened {
	g.countQuarters() // a case may have closed something
	behind := make([][]Strength, quarterCount+1)
	for _, p := range g.state.Players {
		if q, adds := g.backs(p); q > 0 { // all of them before any is opened, as they go by what everybody could see
			behind[q] = append(behind[q], Strength{PlayerID: p.ID, Money: adds})
		}
	}
	g.after.opened = []Opened{}
	for i := range g.state.Quarters {
		q := &g.state.Quarters[i]
		o := Opened{ID: q.ID, WasID: q.RunnerID, Strengths: g.withMoney(q.ID, behind[q.ID])}
		o.RunnerID = runs(o.Strengths, q.RunnerID)
		q.RunnerID, q.Strengths = o.RunnerID, o.Strengths
		g.after.opened = append(g.after.opened, o)
		g.after.opened[i].Order = orderOf(g.standings())
	}
	return g.after.opened
}

// withMoney is what everybody has in a quarter once their last money stands behind it, strongest first. The money of somebody whose things
// there lose more than they bring has to make up for that before it counts.
func (g *Game) withMoney(quarter int, behind []Strength) []Strength {
	all := []Strength{}
	for _, p := range g.state.Players {
		money := 0
		if i := slices.IndexFunc(behind, func(s Strength) bool { return s.PlayerID == p.ID }); i >= 0 {
			money = behind[i].Money
		}
		if pays := p.paysIn(quarter) + money; pays > 0 {
			all = append(all, Strength{PlayerID: p.ID, Pays: pays, Money: money})
		}
	}
	slices.SortStableFunc(all, func(a, b Strength) int { return cmp.Compare(b.Pays, a.Pays) })
	return all
}

// quartersWon is how many of the opened quarters a player runs. There are none before the final count.
func (g *Game) quartersWon(p *Player) int {
	n := 0
	for _, o := range g.after.opened {
		if o.RunnerID == p.ID {
			n++
		}
	}
	return n
}
