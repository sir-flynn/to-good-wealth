package room

import (
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// resultsOn counts what a card has told the player since it was dealt. The rules allow each of these once a card, so giving
// time to read every one cannot be used to hold up the table.
func resultsOn(card *game.Card) int {
	if card == nil {
		return 0
	}
	n := 0
	for _, told := range []bool{
		card.Haggle != nil,
		card.Approach != nil && card.Approach.Check != nil,
		card.Approach != nil && card.Approach.Reveal != nil,
		answered(card),
	} {
		if told {
			n++
		}
	}
	if card.Casino != nil {
		n += game.CasinoSpins - card.Casino.Spins // never more than one evening has
		if card.Casino.Lesson != "" {
			n++
		}
	}
	return n
}

// answered tells whether a card has asked its player something, and shown what came of the answer.
func answered(card *game.Card) bool {
	return card.Publicity != nil && card.Publicity.Outcome != nil || card.Craze != nil && card.Craze.Outcome != nil || card.Repair != nil && card.Repair.Outcome != nil ||
		card.Car != nil && card.Car.Outcome != nil || card.Tax != nil && card.Tax.Outcome != nil
}

// spun tells whether the wheel at the casino has turned, which has to be seen as an answer has to be read.
func spun(card *game.Card) bool { return card.Casino != nil && card.Casino.Last != nil }

// noteResults starts the time to read a result when it first appears.
func (r *Room) noteResults(card *game.Card, now time.Time) {
	if n := resultsOn(card); n > r.step.results {
		r.step.results, r.step.resultAt = n, now
	}
}

// readDue is the soonest the server may move on from the latest result, for the player whose choice led to it.
func (r *Room) readDue(id string) time.Time {
	if id != r.step.key.turnID || r.step.results == 0 {
		return time.Time{}
	}
	return r.step.resultAt.Add(r.timings.ReadResult)
}
