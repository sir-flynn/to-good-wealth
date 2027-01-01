//go:build balance

package game

import (
	"fmt"
	"slices"
	"testing"
)

// honoured is what came of the honours in one game.
type honoured struct {
	letters, taken, lost, callers int
	near                          int // players who reached the name it takes
	winner                        string
	rounds                        int
}

func playForHonours(t *testing.T, rt raceTable) honoured {
	t.Helper()
	var ended *Game
	near := map[string]bool{}
	seen := 0
	out := honoured{}
	rt.watch = func(g *Game) {
		ended = g
		for _, p := range g.state.Players {
			near[p.ID] = near[p.ID] || p.repute() >= g.state.Race.Worth.HonourFrom
		}
		for _, h := range g.state.Happenings {
			if h.Seq > seen {
				seen = h.Seq
				switch h.Kind {
				case saysHonoured:
					out.taken++
				case saysHonourLost:
					out.lost++
				}
			}
		}
	}
	r, err := playRace(rt)
	if err != nil {
		t.Error(err)
		return out
	}
	for _, p := range ended.state.Players {
		if p.honours.offered {
			out.letters++
		}
		if p.honours.visited {
			out.callers++
		}
	}
	for _, reached := range near {
		if reached {
			out.near++
		}
	}
	out.rounds, out.winner = r.rounds, ended.state.WinnerID
	return out
}

// TestHowOftenSomebodyIsHonoured measures that, and that the winner is never another than in the same game without any honours.
func TestHowOftenSomebodyIsHonoured(t *testing.T) {
	for _, length := range pickedBy("RACE_LENGTH", []string{raceShort, raceNormal, raceLong}) {
		for _, size := range pickedBy("RACE_PLAYERS", []string{"2", "3", "4", "5", "6"}) {
			t.Run(fmt.Sprintf("%s, %s players", length, size), func(t *testing.T) {
				t.Parallel()
				games := setting("RACE_GAMES", 600)
				all, none := make([]honoured, games), make([]honoured, games)
				for i, rt := range racesOf(raceTable{players: int(size[0] - '0'), length: length, headStart: true}, games) {
					all[i] = playForHonours(t, rt)
					rt.noHonours = true
					none[i] = playForHonours(t, rt)
				}
				count := func(is func(int) bool) float64 {
					n := 0
					for i := range games {
						if is(i) {
							n++
						}
					}
					return outOf(n, games)
				}
				near := 0
				for _, h := range all {
					near += h.near
				}
				t.Logf("somebody honoured %4.1f%%, two or more %4.1f%%, letter %4.1f%%, lost %4.1f%%, caller %4.1f%%; %.2f a game reach %d",
					count(func(i int) bool { return all[i].taken > 0 }), count(func(i int) bool { return all[i].taken > 1 }),
					count(func(i int) bool { return all[i].letters > 0 }), count(func(i int) bool { return all[i].lost > 0 }),
					count(func(i int) bool { return all[i].callers > 0 }), float64(near)/float64(games), honourFrom[length])
				t.Logf("middle game %d rounds, %d without", middleOf(all), middleOf(none))
				if other := count(func(i int) bool { return all[i].winner != none[i].winner }); other > 0 {
					t.Errorf("another winner in %.1f%% of games, though nothing here is worth a point", other)
				}
			})
		}
	}
}

func middleOf(games []honoured) int {
	var rounds []int
	for _, h := range games {
		rounds = append(rounds, h.rounds)
	}
	slices.Sort(rounds)
	return rounds[len(rounds)/2]
}
