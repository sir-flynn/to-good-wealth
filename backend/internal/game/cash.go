package game

import "slices"

const maxCashMoves = 8

// pay changes a player's cash and notes what for. Nothing else may touch it once a game has started, so that the reason for any
// change can always be found.
func (p *Player) pay(change int, why string) {
	if change == 0 {
		return
	}
	p.Cash += change
	p.CashMoves = append(p.CashMoves, CashMove{Change: change, Why: why})
	if extra := len(p.CashMoves) - maxCashMoves; extra > 0 {
		p.CashMoves = slices.Delete(p.CashMoves, 0, extra)
	}
}
