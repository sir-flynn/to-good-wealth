package game

import (
	"slices"
	"strings"
	"testing"
)

// pressed puts a question from the press to a player.
func pressed(g *Game, p *Player) *Card {
	g.invite(p, nil)
	return g.state.Card
}

func TestNobodyIsIn(t *testing.T) {
	g, p := dreamOwner(t, 2, "invisible-house")
	for range 2 {
		card := pressed(g, p)
		at := card.Publicity.Absent
		equal(t, "one more answer", card.Publicity.Answers[*at], nobodyIn)
		do(t, g, p, Action{Type: "answer", Option: *at})
		equal(t, "costs nothing", card.Publicity.Outcome.Change, 0)
		equal(t, "and is not an answer in any manner", len(p.Fame.manners), 0)
		ready(g, p)
	}
	equal(t, "twice", pressed(g, p).Publicity.Absent == nil, true)

	g, p = dreamOwner(t, 2, "invisible-house")
	card := pressed(g, p)
	do(t, g, p, Action{Type: "answer", Option: 0})
	equal(t, "only once it is used", card.Publicity.Outcome != nil && p.DreamLife.left[0] == 2, true)
}

func TestAWrongAnswerIsCrossedOut(t *testing.T) {
	g, p := dreamOwner(t, 2, "top-table")
	for range 2 {
		card := pressed(g, p)
		struck := *card.Publicity.Struck
		for i := range card.Publicity.Answers {
			if g.worthOf(p, i) < g.worthOf(p, struck) {
				t.Errorf("answer %d is worse than the one crossed out", i)
			}
		}
		if card.Help == "" {
			t.Error("it does not say who crossed it out")
		}
		refused(t, g.Apply(p.ID, Action{Type: "answer", Option: struck}))
		for range 50 {
			equal(t, "a bot leaves it alone", g.botAnswer(p).Option == struck, false)
		}
		do(t, g, p, g.botAnswer(p))
		ready(g, p)
	}
	equal(t, "twice", pressed(g, p).Publicity.Struck == nil, true)
}

func TestTheOnlyFreeAnswerIsNeverCrossedOut(t *testing.T) {
	g, p := dreamOwner(t, 2, "top-table")
	for range 300 {
		p.DreamLife.left[0], p.faced, p.turnsHad = 1, nil, nil
		g.bringProblem(p, g.relying(p)[0])
		a := g.state.Card.Publicity
		if a.Struck == nil {
			continue
		}
		open := false
		for i, cost := range a.Costs {
			open = open || cost == 0 && i != *a.Struck
		}
		if !open {
			t.Fatalf("nothing free is left: %+v", a)
		}
	}
}

// Two free answers, the best of them first, used to be taken for one.
func TestAFreeAnswerCanBeCrossedOutWhenAnotherIsFree(t *testing.T) {
	g, p := dreamOwner(t, 2, "top-table")
	g.bringProblem(p, g.relying(p)[0])
	g.spotlight.hows = []string{conduct, conduct, conduct}
	g.spotlight.results = []result{{Points: 4}, {Points: 0}, {Points: -8}}
	at, ok := g.wrongAnswer(p, &Publicity{Answers: []string{"a", "b", "c"}, Costs: []int{0, 100_000, 0}})
	equal(t, "the worst", ok && at == 2, true)
	at, ok = g.wrongAnswer(p, &Publicity{Answers: []string{"a", "b", "c"}, Costs: []int{100_000, 100_000, 0}})
	equal(t, "never the only free one", ok && at == 1, true)
}

func TestShelterForAName(t *testing.T) {
	answered := func(g *Game, p *Player, points int) {
		pressed(g, p)
		g.respond(p, 0, conduct, result{Points: points, Text: "That is that."}, "")
	}
	t.Run("the first story never arrives", func(t *testing.T) {
		g, p := dreamOwner(t, 2, "island-escape")
		answered(g, p, -8)
		equal(t, "the first", better(p), 0)
		equal(t, "is explained", len(g.state.Card.Publicity.Outcome.Notes), 1)
		p.Fame.mistakes = 3
		answered(g, p, -8)
		equal(t, "the next does, but nobody remembers the last", better(p), -8)
	})
	t.Run("two bad ones are halved", func(t *testing.T) {
		g, p := dreamOwner(t, 2, "childrens-library")
		p.Goodwill = 1
		answered(g, p, -3)
		equal(t, "not a small one", better(p), -3)
		answered(g, p, -8)
		equal(t, "a bad one", better(p), -7)
		equal(t, "before any goodwill is used", p.Goodwill, 1)
		equal(t, "and then there is one to come", p.DreamLife.left[0], 0)
		daysGoBy(g, p, 4)
		equal(t, "which comes", p.DreamLife.left[0], 1)
	})
	t.Run("never more than 5 below", func(t *testing.T) {
		g, p := dreamOwner(t, 2, "ancient-forest")
		answered(g, p, -3)
		answered(g, p, -8)
		equal(t, "as far as it goes", better(p), -5)
		answered(g, p, -8)
		equal(t, "and no further", better(p), -5)
		g.changeName(p, -4) // in court, say
		equal(t, "but only from the press and problems", better(p), -9)
		answered(g, p, -8)
		equal(t, "which never lift it back", better(p), -9)
	})
	t.Run("not from a lie that comes out", func(t *testing.T) {
		for _, dream := range []string{"island-escape", "childrens-library", "ancient-forest"} {
			g, p := dreamOwner(t, 2, dream)
			p.Fame.due = []owed{{points: -10, about: "A lie", text: "It has come out."}}
			g.overnight(p)
			equal(t, dream, better(p), -10)
		}
	})
	t.Run("family news too", func(t *testing.T) {
		g, p := dreamOwner(t, 2, "island-escape")
		g.familyNews(p, -3, "Your son has been on the news.")
		equal(t, "it never arrived", better(p), 0)
		equal(t, "and is not in the papers", p.Fame.News == nil, true)
		equal(t, "but the boat is mentioned", strings.Contains(p.DreamLife.News, "newspapers"), true)
	})
}

func TestADreamHelpsWithProblems(t *testing.T) {
	brought := func(g *Game, p *Player) *Card {
		g.bringProblem(p, Relying{Group: groupTown, Name: "The town", Size: 2, Why: "you are here"})
		return g.state.Card
	}
	full := roundTo(inFull(2, 331_000), costStep)
	for _, tc := range []struct {
		dream       string
		reputation  int
		first, then int // percent of the usual price
		says        bool
	}{
		{"lake-cabin", 40, 60, 100, true}, {"lake-cabin", 70, 60, 85, true},
		{"grandvenor-house", 20, 85, 85, true}, {"grandvenor-house", 70, 85, 85, false}, {"namesake-park", 40, 100, 100, false},
	} {
		g, p := dreamOwner(t, 2, tc.dream)
		p.Fame.Reputation = tc.reputation
		g.nameThem(p)
		for i, percent := range []int{tc.first, tc.then} {
			card := brought(g, p)
			equal(t, tc.dream, slices.Max(card.Publicity.Costs), roundTo(full*percent/100, costStep))
			if i == 0 {
				equal(t, "and says so", card.Help != "", tc.says)
			}
			p.faced, p.turnsHad = nil, nil
		}
	}
}
