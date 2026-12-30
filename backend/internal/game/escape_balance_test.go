//go:build balance

package game

import (
	"fmt"
	"math"
	"os"
	"strconv"
	"testing"
)

// TestHowLongTheGrindLasts only measures. It says how soon people leave The Grind and what they meet there, so that two versions of the
// rules can be compared. ESCAPE_GAMES sets how many games it plays.
func TestHowLongTheGrindLasts(t *testing.T) {
	games := 3_000
	if n, err := strconv.Atoi(os.Getenv("ESCAPE_GAMES")); err == nil {
		games = n
	}
	for _, players := range []int{2, 4} {
		t.Run(fmt.Sprintf("%d players", players), func(t *testing.T) {
			var escapes, turns []int
			met, last := map[string]int{}, ""
			for seed := range uint64(games) {
				r := playBotsWith(t, seed, players, func(g *Game) {
					c := g.state.Card
					if c == nil || c.ID == last {
						return
					}
					last = c.ID
					if p := g.player(g.state.TurnID); p.Ring == ringInner {
						met[c.Kind+" "+c.Effect]++
					}
				})
				escapes, turns = append(escapes, r.escapeTurns...), append(turns, r.turnsPerPlayer)
			}
			mean, spread := meanOf(escapes)
			whole, _ := meanOf(turns)
			t.Logf("%d games: %d of %d escaped, after %.2f turns on average (give or take %.2f), median %d; a game lasts %.2f, median %d",
				games, len(escapes), games*players, mean, spread, median(escapes), whole, median(turns))
			seats := float64(games * players)
			for _, card := range []string{"company grow", "company float", "company close", "redundancy ", "splurge "} {
				t.Logf("%s: %.2f for each player", card, float64(met[card])/seats)
			}
		})
	}
}

// meanOf is the average, and how far luck alone may have moved it nineteen times in twenty.
func meanOf(values []int) (mean, spread float64) {
	for _, v := range values {
		mean += float64(v)
	}
	mean /= float64(len(values))
	for _, v := range values {
		spread += (float64(v) - mean) * (float64(v) - mean)
	}
	return mean, 1.96 * math.Sqrt(spread) / float64(len(values))
}
