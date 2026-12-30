package game

import "fmt"

const (
	walkPoints  = 10 // for freedom, where earning the way out brings 20
	walkPayday  = 100_000
	nearlyEarns = 90 // percent of its expenses that a bot must already make to stay and earn the rest
)

// mayWalk reports whether somebody still in The Grind could leave it now, whatever they earn.
func (g *Game) mayWalk(p *Player) bool {
	c := g.state.Closing
	return c != nil && c.Left <= doorRounds && p.Ring == ringInner && g.state.Phase == phaseRoll && g.state.TurnID == p.ID
}

// goNow walks out of The Grind while the door is open. Everything comes too, by the same rules as for anybody else.
func (g *Game) goNow(p *Player) error {
	switch {
	case p.Ring != ringInner:
		return refuse("you are already out")
	case !g.mayWalk(p):
		return refuse("the door opens for the last %d rounds, before you roll", doorRounds)
	}
	p.walked = true
	g.log(p.ID, fmt.Sprintf("%s walked out of The Grind by the open door.", p.Name))
	g.crossOver(p, walkPayday)
	g.askGrounds(p) // the court sits out here, and this may be the last turn on which it takes a case
	return nil
}

// botLeaves takes the door, unless a bot is so nearly free that staying may bring twice the points. There is no staying in the last round.
func (g *Game) botLeaves(p *Player) (Action, bool) {
	return Action{Type: "goNow"}, g.mayWalk(p) && (g.state.Closing.Left == 1 || p.Finances.Passive*100 < p.Finances.Expenses*nearlyEarns)
}
