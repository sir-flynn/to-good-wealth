package game

import "slices"

const botAfterFirst = 3 // times as likely to go for a quarter of whoever is in front as for any other

// botBacking is where a bot has its last money stand, going only by what everybody can see: behind a quarter that somebody's money could take
// from it, or one that its own would win. It draws one of those, so that nobody can read it.
func (g *Game) botBacking(p *Player) Action {
	first := g.leaderBut(p)
	var open []int
	for q := 1; q <= quarterCount && !p.unaware; q++ {
		runner := g.runnerOf(q)
		switch {
		case runner == p.ID:
			if g.couldLose(p, q) {
				open = append(open, q)
			}
		case !g.wouldWin(p, q, p.backing.strength()):
		case runner != "" && runner == first:
			open = append(open, slices.Repeat([]int{q}, botAfterFirst)...)
		default:
			open = append(open, q)
		}
	}
	if len(open) == 0 {
		return Action{Type: "done"}
	}
	return Action{Type: "backQuarter", Option: open[g.rng.IntN(len(open))]}
}

// leaderBut is whoever of everybody else has the most points, with what they have in hand.
func (g *Game) leaderBut(p *Player) string {
	first, most := "", -1
	for _, s := range g.state.Scores {
		if has := s.Total + s.InHand; s.PlayerID != p.ID && has > most {
			first, most = s.PlayerID, has
		}
	}
	return first
}

// couldLose reports whether the money that everybody can see somebody else to have would take a quarter from its runner.
func (g *Game) couldLose(p *Player, quarter int) bool {
	return slices.ContainsFunc(g.state.Players, func(o *Player) bool {
		return o.ID != p.ID && o.Ring == ringOuter && o.paysIn(quarter)+o.Cash/moneyPer > p.paysIn(quarter)
	})
}
