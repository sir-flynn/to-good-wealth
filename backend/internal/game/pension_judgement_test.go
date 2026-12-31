package game

import "testing"

type saver func(p *Player) int

// soloSaver counts the turns a bot takes to win with a pension policy of its own, across the table from someone who is asleep. The flag
// never walks, which would hide how slow the slowest policy is.
func soloSaver(t *testing.T, seed uint64, policy saver) (turns, escape int, pot Pension) {
	t.Helper()
	g := newBotGame(t, seed, 2)
	for _, p := range g.state.Players {
		must(t, g.SetDream(p.ID, pickByTerms(g).ID))
	}
	must(t, g.SetHeadStart("p0", false)) // with it The Grind is so short that paying in the most costs less than half a turn
	must(t, g.Start("p0"))
	g.state.Race.Walks = noFlag
	me := g.player("p1")
	for g.inPlay() && g.state.TurnNo <= 2*simTurnsPerPlayer {
		id := g.Pending()[0]
		a := g.IdleAction(id)
		if id == me.ID {
			a = botWithPension(g, me, policy)
		}
		must(t, g.Apply(id, a))
		if escape == 0 && me.Ring == ringOuter {
			escape = g.state.TurnNo / 2
		}
	}
	return g.state.TurnNo / 2, escape, me.Pension
}

func botWithPension(g *Game, me *Player, policy saver) Action {
	if g.state.Phase == phaseRoll && me.Ring == ringInner {
		rate := policy(me)
		own, _ := me.contribution(rate)
		if rate != me.Pension.Rate && own <= me.Finances.Cashflow+me.Finances.Pension {
			return Action{Type: "pension", Amount: rate}
		}
	}
	a := g.BotAction(me.ID)
	if a.Type == "pension" {
		keep := me.Pension.Rate // look past the bot's own wish to its next move
		me.Pension.Rate = botPensionRate(me)
		a = g.BotAction(me.ID)
		me.Pension.Rate = keep
	}
	return a
}

// Always paying in the most has to be a mistake, and choosing when to pay in has to do at least as well as the rest. Two sets of 1,500 games
// can differ by half a turn on what always paying the most costs, so there are more of them. Over these 8,000 judgement beat never
// bothering by 0.7 of a turn and always paying the most by 2.1.
func TestJudgementPaysInAPension(t *testing.T) {
	manyGames(t)
	const games = 8_000
	plans := []struct {
		name  string
		rate  saver
		turns float64
	}{
		{name: "nothing", rate: func(*Player) int { return 0 }},
		{name: "always the match", rate: func(*Player) int { return pensionMatched }},
		{name: "always the most", rate: func(*Player) int { return pensionMaxRate }},
		{name: "judgement", rate: botPensionRate},
	}
	t.Run("plans", func(t *testing.T) { // the group waits for all of them
		for i := range plans {
			t.Run(plans[i].name, func(t *testing.T) {
				t.Parallel()
				plan, total, left := &plans[i], 0, 0
				var paid []int
				for seed := range uint64(games) {
					won, escape, pot := soloSaver(t, seed, plan.rate)
					total, left, paid = total+won, left+escape, append(paid, pot.Paid)
				}
				plan.turns = float64(total) / games
				mid := median(paid)
				t.Logf("won in %.2f turns, left The Grind after %.2f, pension paid a median of %s and at most %s",
					plan.turns, float64(left)/games, pounds(mid), pounds(paid[games-1]))
			})
		}
	})
	nothing, match, most, judged := plans[0].turns, plans[1].turns, plans[2].turns, plans[3].turns
	if judged > nothing+0.5 || judged > match+0.5 || judged > most-2 {
		t.Errorf("judgement took %.2f turns, nothing %.2f, the match %.2f, the most %.2f", judged, nothing, match, most)
	}
}
