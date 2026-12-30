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

// Moving away is meant for somebody about to sell a large business, and not for a landlord.
func TestLivingAbroadSuitsSomeAndNotOthers(t *testing.T) {
	const games = 1_500
	goes, stays := advisedTo(map[string]int{adviceAbroad: adviceYes}), advisedTo(map[string]int{adviceAbroad: adviceNo})
	compared(t, games, "moving abroad whenever asked rather than staying", goes, stays)
	for _, kind := range []string{kindBusiness, kindProperty} {
		// Everybody has one big thing of this kind, which has gained a million, and sells it five paydays from the start of The Good Life.
		alter := func(mind policy) policy {
			return func(g *Game, me *Player) Action {
				if tx := me.Taxes; me.Ring == ringOuter && tx != nil && me.holding("test") == nil && !tx.had("test") {
					tx.met = append(tx.met, "test")
					me.Holdings = append(me.Holdings, Holding{ID: "test", Kind: kind, Class: "cafe", Name: "A big thing", Price: 1_000_000, Worth: 6_000_000, Base: 1_000_000, Cashflow: 200_000, Qty: 1, Stage: stageListed, brought: true, Plot: me.freePlot()})
					me.refresh()
					tx.paydays = abroadAfter
				}
				idle := g.state.Phase == phaseRoll && g.state.TurnID == me.ID && me.Ring == ringOuter
				if idle && me.Taxes.had("test") && !me.Taxes.had(adviceAbroad) {
					g.advise(me, adviceAbroad, content().advice.Abroad.offer)
					return mind(g, me)
				}
				if idle && me.holding("test") != nil && me.Taxes.had(adviceAbroad) {
					return Action{Type: "quickSale", HoldingID: "test"}
				}
				return mind(g, me)
			}
		}
		compared(t, 400, "moving abroad before selling a big "+kind, alter(goes), alter(stays))
	}
}
