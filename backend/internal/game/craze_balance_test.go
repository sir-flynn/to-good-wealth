//go:build balance

package game

import (
	"fmt"
	"math/rand/v2"
	"slices"
	"testing"
)

const (
	balanceGames = 12_000 // fewer leave the closest of the limits to luck
	famousRound  = 14
	legacyRound  = 18
)

// forced plays a game of bots in which p1 is made famous at a chosen round, and nobody else ever is. Act may answer for them.
func forced(t *testing.T, seed uint64, players, round int, strike func(*Game, *Player), act func(*Game, *Player) (Action, bool)) bool {
	t.Helper()
	g := newBotGame(t, seed, players)
	must(t, g.Start("p0"))
	g.craze.used = true
	for struck := false; g.inPlay() && g.state.TurnNo <= players*simTurnsPerPlayer; {
		if !struck && g.round+1 >= round {
			struck = true
			strike(g, g.player("p1"))
		}
		p := g.player(g.Pending()[0])
		a := g.BotAction(p.ID)
		if card := g.state.Card; p.ID == "p1" && card != nil && card.Craze != nil && card.unanswered() {
			if own, ok := act(g, p); ok {
				a = own
			}
		}
		must(t, g.Apply(p.ID, a))
	}
	return g.state.WinnerID == "p1"
}

func strikeP1(g *Game, p *Player) { g.craze.struck = p.ID }

// answersAs plays the three turns as a reader would, and leaves the last card to a bot. With too little to set it up, it does the sofas.
func answersAs(how reader, rng *rand.Rand) func(*Game, *Player) (Action, bool) {
	return func(g *Game, p *Player) (Action, bool) {
		x := p.Craze
		if x.Left == 0 {
			return Action{}, false
		}
		step, option, roll := crazeTurns-x.Left, 0, rng.Float64()
		for i, odds := range how(step, x.story.Turns[step], g.craze.version) {
			if roll < odds {
				option = i
				break
			}
			roll -= odds
		}
		if p.Cash+g.state.Card.Craze.Answers[option].Cash < 0 {
			option = 1
		}
		return Action{Type: "answer", Option: option}, true
	}
}

// eachPercent plays every variant over the same games at once, and gives how often p1 won each, in percent.
func eachPercent(t *testing.T, names []string, win func(t *testing.T, variant int, seed uint64) bool) []float64 {
	t.Helper()
	wins := make([]int, len(names))
	t.Run("games", func(t *testing.T) { // which waits for all of them
		for i, name := range names {
			t.Run(name, func(t *testing.T) {
				t.Parallel()
				for seed := range uint64(balanceGames) {
					if win(t, i, seed) {
						wins[i]++
					}
				}
			})
		}
	})
	out := make([]float64, len(names))
	for i, name := range names {
		out[i] = float64(wins[i]) * 100 / balanceGames
		t.Logf("%-28s won %.1f%%", name, out[i])
	}
	return out
}

// Money by round 17 counts for more with two players than with four, so that is where sums that are too generous show first.
func TestFameIsWorthHavingButDoesNotDecideTheGame(t *testing.T) {
	names := []string{"never famous", "a bot", "right 3 times in 4", "reads everything right", "guesses", "biggest payment"}
	readers := []reader{nil, nil, rightThisOften(0, 0.75), rightThisOften(0, 1), rightThisOften(0, 1.0/3), biggestPayment}
	for _, want := range []struct {
		players                         int
		low, high, mostPerfect, guesses float64
	}{{4, 22, 32, 37, 19}, {2, 47, 57, 62, 44}} {
		t.Run(fmt.Sprintf("%d players", want.players), func(t *testing.T) {
			got := eachPercent(t, names, func(t *testing.T, i int, seed uint64) bool {
				strike, act := strikeP1, func(*Game, *Player) (Action, bool) { return Action{}, false }
				if i == 0 {
					strike = func(*Game, *Player) {}
				}
				if readers[i] != nil {
					act = answersAs(readers[i], rand.New(rand.NewPCG(seed, 15)))
				}
				return forced(t, seed, want.players, famousRound, strike, act)
			})
			careful, perfect, guesses, biggest := got[2], got[3], got[4], got[5]
			if careful < want.low || careful > want.high {
				t.Errorf("right 3 times in 4 wins %.1f%%, want %.0f to %.0f%%", careful, want.low, want.high)
			}
			if perfect > want.mostPerfect {
				t.Errorf("perfect reading wins %.1f%%, want at most %.0f%%", perfect, want.mostPerfect)
			}
			if guesses < want.guesses {
				t.Errorf("guessing wins %.1f%%, want at least %.0f%%", guesses, want.guesses)
			}
			if biggest >= careful {
				t.Errorf("taking the biggest payment wins %.1f%%, and careful reading %.1f%%", biggest, careful)
			}
		})
	}
}

// lastRungs are how long fame may have lasted when somebody is asked what becomes of it. The first is not one: it has faded by then.
var lastRungs = []struct {
	name string
	rung int
}{{"half an hour", 1}, {"an hour", 2}, {"for good", 3}}

func TestNoLastChoiceIsAlwaysRight(t *testing.T) {
	for _, lasted := range lastRungs {
		names := []string{crazeKept, crazeSold, crazeGiven}
		if lasted.rung < len(content().craze.Ladder)-1 {
			names = names[:2] // it can only be given away once it has lasted for good
		}
		reached := func(g *Game, p *Player) {
			g.becomeFamous(p)
			p.Craze.reach(lasted.rung)
			p.Craze.Left = 0
		}
		for _, players := range []int{2, 4} {
			t.Run(fmt.Sprintf("%s, %d players", lasted.name, players), func(t *testing.T) {
				got := eachPercent(t, names, func(t *testing.T, i int, seed uint64) bool {
					return forced(t, seed, players, famousRound+crazeTurns, reached, func(*Game, *Player) (Action, bool) {
						return Action{Type: "answer", Option: i}, true
					})
				})
				if gap := slices.Max(got) - slices.Min(got); gap > 8 {
					t.Errorf("the endings win %.1f points apart, want at most 8", gap)
				}
			})
		}
	}
}
