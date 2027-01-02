//go:build balance

package game

import (
	"fmt"
	"testing"
)

const goodLifeGames = 500

// TestHowLongTheGoodLifeLasts only measures. It says how soon dreams come once somebody has left The Grind, so that two versions of the
// rules can be compared on the same games.
func TestHowLongTheGoodLifeLasts(t *testing.T) {
	for _, players := range []int{2, 4, 6} {
		t.Run(fmt.Sprintf("%d players", players), func(t *testing.T) {
			t.Parallel()
			var lasts, waits, firsts, paydays, turns, escapes []int
			owners, another, won := 0, 0, 0
			for seed := range uint64(goodLifeGames) {
				began := map[string]int{}
				var ended *Game
				r := playBotsWith(t, seed, players, func(g *Game) {
					ended = g
					for _, p := range g.state.Players {
						if p.EscapedTurn > 0 && began[p.ID] == 0 {
							began[p.ID] = p.EscapedTurn
							paydays = append(paydays, p.OuterIncome)
						}
					}
				})
				if !r.won {
					continue
				}
				won++
				turns, escapes = append(turns, r.turnsPerPlayer), append(escapes, r.escapeTurns...)
				first, dream := ended.state.TurnNo, ended.state.TurnNo
				for _, p := range ended.state.Players {
					if p.EscapedTurn > 0 {
						first = min(first, p.EscapedTurn)
					}
					if p.hasDream() {
						dream = min(dream, p.DreamTurn)
						waits = append(waits, (p.DreamTurn-p.EscapedTurn)/players)
					}
				}
				lasts, firsts = append(lasts, (ended.state.TurnNo-first)/players), append(firsts, dream/players)
				if r.firstWon {
					owners++
				}
				if r.dreams > 1 {
					another++
				}
			}
			t.Logf("%d of %d games won; %d turns each, leaving The Grind at %d", won, goodLifeGames, median(turns), median(escapes))
			t.Logf("The Good Life lasts %s turns each, from the first arrival to the end", spread(lasts))
			t.Logf("from arriving to the dream, %s; the first dream of a game comes at %s", spread(waits), spread(firsts))
			t.Logf("first payday %s", spread(paydays))
			t.Logf("the first to a dream won %d%%; somebody else got theirs in %d%%", owners*100/won, another*100/won)
		})
	}
}

// spread is the middle of some figures, with one in ten below and one in ten above.
func spread(values []int) string {
	mid := median(values) // which sorts them
	return fmt.Sprintf("%d (%d to %d)", mid, values[len(values)/10], values[len(values)*9/10])
}
