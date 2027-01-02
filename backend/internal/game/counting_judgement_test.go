//go:build balance

package game

import (
	"slices"
	"testing"
)

const judgementGames = 12_000 // fewer leave the closest of these to luck

func dearestAnswer(g *Game, p *Player) int {
	costs, best := g.state.Card.Publicity.Costs, 0
	for i, c := range costs {
		if c <= p.Cash && (costs[best] > p.Cash || c > costs[best]) {
			best = i
		}
	}
	return best
}

func free(g *Game, _ *Player) int { return slices.Index(g.state.Card.Publicity.Costs, 0) }

func payIfAble(g *Game, p *Player) int {
	if g.state.Card.Publicity.Costs[answerRight] <= p.Cash {
		return answerRight
	}
	return answerLeave
}

func readLetter(g *Game, p *Player) int {
	if g.letter.real {
		return payIfAble(g, p)
	}
	return answerLeave
}

// prepared puts every preparation in place, or takes them all away. Whoever they married stays as they were met: a discreet partner is worth
// a good deal more than a smaller problem.
func prepared(yes bool) func(*Player) {
	n := 0
	if yes {
		n = savedPaydays
	}
	return func(p *Player) {
		d := &p.deeds
		d.insuredHome, d.insuredFirm, d.insuredAny, d.saved, d.vetted, d.fixes, d.gifts = yes, yes, yes, n, n, n, n
	}
}

func TestReadingAndPreparingPay(t *testing.T) {
	habits := []habit{
		{name: "as a bot"},
		{name: "reads well", problem: func(g *Game, p *Player) int { return g.bestAnswer(p, p.Cash) }},
		{name: "always free", problem: free},
		{name: "always the dearest", problem: dearestAnswer},
		{name: "prepared", prepare: prepared(true)},
		{name: "unprepared", prepare: prepared(false)},
		{name: "reads letters", letter: readLetter},
		{name: "pays every letter", letter: payIfAble},
		{name: "leaves every letter", letter: func(*Game, *Player) int { return answerLeave }},
	}
	contested, held, won := make([]int, len(habits)), make([]int, len(habits)), make([]int, len(habits))
	t.Run("games", func(t *testing.T) { // which waits for all of them
		for i, h := range habits {
			t.Run(h.name, func(t *testing.T) {
				t.Parallel()
				for seed := range uint64(judgementGames) {
					r := playCounted(t, seed, 4, h)
					if r.won {
						won[i]++
					}
					if r.first && r.dreams > 1 {
						contested[i]++
						if r.won {
							held[i]++
						}
					}
				}
			})
		}
	})
	lead, all := map[string]float64{}, map[string]float64{}
	for i, h := range habits {
		lead[h.name], all[h.name] = percentOf(held[i], contested[i]), percentOf(won[i], judgementGames)
		t.Logf("%-20s first and contested: won %.1f%% of %d; over all games %.1f%%", h.name, lead[h.name], contested[i], all[h.name])
	}
	for what, ok := range map[string]bool{
		"reading well should win at least 70%":                      lead["reads well"] >= 70,
		"the free answer every time should win at most 40%":         lead["always free"] <= 40,
		"the dearest every time should be 10 points behind reading": lead["reads well"]-lead["always the dearest"] >= 10,
		"preparing should be worth 8 points":                        lead["prepared"]-lead["unprepared"] >= 8,
		"reading letters should beat paying them all by a point":    all["reads letters"]-all["pays every letter"] >= 1,
		"reading letters should beat leaving them all by a point":   all["reads letters"]-all["leaves every letter"] >= 1,
	} {
		if !ok {
			t.Error(what)
		}
	}
}
