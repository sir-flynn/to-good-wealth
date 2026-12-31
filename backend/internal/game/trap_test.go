package game

import "testing"

// squeezed plays a game in which the host borrows all the bank allows every turn, and counts how often a dearer price alone, from
// the bank's rate or from their score, took somebody from keeping up to falling behind.
func squeezed(t *testing.T, seed uint64) (host, bots, hostFresh, botFresh int) {
	t.Helper()
	g := newBotGame(t, seed, 4)
	must(t, g.Start("p0"))
	type before struct{ flow, loans, rest, passive int }
	look := func(p *Player) before {
		loans := 0
		for _, l := range p.Loans {
			loans += l.Balance
		}
		return before{p.Finances.Cashflow, loans, p.Finances.Expenses - p.ratedPayments(p.Rate), p.Finances.Passive}
	}
	for g.inPlay() && g.state.TurnNo < 800 {
		id := g.Pending()[0]
		a := g.BotAction(id)
		if id == "p0" && g.state.Phase == phaseRoll && g.player(id).Ring == ringInner {
			for g.Apply(id, Action{Type: "borrow", Amount: loanStep}) == nil {
			}
			a = g.IdleAction(id)
		}
		was, fresh := map[string]before{}, map[string]bool{}
		for _, p := range g.state.Players {
			was[p.ID], fresh[p.ID] = look(p), p.habits.freshStart
		}
		must(t, g.Apply(id, a))
		for _, p := range g.state.Players {
			b, now := was[p.ID], look(p)
			squeeze := p.Ring == ringInner && b.flow >= 0 && now.flow < 0 && b.loans == now.loans && b.rest == now.rest && b.passive == now.passive
			sunk := p.habits.freshStart && !fresh[p.ID]
			switch {
			case p.ID == "p0" && squeeze:
				host++
			case squeeze:
				bots++
			}
			switch {
			case p.ID == "p0" && sunk:
				hostFresh++
			case sunk:
				botFresh++
			}
		}
	}
	return host, bots, hostFresh, botFresh
}

func TestADearerPriceAloneRarelySinksAnybody(t *testing.T) {
	t.Parallel()
	const games = 200
	var n [4]int
	for seed := range uint64(games) {
		a, b, c, d := squeezed(t, seed)
		n[0], n[1], n[2], n[3] = n[0]+a, n[1]+b, n[2]+c, n[3]+d
	}
	t.Logf("%d games: squeezed below zero, reckless host %d and bots %d; fresh starts, host %d and bots %d", games, n[0], n[1], n[2], n[3])
	if n[0] > games*3/4 || n[1] > games/20 {
		t.Error("the bank lends more than people can carry once it gets dearer")
	}
}
