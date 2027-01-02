package server

import (
	"slices"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// personMove is what a careful person would do next, judged only from the state their screen is given.
func personMove(state *game.State, id string) map[string]any {
	me := state.Players[slices.IndexFunc(state.Players, func(p *game.Player) bool { return p.ID == id })]
	switch state.Phase {
	case "roll":
		for _, s := range state.Suits {
			if s.ToID == id && s.Phase == "served" {
				return map[string]any{"type": "plead", "ref": s.ID, "option": 0}
			}
		}
		for _, loan := range me.Loans {
			if me.Ring == "inner" && me.Cash >= loan.Balance+me.Finances.Expenses {
				return map[string]any{"type": "repay", "loanId": loan.ID, "amount": loan.Balance}
			}
		}
		dice := 1
		if me.Ring == "outer" {
			dice = 2
		}
		return map[string]any{"type": "roll", "dice": dice}
	case "choose":
		if me.Cash >= 11_000 {
			return map[string]any{"type": "choose", "size": "big"}
		}
		return map[string]any{"type": "choose", "size": "small"}
	}
	card := state.Card
	worthIt := false
	switch card.Kind {
	case "property", "business":
		worthIt = card.Cashflow*100 >= card.Cost*4
	case "visit", "giving", "venture":
		worthIt = me.Ring == "outer"
	case "dream":
		dream := state.Dreams[slices.IndexFunc(state.Dreams, func(d game.Dream) bool { return d.ID == me.DreamID })]
		worthIt = state.Outer[me.Pos].DreamID == me.DreamID && len(me.Stamps) >= dream.Stamps
	}
	if worthIt && !card.Taken && state.TurnID == id && me.Cash >= card.Cost {
		return map[string]any{"type": "buy"}
	}
	return map[string]any{"type": "done"}
}
