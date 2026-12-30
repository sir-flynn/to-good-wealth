//go:build balance

package game

import (
	"slices"
	"testing"
)

// answersVAT is a bot that always gives the same answers about VAT, by what is asked. Anything else it does as a bot.
func answersVAT(answers map[string]int) policy {
	return func(g *Game, me *Player) Action {
		c := g.state.Card
		if g.state.Phase == phaseCard && g.state.TurnID == me.ID && c.Tax.waits() {
			if option, ok := answers[c.VAT]; ok && c.VAT != "" {
				if c.Tax.Costs[option] > me.Cash {
					option = slices.Index(c.Tax.Costs, 0)
				}
				return Action{Type: "answer", Option: option}
			}
		}
		if me.till.late != nil && g.state.Phase == phaseRoll { // it goes on saying nothing
			late := me.till.late
			me.till.late = nil
			a := asBot(g, me)
			me.till.late = late
			return a
		}
		return asBot(g, me)
	}
}

// VAT comes to some players and not to others. With the returns and the letters there may be one decision in five turns, and the way out
// of The Grind may be a tenth longer than without VAT.
func TestVATLeavesAWayOut(t *testing.T) {
	const games, players = 500, 4
	type tally struct{ turns, out, fresh, grind, tax, soon int }
	asks, seats := map[string]int{}, map[string]bool{}
	play := func(vat bool) (all tally) {
		fresh, seen := 0, ""
		for seed := range uint64(games) {
			last := map[*Player]int{}
			res := playBotsWith(t, seed, players, func(g *Game) {
				for _, p := range g.state.Players {
					if !vat && p.Ring == ringInner {
						p.till.small, p.till.asked = 0, []string{askEarly, askNear}
						if p.VAT != nil {
							p.VAT.Line = 1 << 40
						}
					}
				}
				if r := g.state.LastRoll; r != nil && r.FreshStart != nil && r.Seq != fresh {
					fresh = r.Seq
					all.fresh++
				}
				c := g.state.Card
				if c == nil || c.ID == seen {
					return
				}
				seen = c.ID
				p := g.player(g.state.TurnID)
				if p.Ring == ringInner && c.Tax != nil {
					all.tax++
					if at, ok := last[p]; ok && (g.state.TurnNo-at)/players < letterRests {
						all.soon++
					}
					last[p] = g.state.TurnNo
				}
				if c.VAT != "" {
					asks[c.VAT]++
					seats[string(rune(seed))+p.ID] = seats[string(rune(seed))+p.ID] || c.VAT != squeeze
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
	without := play(false)
	t.Logf("asked without it: %v", asks)
	clear(asks)
	clear(seats)
	with := play(true)
	met := 0
	for _, in := range seats {
		if in {
			met++
		}
	}
	t.Logf("without VAT out after %.2f turns, %+v", mean(without), without)
	t.Logf("with it     out after %.2f turns, %+v", mean(with), with)
	t.Logf("%.0f%% of players meet it in The Grind; asked %v in %d seats", float64(met)*100/float64(games*players), asks, games*players)
	t.Logf("a tax decision every %.1f turns; %.1f%% came within %d turns of another", float64(with.turns)/float64(with.tax), float64(with.soon)*100/float64(with.tax), letterRests)
	if longer := mean(with)/mean(without)*100 - 100; longer > 10 {
		t.Errorf("the way out is %.1f%% longer", longer)
	}
	if with.tax*5 > with.turns {
		t.Error("more than one tax decision in five turns")
	}
}

// askedVAT plays the same games twice with bots, once for each way of answering, and keeps only those in which the question came up. Up to
// then the two are the same game. It returns how often each way won, and the turn on which it was out.
func askedVAT(t *testing.T, games, players int, about []string, a, b policy) (won, out [2]float64, asked int) {
	t.Helper()
	for seed := range uint64(games) {
		var wins, turns [2]float64
		came, seat := false, []string{"p0", "p1"}[seed%2] // from both seats, since going first helps
		for i, me := range []policy{a, b} {
			g := newBotGame(t, seed, players)
			must(t, g.Start("p0"))
			for g.inPlay() && g.state.TurnNo <= players*simTurnsPerPlayer {
				p := g.player(g.Pending()[0])
				play := asBot
				if p.ID == seat {
					play = me
					came = came || g.state.Phase == phaseCard && g.state.TurnID == p.ID && slices.Contains(about, g.state.Card.VAT)
				}
				must(t, g.Apply(p.ID, play(g, p)))
			}
			if g.state.WinnerID == seat {
				wins[i] = 1
			}
			turns[i] = float64(g.player(seat).EscapedTurn) / float64(players)
		}
		if !came {
			continue
		}
		asked++
		for i := range won {
			won[i] += wins[i]
			out[i] += turns[i]
		}
	}
	for i := range won {
		won[i] *= 100 / float64(asked)
		out[i] /= float64(asked)
	}
	return won, out, asked
}

func TestPreparingForVATPays(t *testing.T) {
	const games = 3_000
	with := func(early, near, due int) policy {
		return answersVAT(map[string]int{askEarly: early, askNear: near, askDue: due})
	}
	not := with(vatLeave, vatLeave, vatRegister)
	for _, c := range []struct {
		what  string
		about []string
		do    policy
	}{
		{"putting prices up", []string{askEarly}, with(0, vatLeave, vatRegister)},
		{"winning business customers", []string{askEarly}, with(1, vatLeave, vatRegister)},
		{"registering early", []string{askNear}, with(vatLeave, 0, vatRegister)},
		{"staying small", []string{askNear}, with(vatLeave, 1, vatRegister)},
		{"preparing at every chance", []string{askEarly, askNear}, with(0, 0, vatRegister)},
		{"leaving it in the drawer", []string{askDue}, with(vatLeave, vatLeave, vatDrawer)},
		{"splitting it", []string{askDue}, with(vatLeave, vatLeave, vatSplit)},
	} {
		t.Run(c.what, func(t *testing.T) {
			won, out, asked := askedVAT(t, games, 2, c.about, c.do, not)
			t.Logf("wins %.1f%% and is out after %.2f turns; without, %.1f%% and %.2f (%d games)", won[0], out[0], won[1], out[1], asked)
			if c.about[0] == askDue && won[0] > won[1]+3 { // a little room for luck
				t.Error("it pays not to register")
			}
		})
	}
}
