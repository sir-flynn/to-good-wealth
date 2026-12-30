//go:build balance

package game

import (
	"fmt"
	"testing"
)

const endingGames = 400

// TestHowGamesEnd only measures: how much the first dream decides, how often the lead changes after it, and what everybody ends up with.
func TestHowGamesEnd(t *testing.T) {
	for _, players := range []int{2, 3, 4, 6} {
		t.Run(fmt.Sprintf("%d players", players), func(t *testing.T) {
			t.Parallel()
			var leads, kept, turns, changes []int
			seats := make([]int, players)
			why := map[string]int{}
			won, firsts, contested, held, dreamless, lately, changed, free, reached, inside, walked := 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
			for seed := range uint64(endingGames) {
				var ended *Game
				leader, before, moves, waiting := "", "", 0, map[string]bool{}
				r := playBotsWith(t, seed, players, func(g *Game) {
					ended = g
					c := g.state.Closing
					if c == nil {
						return
					}
					now := g.standings() // the test may look while they are sealed
					if leader == "" && c.Why == closingDream {
						leads = append(leads, now[0].Total-now[1].Total)
						for _, p := range g.state.Players {
							waiting[p.ID] = p.Ring == ringOuter && !p.hasDream()
						}
					}
					if leader != "" && leader != now[0].PlayerID {
						moves++
					}
					if leader = now[0].PlayerID; c.Left > 1 {
						before = leader
					}
				})
				if !r.won {
					continue
				}
				s := ended.state
				won++
				turns, changes = append(turns, r.turnsPerPlayer), append(changes, moves)
				seats[r.winningSeat]++
				why[s.Closing.Why]++
				if moves > 0 {
					changed++
				}
				if before != s.WinnerID {
					lately++
				}
				dreams := 0
				for _, p := range s.Players {
					kept = append(kept, p.keeps())
					if p.hasDream() {
						dreams++
					}
					if waiting[p.ID] {
						free++
						if p.hasDream() {
							reached++
						}
					}
					if p.walked {
						walked++
					}
					if p.Ring == ringInner {
						inside++
					}
				}
				if !s.Winner.Bought {
					dreamless++
				}
				first := s.WinnerID == s.Closing.FirstID
				if first {
					firsts++
				}
				if dreams > 1 {
					contested++
					if first {
						held++
					}
				}
			}
			t.Logf("%d of %d games ended, %v; turns each %s", won, endingGames, why, spread(turns))
			t.Logf("the first to a dream won %d%%, and %d%% of the %d in which somebody else had one too; leading by %s that day", firsts*100/won, held*100/max(1, contested), contested, spread(leads))
			t.Logf("the lead changed after the first dream in %d%%, and in the last round in %d%%", changed*100/won, lately*100/won)
			t.Logf("of those in The Good Life that day %d%% got a dream; won without one %d%%", reached*100/max(1, free), dreamless*100/won)
			t.Logf("what carries on: %s points; by the door %d%% of players, never out %d%%", spread(kept), walked*100/(won*players), inside*100/(won*players))
			t.Logf("wins by seat %v", seats)
		})
	}
}
