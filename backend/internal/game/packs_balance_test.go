//go:build balance

package game

import (
	"slices"
	"testing"
)

// TestWhatThePacksAreWorth has one player at each table choose the pack in a way of their own, among ordinary bots, and counts how often
// those who choose by position open each. RACE_WAYS picks some of the ways.
func TestWhatThePacksAreWorth(t *testing.T) {
	games := setting("RACE_GAMES", 2_000)
	for _, start := range pickedBy("RACE_START", []string{"with", "without"}) {
		for _, length := range pickedBy("RACE_LENGTH", lengths) {
			for _, players := range sizes(t) {
				for _, k := range []kind{{name: "ordinary bot"}, byPosition(), alwaysBig(), alwaysSmall()} {
					if some := pickedBy("RACE_WAYS", nil); some != nil && !slices.Contains(some, k.name) {
						continue
					}
					o, _ := plays1(t, raceTable{players: players, length: length, headStart: start == "with"}, k, games)
					t.Logf("%-7s %-6s %d players  %-22s %.3f of a share, give or take %.3f; out %5.1f%%, in round %.1f; broke %.1f%%", start, length, players, k.name, o.share, o.luck, o.out, o.round, o.broke)
				}
			}
		}
	}
}

// TestHowOftenAPackIsOpened counts the opportunities in The Grind, and who opens what.
func TestHowOftenAPackIsOpened(t *testing.T) {
	for _, players := range sizes(t) {
		for _, k := range []kind{{name: "ordinary bot"}, byPosition()} {
			games := setting("RACE_GAMES", 2_000)
			tables := racesOf(raceTable{players: players, length: raceNormal, headStart: true}, games)
			seen, big := make([]int, games), make([]int, games)
			for i := range tables {
				move := k.move
				tables[i].kinds = map[string]kind{"p1": {move: func(g *Game, p *Player, a Action) Action {
					if move != nil {
						a = move(g, p, a)
					}
					if a.Type == "choose" {
						if seen[i]++; a.Size == sizeBig {
							big[i]++
						}
					}
					return a
				}}}
			}
			playRaces(t, tables)
			opportunities, bigs := 0, 0
			for i := range seen {
				opportunities, bigs = opportunities+seen[i], bigs+big[i]
			}
			t.Logf("%d players  %-14s %.1f opportunities each, %.0f%% of them the big pack", players, k.name, float64(opportunities)/float64(games), outOf(bigs, opportunities))
		}
	}
}
