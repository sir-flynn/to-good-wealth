package game

import "testing"

func TestEveryChangeInCashHasItsReason(t *testing.T) {
	reasons := map[string]bool{}
	for seed := range uint64(8) {
		g := newBotGame(t, seed, 2+int(seed%4))
		must(t, g.Start("p0"))
		for g.inPlay() {
			before := map[string]int{}
			for _, p := range g.state.Players {
				before[p.ID], p.CashMoves = p.Cash, []CashMove{}
			}
			id := g.Pending()[0]
			must(t, g.Apply(id, g.BotAction(id)))
			for _, p := range g.state.Players {
				explained := 0
				for _, move := range p.CashMoves {
					explained += move.Change
					reasons[move.Why] = true
					if move.Why == "" || move.Change == 0 {
						t.Fatalf("an empty reason: %+v", move)
					}
				}
				if len(p.CashMoves) < maxCashMoves && p.Cash-before[p.ID] != explained {
					t.Fatalf("%s's cash moved by %d, but %+v", p.Name, p.Cash-before[p.ID], p.CashMoves)
				}
			}
		}
	}
	for _, why := range []string{"Payday", "Bank loan", "First payday in The Good Life"} {
		if !reasons[why] {
			t.Errorf("never saw %q", why)
		}
	}
}

func TestCashMovesKeepOnlyTheLatest(t *testing.T) {
	p := &Player{Cash: 100}
	for i := range maxCashMoves + 3 {
		p.pay(i, "Payday")
	}
	equal(t, "kept", len(p.CashMoves), maxCashMoves)
	equal(t, "newest", p.CashMoves[maxCashMoves-1].Change, maxCashMoves+2)
}
