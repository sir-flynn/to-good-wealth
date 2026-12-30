//go:build balance

package game

import (
	"math/rand/v2"
	"testing"
)

// TestWhatTheCourtDoes only measures. The rules that do the harm are not all here yet, so it does some at random.
func TestWhatTheCourtDoes(t *testing.T) {
	for _, players := range []int{2, 4, 6} {
		pleas, results := map[int]int{}, map[string]int{}
		sued, forgiven, games := 0, 0, 100
		for seed := range uint64(games) {
			rng := rand.New(rand.NewPCG(seed, 47))
			g := newBotGame(t, seed, players)
			must(t, g.Start("p0"))
			seen := map[string]bool{}
			for g.inPlay() && g.state.TurnNo <= players*simTurnsPerPlayer {
				harmSomebody(rng, g, 12)
				id := g.Pending()[0]
				a := g.BotAction(id)
				switch a.Type {
				case "sue":
					sued++
				case "forgive":
					forgiven++
				case "plead":
					pleas[a.Option]++
				}
				must(t, g.Apply(id, a))
				for _, s := range g.state.Suits {
					if s.Outcome != nil && !seen[s.ID] {
						seen[s.ID] = true
						results[s.Outcome.Result]++
					}
				}
			}
		}
		t.Logf("%d players: %.1f cases a game; %d sued and %d let go; settle, sorry, fight %d, %d, %d; ended %v",
			players, float64(sued)/float64(games), sued, forgiven, pleas[pleadSettle], pleas[pleadSorry], pleas[pleadFight], results)
	}
}
