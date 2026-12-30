//go:build balance

package game

import "testing"

// advisedTo is a bot with a mind of its own about tax, and an ordinary one about everything else.
func advisedTo(kinds map[string]int) policy {
	return func(g *Game, me *Player) Action {
		card := g.state.Card
		if g.state.Phase == phaseCard && g.state.TurnID == me.ID && me.Ring == ringOuter && card.Tax.waits() {
			if does, minds := kinds[g.advice.kind]; minds {
				if card.Tax.Costs[does] > me.Cash {
					does = adviceNo
				}
				return Action{Type: "answer", Option: does}
			}
		}
		return asBot(g, me)
	}
}

// compared plays one way against another from both seats, and says how often the first wins.
func compared(t *testing.T, games int, what string, a, b policy) float64 {
	t.Helper()
	first, second := contest(t, games, a, b), contest(t, games, b, a)
	won := (first[0].winRate() + second[1].winRate()) / 2
	t.Logf("%s wins %.1f%% of %d games", what, won, 2*games)
	return won
}

func TestHonestPlanningPays(t *testing.T) {
	const games = 1_500
	if won := compared(t, games, "taking every ordinary plan rather than none", advisedTo(map[string]int{advicePlan: adviceYes}), advisedTo(map[string]int{advicePlan: adviceNo})); won <= 50 {
		t.Error("the dull advice does not pay")
	}
	if won := compared(t, games, "joining every scheme rather than none", advisedTo(map[string]int{adviceScheme: adviceYes}), advisedTo(map[string]int{adviceScheme: adviceNo})); won >= 50 {
		t.Error("artificial schemes pay")
	}
}

// confesses hides everything it can, and owns up on the turn it has its dream or is asked.
func confesses(g *Game, me *Player) Action {
	if g.state.Phase == phaseRoll && g.state.TurnID == me.ID && me.hides() && me.hasDream() {
		return Action{Type: "tellMinistry"}
	}
	return advisedTo(map[string]int{adviceHide: adviceYes})(g, me)
}

// brazen hides everything it can, and never answers a letter.
func brazen(g *Game, me *Player) Action {
	a := advisedTo(map[string]int{adviceHide: adviceYes})(g, me)
	if a.Type == "tellMinistry" {
		asking := me.Taxes.asking
		me.Taxes.asking = false
		a = asBot(g, me)
		me.Taxes.asking = asking
	}
	return a
}

func TestEvasionLoses(t *testing.T) {
	const games = 1_500
	declares := advisedTo(map[string]int{adviceHide: adviceNo})
	if won := compared(t, games, "always evading rather than declaring", brazen, declares); won >= 50 {
		t.Error("evasion pays")
	}
	if won := compared(t, games, "evading and then owning up rather than declaring", confesses, declares); won > 51 {
		t.Error("evasion pays for somebody who owns up later")
	}
}
