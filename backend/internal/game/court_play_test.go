package game

import (
	"fmt"
	"math/rand/v2"
	"testing"
)

// checkCourt is what must be true of every case, however a game is played.
func checkCourt(t *testing.T, g *Game) {
	t.Helper()
	open, owing := map[string]bool{}, map[string]int{}
	held := map[string]int{}
	for _, s := range g.state.Suits {
		if (s.Phase == suitOver) != (s.Outcome != nil) || s.Settle < 0 || s.Sorry < 0 || s.Costs < 0 || s.Lose < 0 {
			t.Fatalf("impossible case: %+v", s)
		}
		if s.Phase == suitOver {
			if s.Outcome.Facts == nil || s.Outcome.Changes == nil {
				t.Fatalf("a nil list: %+v", s.Outcome)
			}
			continue
		}
		if g.player(s.FromID) == nil || g.player(s.ToID) == nil || open["to "+s.ToID] || open["from "+s.FromID] {
			t.Fatalf("a case with nobody in it, or one too many: %+v", g.state.Suits)
		}
		open["to "+s.ToID], open["from "+s.FromID] = true, true
		if g.Mine(s.FromID).Evidence[s.ID] == "" || g.Mine(s.ToID).Evidence[s.ID] == "" {
			t.Fatalf("somebody does not know what they kept: %+v", s)
		}
		held[s.FromID]++
		held[s.ToID]++
	}
	for _, d := range g.court.debts {
		if d.amount <= 0 || g.player(d.from) == nil {
			t.Fatalf("bad debt: %+v", d)
		}
		owing[d.from] += d.amount
	}
	for _, p := range g.state.Players {
		asked := 0
		for _, gr := range p.Grounds {
			if gr.Left < 1 || gr.Left > groundTurns || gr.Harm <= 0 || g.player(gr.ByID) == nil || g.Mine(p.ID).Evidence[gr.ID] == "" {
				t.Fatalf("bad grounds: %+v", gr)
			}
			if !gr.Waits {
				asked++
			}
		}
		if asked > 1 {
			t.Fatalf("%s is asked %d things at once", p.ID, asked)
		}
		if n := len(p.mine.Evidence); n != held[p.ID]+len(p.Grounds) {
			t.Fatalf("%s has %d facts for %d cases and %d grounds", p.ID, n, held[p.ID], len(p.Grounds))
		}
		if p.Owing != owing[p.ID] {
			t.Fatalf("%s owes %d, and the state says %d", p.ID, owing[p.ID], p.Owing)
		}
		if g.court.taken[p.ID] < 0 || g.court.taken[p.ID] > mostTaken*max(leastScale, p.Scale) || g.court.shamed[p.ID] > mostShamed {
			t.Fatalf("the court has taken %d and %d points from %s", g.court.taken[p.ID], g.court.shamed[p.ID], p.ID)
		}
	}
}

// harmSomebody does a wrong now and then, as the rules that cause them will.
func harmSomebody(rng *rand.Rand, g *Game, oneIn int) {
	if rng.IntN(oneIn) > 0 {
		return
	}
	kinds := []string{groundWorks, groundStaff, groundStay, groundUnpaid}
	players := g.state.Players
	g.wrong(kinds[rng.IntN(len(kinds))], players[rng.IntN(len(players))], players[rng.IntN(len(players))], nil)
	g.takeStock(g.state.TurnID)
}

// Everybody is soon out of The Grind, so that there is plenty for the court to do, and people come, go, dither and send nonsense.
func TestRandomPlayKeepsTheCourtInOrder(t *testing.T) {
	t.Parallel()
	results := map[string]int{}
	for seed := range uint64(12) {
		t.Run(fmt.Sprintf("seed %d", seed), func(t *testing.T) {
			rng := rand.New(rand.NewPCG(seed, 41))
			g := newBotGame(t, seed, 2+int(seed%5))
			must(t, g.Start("p0"))
			for _, p := range g.state.Players[1:] {
				sendOut(p, 300_000)
				g.becomeKnown(p)
			}
			seen := map[string]bool{}
			for range 1_500 {
				if !g.inPlay() {
					break
				}
				harmSomebody(rng, g, 6)
				checkCourt(t, g)
				id := g.Pending()[0]
				p := g.player(id)
				switch rng.IntN(5) {
				case 0:
					g.SetConnected(id, !p.Connected)
				case 1:
					before := snapshot(t, g)
					a := Action{Type: []string{"sue", "forgive", "plead", "roll"}[rng.IntN(4)], Ref: fmt.Sprintf("case-%d", rng.IntN(g.court.last+2)), Option: rng.IntN(6) - 2, Dice: 2}
					if len(p.Grounds) > 0 && rng.IntN(2) == 0 {
						a.Ref = p.Grounds[rng.IntN(len(p.Grounds))].ID
					}
					if s := g.caseToAnswer(p); s != nil && rng.IntN(2) == 0 {
						a.Type, a.Ref = "plead", s.ID
					}
					if g.Apply(id, a) != nil && snapshot(t, g) != before {
						t.Fatal("a refused move changed the game")
					}
				case 2:
					must(t, g.PlayFor(id))
				default:
					must(t, g.Apply(id, g.BotAction(id)))
				}
				checkCourt(t, g)
				checkInvariants(t, g)
				for _, s := range g.state.Suits {
					if s.Outcome != nil && !seen[s.ID] {
						seen[s.ID] = true
						results[s.Outcome.Result]++
					}
				}
				if len(g.state.Players) > 2 && rng.IntN(500) == 0 {
					g.RemovePlayer(g.state.Players[rng.IntN(len(g.state.Players))].ID)
					checkCourt(t, g)
				}
			}
		})
	}
	t.Logf("cases ended: %v", results)
	for _, how := range []string{endSettled, endSorry, endWon, endLost} {
		if results[how] == 0 {
			t.Errorf("no case ended with %q", how)
		}
	}
}

// Bot games with plenty of harm in them are still won, and none waits for ever on an answer.
func TestBotGamesWithTheCourtAreWon(t *testing.T) {
	for seed := range uint64(12) {
		rng := rand.New(rand.NewPCG(seed, 43))
		cases := 0
		r := playBotsWith(t, 100+seed, 2+int(seed%5), func(g *Game) {
			harmSomebody(rng, g, 12)
			checkCourt(t, g)
			cases = g.court.last
		})
		if !r.won {
			t.Errorf("seed %d was not won, with %d cases", seed, cases)
		}
		if cases == 0 && seed%5 > 0 { // two people may hardly be in The Good Life together
			t.Errorf("seed %d: nobody at a table of %d had a case to bring", seed, 2+seed%5)
		}
	}
}
