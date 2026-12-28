//go:build balance

package game

import (
	"fmt"
	"maps"
	"slices"
	"testing"
)

// habit is how p1 deals with whoever counts on them, while everybody else plays as a bot does.
type habit struct {
	name    string
	problem func(*Game, *Player) int // nil to answer as a bot
	letter  func(*Game, *Player) int
	prepare func(*Player) // before every move
}

// countedGame is what became of p1, and of the table.
type countedGame struct {
	won, firstWon    bool
	first            bool // p1 had the first dream
	dreams           int
	readyThatDay     int // other players already in The Good Life on the day of the first dream
	readyWhoMadeIt   int
	turns            int
	stalled          bool
	overtaken        bool // the lead changed hands in the last round
	affordable       int  // problems whose best answer could be paid for
	problems         int
	met              map[string]int // by group and size
	reputations      map[int][]int  // at the end, by the sum of the sizes on the day of the dream
	behind           [4]int         // players in The Grind on that day, and how many still got their dream, left, or earned another stamp
	lead             int            // the first owner's, over the next best, on that day
	unbought         bool           // whoever won had no dream
	discounted       int            // dreams bought with less than the full price
	fifthStake       [2]int         // first owners with five hotels or more, and how many of them won
	fourStakes       [2]int
	homes, firms     int // of the first owner, on the day
	stakes, backed   int
	paydays, cashNow int // what they had left after buying
}

func playCounted(t *testing.T, seed uint64, players int, h habit) countedGame {
	t.Helper()
	g := newBotGame(t, seed, players)
	for _, p := range g.state.Players {
		must(t, g.SetDream(p.ID, pickByTerms(g).ID))
	}
	must(t, g.Start("p0"))
	out := countedGame{met: map[string]int{}, reputations: map[int][]int{}}
	ready, behind, sizes, leader, round := map[string]bool{}, map[string]int{}, map[string]int{}, "", 0
	for g.inPlay() && g.state.TurnNo <= players*simTurnsPerPlayer {
		id := g.Pending()[0]
		p := g.player(id)
		if h.prepare != nil {
			h.prepare(g.player("p1"))
		}
		a, card, closing := g.BotAction(id), g.state.Card, g.state.Closing != nil
		if card.isProblem() && card.unanswered() {
			out.problems++
			from := card.Publicity.Problem
			out.met[fmt.Sprintf("%s %d", from.Group, from.Size)]++
			if card.Publicity.affordable(g.bestAnswer(p, 1<<40), p.Cash) {
				out.affordable++
			}
		}
		if id == "p1" && card != nil && card.unanswered() {
			if card.Kind == kindProblem && h.problem != nil {
				a.Option = h.problem(g, p)
			}
			if card.Kind == kindLetter && h.letter != nil {
				a.Option = h.letter(g, p)
			}
		}
		known := p.Fame != nil
		if c := g.state.Closing; c != nil && c.Most != round && len(g.state.Scores) > 0 {
			round, leader = c.Most, g.state.Scores[0].PlayerID
		}
		must(t, g.Apply(id, a))
		if p.Cash < 0 {
			t.Fatalf("seed %d: %s has %d", seed, id, p.Cash)
		}
		if p.Fame == nil || known {
			continue
		}
		for _, r := range p.Relying {
			sizes[id] += r.Size
		}
		if card.Cost < g.dream(p.DreamID).Price && p.Cash < g.dream(p.DreamID).Price-card.Cost {
			out.discounted++
		}
		if !closing {
			out.homes, out.firms, out.stakes, out.backed = p.deeds.homes, p.deeds.firms+p.deeds.grown, p.deeds.stakes, len(p.deeds.backed)
			out.paydays, out.cashNow = p.OuterIncome, p.Cash
			out.lead = g.state.Scores[0].Total - g.state.Scores[1].Total
			for _, o := range g.state.Players {
				switch {
				case o.Ring == ringInner:
					behind[o.ID] = len(o.Stamps)
				case o != p:
					ready[o.ID] = true
				}
			}
		}
	}
	out.turns, out.stalled = g.state.TurnNo/players, g.state.Phase != phaseOver
	if out.stalled {
		return out
	}
	first := g.state.Closing.FirstID
	out.won, out.first, out.firstWon = g.state.WinnerID == "p1", first == "p1", g.state.WinnerID == first
	out.unbought = !g.state.Winner.Bought
	out.overtaken, out.readyThatDay = leader != g.state.WinnerID, len(ready)
	for _, p := range g.state.Players {
		if stamps, was := behind[p.ID]; was {
			for i, so := range []bool{true, p.Fame != nil, p.Ring == ringOuter, len(p.Stamps) > stamps} {
				if so {
					out.behind[i]++
				}
			}
		}
		if p.Fame == nil {
			continue
		}
		out.dreams++
		out.reputations[sizes[p.ID]] = append(out.reputations[sizes[p.ID]], p.Fame.Reputation)
		if ready[p.ID] {
			out.readyWhoMadeIt++
		}
	}
	group := &out.fourStakes
	if out.stakes >= 5 {
		group = &out.fifthStake
	}
	if out.stakes >= 4 {
		group[0]++
		if out.firstWon {
			group[1]++
		}
	}
	return out
}

// bestAnswer is what a perfect reader with this much cash would say.
func (g *Game) bestAnswer(p *Player, cash int) int {
	best := -1
	for i := range g.spotlight.results {
		if g.state.Card.Publicity.affordable(i, cash) && (best < 0 || g.botWorth(p, i) > g.botWorth(p, best)) {
			best = i
		}
	}
	return best
}

func percentOf(n, of int) float64 { return float64(n) * 100 / float64(max(1, of)) }

func TestTheFirstToADreamCanStillLose(t *testing.T) {
	for _, want := range []struct{ players, low, high, turns int }{{2, 82, 95, 77}, {3, 70, 87, 0}, {4, 65, 83, 67}, {6, 53, 73, 64}} {
		t.Run(fmt.Sprintf("%d players", want.players), func(t *testing.T) {
			t.Parallel()
			var turns, paydays, left, leads []int
			var behind [4]int
			firsts, contested, held, dreams, ready, made, overtaken, affordable, problems, discounted, stalled := 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
			homes, firms, stakes, backed := 0, 0, 0, 0
			var four, five [2]int
			met, reputations := map[string]int{}, map[int][]int{}
			for seed := range uint64(balanceGames) {
				r := playCounted(t, seed, want.players, habit{})
				turns = append(turns, r.turns)
				if r.stalled {
					stalled++
					continue
				}
				if r.firstWon {
					firsts++
				}
				if r.dreams > 1 {
					contested++
					if r.firstWon {
						held++
					}
				}
				if r.unbought {
					t.Logf("seed %d was won without a dream", seed)
				}
				if r.overtaken {
					overtaken++
				}
				paydays, left, leads = append(paydays, r.paydays), append(left, r.cashNow), append(leads, r.lead)
				for i, n := range r.behind {
					behind[i] += n
				}
				dreams, ready, made = dreams+r.dreams, ready+r.readyThatDay, made+r.readyWhoMadeIt
				affordable, problems, discounted = affordable+r.affordable, problems+r.problems, discounted+r.discounted
				homes, firms, stakes, backed = homes+r.homes, firms+r.firms, stakes+r.stakes, backed+r.backed
				for i := range four {
					four[i] += r.fourStakes[i]
					five[i] += r.fifthStake[i]
				}
				for k, n := range r.met {
					met[k] += n
				}
				for k, list := range r.reputations {
					reputations[k] = append(reputations[k], list...)
				}
			}
			n := balanceGames - stalled
			rate, mid := percentOf(firsts, n), median(turns)
			t.Logf("the first to a dream won %.1f%% (want %d to %d); a second dream came in %.1f%% of games, and then the first won %.1f%%", rate, want.low, want.high, percentOf(contested, n), percentOf(held, contested))
			t.Logf("dreams a game %.2f, and %.1f%% of those ready that day got theirs; %.1f%% of all needed the lower price; the lead changed in the last round of %.1f%%", float64(dreams)/float64(n), percentOf(made, ready), percentOf(discounted, dreams), percentOf(overtaken, n))
			t.Logf("the first was %d points ahead on the day; of those in The Grind then, %.1f%% got their dream, %.1f%% left and %.1f%% earned another stamp", median(leads), percentOf(behind[1], behind[0]), percentOf(behind[2], behind[0]), percentOf(behind[3], behind[0]))
			t.Logf("turns each: median %d, nine in ten under %d; %d stalled", mid, turns[balanceGames*9/10], stalled)
			t.Logf("the first owner had a payday of %s and %s left; %.1f homes, %.1f businesses, %.1f hotels, %.1f companies", pounds(median(paydays)), pounds(median(left)), float64(homes)/float64(n), float64(firms)/float64(n), float64(stakes)/float64(n), float64(backed)/float64(n))
			t.Logf("with four hotels they won %.1f%% of %d, with five or more %.1f%% of %d", percentOf(four[1], four[0]), four[0], percentOf(five[1], five[0]), five[0])
			t.Logf("the best answer could be paid for %.1f%% of the time, in %d problems", percentOf(affordable, problems), problems)
			for _, k := range slices.Sorted(maps.Keys(met)) {
				t.Logf("  %-10s %.2f a game", k, float64(met[k])/float64(n))
			}
			for _, k := range slices.Sorted(maps.Keys(reputations)) {
				t.Logf("  sizes adding up to %2d: %5d players, reputation %d", k, len(reputations[k]), median(reputations[k]))
			}
			if rate < float64(want.low) || rate > float64(want.high) {
				t.Errorf("the first to a dream won %.1f%%", rate)
			}
			if percentOf(made, ready) < 52 {
				t.Errorf("only %.1f%% of those ready got their dream", percentOf(made, ready))
			}
			if rate := percentOf(affordable, problems); rate < 60 || rate > 85 {
				t.Errorf("the best answer could be paid for %.1f%% of the time, want 60 to 85%%", rate)
			}
			if want.turns > 0 && mid > want.turns || turns[balanceGames*9/10] >= 95 || stalled > 0 {
				t.Errorf("games are too long")
			}
		})
	}
}
