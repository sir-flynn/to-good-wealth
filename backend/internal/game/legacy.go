package game

import "fmt"

const (
	legacyPoints = 20 // for giving it to everybody, as much as for leaving The Grind

	labelPlainBill   = "Plain bill"
	labelHalfSetback = "Half a setback"
)

// changeTheRules leaves something behind for the whole table: every bill and every setback is halved for the rest of the game.
func (g *Game) changeTheRules(p *Player) {
	s := &g.state
	s.Legacy = &Legacy{
		Name: p.Craze.Name, Line: p.Craze.story.Line, By: p.Name, ByID: p.ID, Colour: p.Colour, Turn: s.TurnNo,
		Worth: content().craze.Ladder[p.Craze.rung].Sold,
	}
	relabel(s.Inner, kindBill, labelPlainBill)
	relabel(s.Outer, kindSetback, labelHalfSetback)
}

func relabel(spaces []Space, kind, label string) {
	for i := range spaces {
		if spaces[i].Kind == kind {
			spaces[i].Label = label
		}
	}
}

// billCost is what a bill comes to today, and how much of it has been taken off.
func (g *Game) billCost(printed int) (due, saved int) { return g.halved(printed) }

// setbackLoss is the same for a setback that takes a share of somebody's cash.
func (g *Game) setbackLoss(cash, percent int) (lost, saved int) {
	return g.halved(cash * percent / 100)
}

func (g *Game) halved(cost int) (due, saved int) {
	if g.state.Legacy == nil {
		return cost, 0
	}
	saved = cost / 2
	return cost - saved, saved
}

// noteSaving adds to what it has saved the table so far. What says which kind of cost it was.
func (g *Game) noteSaving(p *Player, saved int, what string) {
	if saved == 0 {
		return
	}
	g.state.Legacy.Saved += saved
	g.log(p.ID, fmt.Sprintf("%s took %s off %s's %s.", g.state.Legacy.Name, pounds(saved), p.Name, what))
}
