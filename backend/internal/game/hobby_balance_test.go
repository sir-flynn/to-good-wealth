//go:build balance

package game

import (
	"fmt"
	"math"
	"os"
	"strconv"
	"testing"
)

// TestHowManyTurnsTheGrindTakes only measures: how many turns it takes to leave The Grind, over enough games to see a change of one in a
// hundred. GRIND_GAMES says how many at each size of table.
func TestHowManyTurnsTheGrindTakes(t *testing.T) {
	games := 3_000
	if n, err := strconv.Atoi(os.Getenv("GRIND_GAMES")); err == nil {
		games = n
	}
	for _, players := range []int{2, 4} {
		t.Run(fmt.Sprintf("%d players", players), func(t *testing.T) {
			t.Parallel()
			out, sum, squares := 0, 0, 0
			for seed := range uint64(games) {
				r := playBotsWith(t, seed, players, func(*Game) {})
				for _, turn := range r.escapeTurns {
					out, sum, squares = out+1, sum+turn, squares+turn*turn
				}
			}
			mean := float64(sum) / float64(out)
			spread := math.Sqrt(float64(squares)/float64(out) - mean*mean)
			t.Logf("%d of %d left The Grind, after %.2f turns, give or take %.2f", out, games*players, mean, 2*spread/math.Sqrt(float64(out)))
		})
	}
}

// TestHowOftenHobbiesAndHardMonthsCome only measures, over 400 games of four bots.
func TestHowOftenHobbiesAndHardMonthsCome(t *testing.T) {
	const games, players = 400, 4
	offers, joined, finished, hard := 0, 0, 0, 0
	for seed := range uint64(games) {
		met, took, done, asked := map[string]int{}, map[string]bool{}, map[string]bool{}, map[string]bool{}
		playBotsWith(t, seed, players, func(g *Game) {
			for _, p := range g.state.Players {
				met[p.ID] = len(p.hobbiesMet)
				if h := p.Hobby; h != nil {
					took[p.ID+h.ID] = true
					if h.Done {
						done[p.ID+h.ID] = true
					}
				}
				if p.tight.asked {
					asked[p.ID] = true
				}
			}
		})
		for _, n := range met {
			offers += n
		}
		joined, finished, hard = joined+len(took), finished+len(done), hard+len(asked)
	}
	each := func(n int) float64 { return float64(n) / games / players }
	t.Logf("each player: %.2f offers of a hobby, %.2f joined, %.2f finished, and %.2f hard months", each(offers), each(joined), each(finished), each(hard))
}
