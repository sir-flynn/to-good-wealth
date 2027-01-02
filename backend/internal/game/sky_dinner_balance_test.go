//go:build balance

package game

import (
	"fmt"
	"testing"
)

// dined is what came of the dinner in one game.
type dined struct {
	asked, went bool
	winner      string
	rounds      int
}

func playForDinner(t *testing.T, rt raceTable) dined {
	t.Helper()
	var ended *Game
	out := dined{}
	rt.watch = func(g *Game) {
		ended = g
		for _, p := range g.state.Players {
			out.asked = out.asked || p.dinner.invitation != nil
			out.went = out.went || p.dinner.table != nil
		}
	}
	r, err := playRace(rt)
	if err != nil {
		t.Error(err)
		return out
	}
	out.rounds, out.winner = r.rounds, ended.state.WinnerID
	return out
}

// declines answers an invitation with a no, and otherwise plays as a bot does.
var declines = kind{name: "declines", move: func(_ *Game, _ *Player, a Action) Action {
	if a.Type == "answerInvitation" {
		a.Option = dinnerNo
	}
	return a
}}

// TestHowOftenSomebodyIsAskedToDinner measures that, and how often the winner is another than in the same game without it.
// People are played by bots, which accept 9 times in 10 and sit anywhere.
func TestHowOftenSomebodyIsAskedToDinner(t *testing.T) {
	for _, length := range pickedBy("RACE_LENGTH", []string{raceShort, raceNormal, raceLong}) {
		for _, size := range pickedBy("RACE_PLAYERS", []string{"2", "3", "4", "5", "6"}) {
			for _, people := range []bool{true, false} {
				who := map[bool]string{true: "people", false: "one person among bots"}[people]
				t.Run(fmt.Sprintf("%s, %s players, %s", length, size, who), func(t *testing.T) {
					t.Parallel()
					games := setting("RACE_GAMES", 400)
					asked, went, other, refused := 0, 0, 0, 0
					for _, rt := range racesOf(raceTable{players: int(size[0] - '0'), length: length, headStart: true, people: people}, games) {
						without := playForDinner(t, rt)
						rt.dinners = true
						with := playForDinner(t, rt)
						if !with.asked {
							if with.winner != without.winner || with.rounds != without.rounds {
								t.Errorf("seed %d: another game, though nobody was asked", rt.seed)
							}
							continue
						}
						asked++
						if with.went {
							went++
						}
						if with.winner != without.winner {
							other++
						}
						rt.kinds = map[string]kind{}
						for i := range rt.players {
							rt.kinds[fmt.Sprintf("p%d", i)] = declines
						}
						if declined := playForDinner(t, rt); declined.winner != without.winner || declined.rounds != without.rounds {
							refused++
						}
					}
					t.Logf("asked in %4.1f%%, went in %4.1f%%, another winner in %4.2f%%", outOf(asked, games), outOf(went, games), outOf(other, games))
					if often := outOf(asked, games); length == raceNormal && (often < 18 || often > 28) || length == raceShort && often >= 13 {
						t.Errorf("somebody is asked in %.1f%% of games", often)
					}
					if outOf(other, games) > 100.0/30 {
						t.Errorf("another winner in %.1f%% of games, want at most 1 in 30", outOf(other, games))
					}
					if refused > 0 {
						t.Errorf("another game in %d of them, though everybody declined", refused)
					}
				})
			}
		}
	}
}
