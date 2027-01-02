//go:build balance

package game

import (
	"fmt"
	"maps"
	"math/rand/v2"
	"slices"
	"testing"
)

const repeatTables = 150

// tally counts what a table is shown of one kind over a game and its rematch.
type tally struct{ shown, again, fresh, known int }

// showing is what one table has seen of each kind in the game it is playing.
type showing map[string]map[string]int

func (s showing) add(kind, what string) {
	if s[kind] == nil {
		s[kind] = map[string]int{}
	}
	s[kind][what]++
}

// kindShown is the file a card came from, or "" for one that is meant to come round.
func (c *Card) kindShown() string {
	switch {
	case c.Kind == kindShares:
		return "shares"
	case c.Sayso:
		return "good deals"
	case c.Kind == kindProperty || c.Kind == kindBusiness:
		if slices.ContainsFunc(content().big, func(d deal) bool {
			return slices.ContainsFunc(d.ways(), func(w moment) bool { return w.Title == c.Title })
		}) {
			return "big deals"
		}
		return "small deals"
	case c.Kind == kindBill || c.Kind == kindMarket || c.Kind == kindCompany || c.Kind == kindProblem || c.Kind == kindLetter ||
		c.Kind == kindRepair || c.Kind == kindPublicity || c.Kind == kindApproach:
		return c.Kind
	}
	return ""
}

// sees notes everything new on the table.
func (s showing) sees(g *Game, last map[string]string) {
	once := func(key, id string) bool {
		if last[key] == id {
			return false
		}
		last[key] = id
		return true
	}
	if c := g.state.Card; c != nil && once("card", c.ID) {
		if kind := c.kindShown(); kind != "" {
			s.add(kind, c.Title)
		}
	}
	for i, l := range g.state.Companies {
		if once(fmt.Sprintf("company %d", i), l.ID) {
			s.add("investor", l.ID)
		}
		if once(fmt.Sprintf("report %d", i), fmt.Sprint(l.ID, len(l.Reports))) {
			s.add("headlines", l.Reports[len(l.Reports)-1].Title)
		}
	}
	for _, x := range g.state.Suits {
		if x.Outcome != nil && once("case "+x.ID, "over") {
			s.add("judge", x.Outcome.Line)
			for _, f := range x.Outcome.Facts {
				s.add("evidence", f.Text)
			}
		}
	}
}

// TestHowOftenCardsRepeat only measures: how much of what a table is shown it has seen before, in the same game and in the one before it.
func TestHowOftenCardsRepeat(t *testing.T) {
	for _, players := range []int{2, 4} {
		t.Run(fmt.Sprintf("%d players", players), func(t *testing.T) {
			t.Parallel()
			sums := map[string]*tally{}
			for seed := range uint64(repeatTables) {
				g := newBotGame(t, seed, players)
				g.VaryWords(rand.New(rand.NewPCG(seed, 11))) // as every room does
				var before showing
				for range 2 {
					now, last := showing{}, map[string]string{}
					for _, p := range g.state.Players {
						must(t, g.SetReady(p.ID, true))
					}
					must(t, g.Start("p0"))
					for g.inPlay() && g.state.TurnNo <= players*simTurnsPerPlayer {
						now.sees(g, last)
						id := g.Pending()[0]
						must(t, g.Apply(id, g.BotAction(id)))
					}
					for kind, seen := range now {
						s := sums[kind]
						if s == nil {
							s = &tally{}
							sums[kind] = s
						}
						for what, n := range seen {
							s.shown += n
							s.again += n - 1
							if before != nil {
								s.fresh++
								if before[kind][what] > 0 {
									s.known++
								}
							}
						}
					}
					before = now
					if g.inPlay() {
						break
					}
					g.StopWatching()
					must(t, g.Rematch("p0"))
				}
			}
			for _, kind := range slices.Sorted(maps.Keys(sums)) {
				s := sums[kind]
				t.Logf("%-12s %5.1f a game; %2.0f%% seen already in it; %2.0f%% of what a rematch brings was in the game before",
					kind, float64(s.shown)/(2*repeatTables), percentOf(s.again, s.shown), percentOf(s.known, s.fresh))
			}
		})
	}
}
