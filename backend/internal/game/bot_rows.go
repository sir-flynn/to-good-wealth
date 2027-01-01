package game

import "slices"

const (
	botSigns       = 90 // percent of contracts worth signing that a bot takes
	botSignsFor    = 3  // paydays to come, without which it takes no contract
	botExpectsRow  = 85 // percent of contracts in a normal game that the papers reach before the last lap does
	botGoesHalfway = 20 // percent of notices
)

// botRow signs nearly every contract that is worth the trouble by the figures on its card. It reads a notice rightly two times in three, by a
// guess of its own, so that what one bot does is no sure sign to anybody else.
func (g *Game) botRow(p *Player, card *Card) (Action, bool) {
	if p.ID != g.state.TurnID || !card.Row.waits() {
		return Action{}, false
	}
	a := Action{Type: "answer", Ref: card.Row.RowID}
	if card.Row.Step == rowContract {
		if g.paydaysLeft(p) < botSignsFor || !card.Row.worthSigning() || !g.chance(botSigns) {
			a.Option = rowRefuse
		}
		return a, true
	}
	careful, halfway, hopeful := card.Row.byRisk()
	worried := g.rows.strong == (g.rng.IntN(3) > 0)
	switch {
	case g.chance(botGoesHalfway):
		a.Option = halfway
	case worried:
		a.Option = careful
	default:
		a.Option = hopeful
	}
	return a, true
}

// worthSigning tells whether a contract is likely to pay more than the row will cost.
func (r *RowCard) worthSigning() bool {
	pays := r.Answers[rowSign]
	return (pays.Each*r.paydays-pays.Now)*100 > r.trouble*botExpectsRow
}

// byRisk finds the answers with the least, the middle and the most still to lose.
func (r *RowCard) byRisk() (careful, halfway, hopeful int) {
	order := []int{0, 1, 2}
	slices.SortFunc(order, func(a, b int) int { return r.Answers[a].If - r.Answers[b].If })
	return order[0], order[1], order[2]
}
