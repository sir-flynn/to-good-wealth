package game

import "slices"

const (
	botTrustsSigns = 0 // with no more warning signs than this, a bot says yes without a check
	botChecksSigns = 2 // with no more than this, it pays for one. Beyond that it walks away
)

// warnings counts the clues that are warning signs, as any player could from the words on the card.
func (a *Approach) warnings() int {
	n, c := 0, content().approach
	for _, clue := range a.Clues {
		odd := slices.ContainsFunc(c.Clues, func(known clueContent) bool {
			return known.Key == clue.Key && slices.ContainsFunc(known.Odd, func(o oddClue) bool { return o.Text == clue.Text })
		})
		if odd || slices.ContainsFunc(c.False.Clues, func(s Sign) bool { return s.Text == clue.Text && s.Note != "" }) {
			n++
		}
	}
	return n
}

// botApproach plays by the clues, never by the truth.
func botApproach(p *Player, card *Card) Action {
	a, spare := card.Approach, p.Cash-card.Cost-botReserve(p)/2
	signs := a.warnings()
	switch {
	case !card.undecided() || spare < 0:
	case a.Check != nil && a.Check.Clean, signs <= botTrustsSigns:
		return Action{Type: "buy"}
	case a.Check == nil && signs <= botChecksSigns && spare >= a.Fee:
		return Action{Type: "check"}
	}
	return Action{Type: "done"}
}
