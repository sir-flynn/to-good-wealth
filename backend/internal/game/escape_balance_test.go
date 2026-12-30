//go:build balance

package game

import (
	"fmt"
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
			var tables [][]int // the same escapes, game by game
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
				tables = append(tables, r.escapeTurns)
			}
			mean, spread := meanByTable(tables)
			whole, _ := meanByTable([][]int{turns})
			seats := float64(games * players)
			t.Logf("%d games: %d of %d escaped (%.1f%%), after %.2f turns on average (give or take %.2f), median %d; a game lasts %.2f, median %d",
				games, len(escapes), games*players, 100*float64(len(escapes))/seats, mean, spread, median(escapes), whole, median(turns))
			for _, card := range []string{"company grow", "company float", "company close", "redundancy ", "splurge "} {
				t.Logf("%s: %.2f for each player", card, float64(met[card])/seats)
			}
		})
	}
}
