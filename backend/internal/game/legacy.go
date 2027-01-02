package game

import "fmt"

const (
	labelPlainBill  = "Plain bill"
	labelHalfLetter = "Half-price letter"
)

// changeTheRules leaves something behind for the whole table: every bill, and the cost of putting a letter right, is halved for the rest of the game.
func (g *Game) changeTheRules(p *Player) {
	s := &g.state
	s.Legacy = &Legacy{
		Name: p.Craze.Name, Line: p.Craze.story.Line, By: p.Name, ByID: p.ID, Colour: p.Colour, Turn: s.TurnNo,
		Worth: content().craze.Ladder[p.Craze.rung].Sold,
	}
	relabel(s.Inner, kindBill, labelPlainBill)
	relabel(s.Outer, kindSetback, labelHalfLetter)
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
	g.log(p.ID, savingLine(g.state.Legacy, p, saved, what))
}

// noteLetterSaving tells somebody what it took off a letter from the Ministry. It stays out of what the table has saved, which would tell
// the others that the letter asked for money, and how much.
func (g *Game) noteLetterSaving(p *Player, saved int, what string) {
	if saved != 0 {
		g.logPrivately(p, savingLine(g.state.Legacy, p, saved, what), "")
	}
}

func savingLine(l *Legacy, p *Player, saved int, what string) string {
	return fmt.Sprintf("%s took %s off %s's %s.", l.Name, pounds(saved), p.Name, what)
}
