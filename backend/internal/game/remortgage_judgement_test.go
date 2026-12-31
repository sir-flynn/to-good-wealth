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
				return Action{Type: "remortgage", HoldingID: r.ID, Owed: r.Quotes[n-1].Owed}
			}
		}
	}
	return neverRemortgage(g, me)
}

// whileBuildingCredit keeps a small bank loan running until the score is Excellent, as a person who wants a bigger mortgage would.
func whileBuildingCredit(move remortgager) remortgager {
	return func(g *Game, me *Player) Action {
		building := me.Ring == ringInner && g.state.Phase == phaseRoll && bandOf(me.Credit.Score) != creditBands[len(creditBands)-1]
		bank := me.loan(bankLoanID)
		if building && bank == nil && me.Credit.Cooling == 0 && me.bankLimit() >= loanStep {
			return Action{Type: "borrow", Amount: loanStep}
		}
		a := move(g, me)
		if !building || a.Type != "repay" || a.LoanID != bankLoanID {
			return a
		}
		if bank.Balance == loanStep {
			return Action{Type: "roll", Dice: g.botDice(me)}
		}
		a.Amount = min(a.Amount, bank.Balance-loanStep)
		return a
	}
}

func judgeRemortgage(g *Game, me *Player) Action { return g.BotAction(me.ID) }

// Remortgaging should be a choice: grabbing all of it at once must not be a way to win, and nor should a bot's judgement cost it games.
// Bots seldom reach a good score, so it is also tried by somebody who sets out to. More games would move these figures by about a
// point, so only a clear difference fails.
func TestRemortgagingIsNotAnAutomaticMove(t *testing.T) {
	manyGames(t)
	const games, players = 2_000, 4
	policies := []struct {
		name string
		move remortgager
		wins int
	}{
		{name: "never", move: neverRemortgage},
		{name: "always", move: alwaysRemortgage},
		{name: "judgement", move: judgeRemortgage},
		{name: "good credit, never", move: whileBuildingCredit(neverRemortgage)},
		{name: "good credit, always", move: whileBuildingCredit(alwaysRemortgage)},
	}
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
	const clear = games * 3 / 100
	if always > never+clear || judged < never-clear {
		t.Errorf("wins: never %d, always %d, judgement %d", never, always, judged)
	}
	if never, always := policies[3].wins, policies[4].wins; always > never+clear {
		t.Errorf("wins with good credit: never %d, always %d", never, always)
	}
}

func winsWith(t *testing.T, seed uint64, players int, move remortgager) bool {
	t.Helper()
	g := newBotGame(t, seed, players)
	must(t, g.Start("p0"))
	for g.inPlay() && g.state.TurnNo <= players*simTurnsPerPlayer {
		p := g.player(g.Pending()[0])
		var a Action
		if p.ID == "p1" {
			a = ifLent(g, p, move(g, p))
		} else {
			a = neverRemortgage(g, p)
		}
		must(t, g.Apply(p.ID, a))
	}
	return g.state.WinnerID == "p1"
}
