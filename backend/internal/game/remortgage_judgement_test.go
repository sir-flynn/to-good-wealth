package game

import "testing"

// remortgager is how somebody uses remortgaging: it may swap a bot's move for another.
type remortgager func(g *Game, me *Player) Action

func neverRemortgage(g *Game, me *Player) Action {
	me.Remortgages = nil
	a := g.BotAction(me.ID)
	me.refresh()
	return a
}

// alwaysRemortgage takes the most the bank offers as soon as it is offered, on anything.
func alwaysRemortgage(g *Game, me *Player) Action {
	if me.ID == g.state.TurnID && g.state.Phase != phaseChoose {
		for _, r := range me.Remortgages {
			if n := len(r.Quotes); n > 0 {
				return Action{Type: "remortgage", HoldingID: r.ID, Amount: r.Quotes[n-1].Amount}
			}
		}
	}
	return neverRemortgage(g, me)
}

func judgeRemortgage(g *Game, me *Player) Action { return g.BotAction(me.ID) }

// Remortgaging should be a choice: grabbing all of it at once must not be a way to win, and nor should a bot's judgement cost it games.
// A thousand more games would move these figures by about a point, so only a clear difference fails.
func TestRemortgagingIsNotAnAutomaticMove(t *testing.T) {
	const games, players = 2_000, 4
	policies := []struct {
		name string
		move remortgager
		wins int
	}{{name: "never", move: neverRemortgage}, {name: "always", move: alwaysRemortgage}, {name: "judgement", move: judgeRemortgage}}
	t.Run("policies", func(t *testing.T) { // the group waits for all of them
		for i := range policies {
			policy := &policies[i]
			t.Run(policy.name, func(t *testing.T) {
				t.Parallel()
				for seed := range uint64(games) {
					if winsWith(t, seed, players, policy.move) {
						policy.wins++
					}
				}
				t.Logf("won %.1f%% of games against bots that never do", float64(policy.wins)*100/games)
			})
		}
	})
	never, always, judged := policies[0].wins, policies[1].wins, policies[2].wins
	const clear = games * 4 / 100
	if always > never+clear || judged < never-clear {
		t.Errorf("wins: never %d, always %d, judgement %d", never, always, judged)
	}
}

func winsWith(t *testing.T, seed uint64, players int, move remortgager) bool {
	t.Helper()
	g := newBotGame(t, seed, players)
	must(t, g.Start("p0"))
	for g.inPlay() && g.state.TurnNo <= players*simTurnsPerPlayer {
		p := g.player(g.Pending()[0])
		a := Action{}
		if p.ID == "p1" {
			a = move(g, p)
		} else {
			a = neverRemortgage(g, p)
		}
		must(t, g.Apply(p.ID, a))
	}
	return g.state.WinnerID == "p1"
}
