//go:build balance

package game

import (
	"fmt"
	"testing"
)

// ahead is how far on a player is: anybody in The Good Life by their payday, and the rest by how much of their costs are covered.
func ahead(p *Player) int {
	if p.Ring == ringOuter {
		return 1_000_000 + p.OuterIncome
	}
	return p.Finances.Passive * 1_000 / p.Finances.Expenses
}

func TestTheGiftDoesNotUpsetTheGame(t *testing.T) {
	for _, players := range []int{2, 3, 4, 6} {
		t.Run(fmt.Sprintf("%d players", players), func(t *testing.T) {
			t.Parallel()
			var lengths, leads [2]int
			for i, changed := range []bool{false, true} {
				var turns []int
				wins, picks := map[terms]int{}, map[terms]int{}
				for seed := range uint64(balanceGames) {
					leader := ""
					r := playBotsWith(t, seed, players, func(g *Game) {
						g.craze.used = true
						if leader == "" && g.round+1 >= legacyRound {
							best := g.state.Players[0]
							for _, p := range g.state.Players {
								if ahead(p) > ahead(best) {
									best = p
								}
							}
							leader = best.ID
							if changed { // by nobody at the table, so that nobody has the points for it
								g.changeTheRules(&Player{Craze: &Craze{Name: "The Plain Bill"}})
							}
						}
					})
					turns = append(turns, r.turnsPerPlayer)
					if r.won {
						wins[r.winningTerms]++
					}
					for d, n := range r.picks {
						picks[d] += n
					}
					if r.winnerID == leader {
						leads[i]++
					}
				}
				lengths[i] = median(turns)
				if changed {
					checkDreamOdds(t, wins, picks)
				}
			}
			before, after := float64(leads[0])*100/balanceGames, float64(leads[1])*100/balanceGames
			t.Logf("median game %d turns each, then %d; the leader at round %d won %.1f%%, then %.1f%%", lengths[0], lengths[1], legacyRound, before, after)
			if lengths[1] < lengths[0]-5 {
				t.Errorf("the median game went from %d to %d turns each", lengths[0], lengths[1])
			}
			if after > before+3 {
				t.Errorf("the leader went from winning %.1f%% to %.1f%%", before, after)
			}
		})
	}
}
