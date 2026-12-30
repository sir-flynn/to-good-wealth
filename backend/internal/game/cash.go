package game

import "slices"

const maxCashMoves = 8

// Where the money for a compulsory cost came from, besides the player's own cash.
const (
	moneyCover = "cover"
	moneyLoan  = "loan"
)

// pay changes a player's cash and notes what for. Nothing else may touch it once a game has started, so that the reason for any
// change can always be found.
func (p *Player) pay(change int, why string) { p.payToward(change, why, "") }

// payToward is the same for money found to meet the cost that is about to follow, so that the two can be told as one change.
func (p *Player) payToward(change int, why, source string) {
	if change == 0 {
		return
	}
	p.Cash += change
	if !p.Connected {
		p.Missed.note(change, why)
	}
	p.CashMoves = append(p.CashMoves, CashMove{Change: change, Why: why, Toward: source})
	if extra := len(p.CashMoves) - maxCashMoves; extra > 0 {
		p.CashMoves = slices.Delete(p.CashMoves, 0, extra)
	}
}
