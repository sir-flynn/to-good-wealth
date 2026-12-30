//go:build balance

package game

import (
	"testing"
)

// putsAside is a bot that sets its tax aside from the first letter on.
func putsAside(g *Game, me *Player) Action {
	if m := me.Ministry; m != nil && !m.Saving && g.state.Phase == phaseRoll && g.state.TurnID == me.ID {
		return Action{Type: "setAside", Option: 1}
	}
	return asBot(g, me)
}

// putsNothingAside is one that never does.
func putsNothingAside(g *Game, me *Player) Action {
	if m := me.Ministry; m != nil {
		m.Saving = false
	}
	return asBot(g, me)
}

// hidesReturns puts every return in a drawer, and leaves it there.
func hidesReturns(g *Game, me *Player) Action {
	if card := g.state.Card; g.state.TurnID == me.ID && g.state.Phase == phaseCard && card.Return != nil && card.Tax.waits() {
		return Action{Type: "answer", Option: returnLater}
	}
	if m := me.Ministry; m != nil && m.Late != nil && g.state.Phase == phaseRoll {
		late := m.Late
		m.Late = nil
		a := asBot(g, me)
		m.Late = late
		return a
	}
	return asBot(g, me)
}

// quiet keeps the Ministry and the garage away.
func quiet(tax, cars bool) func(*Game) {
	return func(g *Game) {
		for _, p := range g.state.Players {
			if tax {
				p.Ministry, p.post.last = nil, g.state.TurnNo
			}
			if cars {
				p.wheels.asked = true
			}
		}
	}
}

// Tax and cars may make the way out of The Grind a tenth longer, and no more than that.
func TestTaxAndCarsLeaveAWayOut(t *testing.T) {
	const games, players = 400, 4
	type tally struct{ turns, out, fresh, ticks, decisions, letters int }
	play := func(also func(*Game)) (all tally) {
		ticked, fresh, asked := map[*Player]bool{}, 0, ""
		for seed := range uint64(games) {
			res := playBotsWith(t, seed, players, func(g *Game) {
				also(g)
				for _, p := range g.state.Players {
					if p.wheels.ticked && !ticked[p] {
						ticked[p] = true
						all.ticks++
					}
				}
				if r := g.state.LastRoll; r != nil && r.FreshStart != nil && r.Seq != fresh {
					fresh = r.Seq
					all.fresh++
				}
				if c := g.state.Card; c != nil && c.Kind == kindTax && c.ID != asked {
					asked = c.ID
					all.letters++
					if c.Tax != nil {
						all.decisions++
					}
				}
			})
			for _, n := range res.escapeTurns {
				all.turns += n
				all.out++
			}
		}
		return all
	}
	mean := func(a tally) float64 { return float64(a.turns) / float64(a.out) }
	none, cars, tax, both := play(quiet(true, true)), play(quiet(true, false)), play(quiet(false, true)), play(quiet(false, false))
	for _, line := range []struct {
		name string
		got  tally
	}{{"neither", none}, {"cars", cars}, {"tax", tax}, {"both", both}} {
		t.Logf("%-8s out after %.2f turns, %+v", line.name, mean(line.got), line.got)
	}
	t.Logf("one player in %.1f has a ticking engine", float64(games*players)/float64(both.ticks))
	if longer := mean(both)/mean(none)*100 - 100; longer > 10 {
		t.Errorf("the way out is %.1f%% longer", longer)
	}
	if more := tax.fresh - none.fresh; more*100 > 2*games {
		t.Errorf("tax brings on %d fresh starts in %d games", more, games)
	}
}

func TestSendingAReturnPays(t *testing.T) {
	const games = 1_500
	compare := func(what string, a, b policy) (won, sooner float64) {
		first, second := contest(t, games, a, b), contest(t, games, b, a)
		won = (first[0].winRate() + second[1].winRate()) / 2
		sooner = (first[1].escapeTurns() + second[0].escapeTurns() - first[0].escapeTurns() - second[1].escapeTurns()) / 2
		t.Logf("%s wins %.1f%% of games, and is out %.2f turns sooner", what, won, sooner)
		return won, sooner
	}
	won, sooner := compare("sending every return rather than hiding it", putsNothingAside, hidesReturns)
	if won <= 50 && sooner <= 0 {
		t.Error("hiding from the Ministry pays")
	}
	compare("setting tax aside rather than never doing so", putsAside, putsNothingAside) // for the final balance to judge
}
