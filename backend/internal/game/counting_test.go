package game

import (
	"fmt"
	"slices"
	"testing"
)

// answerable gives a player something to answer for in every group at once, and leaves them unprepared.
func answerable(p *Player) {
	p.deeds.homes, p.deeds.firms, p.deeds.bells, p.deeds.backed = 3, 2, 1, []string{"a", "b"}
	ownHotels(p, 3)
	wed(p, true, false, true)
}

// writeFrom puts the letter from one group in front of a player with a payday of 100,000 and a million in cash.
func writeFrom(t *testing.T, g *Game, p *Player, group string, real bool) {
	t.Helper()
	sendOut(p, 1_000_000)
	answerable(p)
	for {
		p.letters = map[string]string{}
		for _, b := range groups {
			if b.id != group && b.id != groupTown {
				p.letters[b.id] = letterSettled
			}
		}
		if !g.post(p) {
			t.Fatalf("no letter from %s", group)
		}
		if g.letter.real == real {
			break
		}
	}
	equal(t, "from", g.state.Card.Publicity.Problem.Group, group)
	equal(t, "waiting", slices.Equal(g.state.Waiting, []string{p.ID}), true)
}

// troubleCalled deals one problem in one of its versions, at a size, and returns where each answer has gone.
func troubleCalled(t *testing.T, g *Game, p *Player, id string, version, size int) []int {
	t.Helper()
	all := content().problems.Problems
	tr := all[slices.IndexFunc(all, func(o trouble) bool { return o.ID == id })]
	from := Relying{Group: tr.Group, Name: "Somebody", Size: size, Why: "of something"}
	if tr.World != "" {
		g.state.World = &World{ID: tr.World, Title: "Trouble", Lines: []WorldLine{}}
		from.Group = groupWorld
	}
	for range 1_000 {
		p.faced, p.turnsHad = nil, nil
		g.bringProblem(p, from)
		if g.state.Card.Title == tr.Title && g.state.Card.Body == p.named(tr.Versions[version].Body) {
			at := make([]int, len(tr.Answers))
			for i, a := range tr.Answers {
				at[i] = slices.Index(g.state.Card.Publicity.Answers, a.Label)
			}
			return at
		}
	}
	t.Fatalf("%s never came", id)
	return nil
}

func (c *Card) isProblem() bool { return c != nil && c.Kind == kindProblem }

// checkCounting is part of the invariants every random game is held to.
func checkCounting(t *testing.T, g *Game) {
	t.Helper()
	for _, p := range g.state.Players {
		if p.Relying == nil || !slices.Equal(p.Relying, g.relying(p)) {
			t.Fatalf("%s has a stale list: %+v", p.ID, p.Relying)
		}
		for _, r := range p.Relying {
			if r.Size < 0 || r.Size > biggestSize || r.Why == "" || r.Name == "" || r.Settled && (r.Left || r.Size > 0) {
				t.Fatalf("%s has an impossible line: %+v", p.ID, r)
			}
		}
		if n := p.Next; n != nil && (n.Size < 1 || n.Size > biggestSize || (n.In == 0) != !p.hasDream() || n.In > problemEvery) {
			t.Fatalf("%s has an impossible problem coming: %+v", p.ID, n)
		}
		owned := 0
		for _, s := range g.state.Outer {
			if s.OwnerID == p.ID {
				owned++
			}
		}
		equal(t, "stakes", p.hotels(), owned)
	}
	if c := g.state.Card; c != nil && c.Publicity != nil && (c.Kind == kindLetter || c.Kind == kindProblem) {
		if len(c.Publicity.Costs) != len(c.Publicity.Answers) || slices.Min(c.Publicity.Costs) != 0 || c.Publicity.Problem == nil {
			t.Fatalf("a card with no free answer: %+v", c.Publicity)
		}
	}
	checkWorld(t, g)
}

func checkWorld(t *testing.T, g *Game) {
	t.Helper()
	w := g.state.World
	if w == nil {
		return
	}
	want := worldComing
	switch {
	case w.round >= worldEnds:
		want = worldOver
	case w.round >= worldArrives:
		want = worldOn
	}
	if w.Phase != want || w.Lines == nil || w.Left < 0 || (w.Left == 0) != (want == worldOver) || (w.DreamOff > 0) != (want != worldComing && g.dreamt) {
		t.Fatalf("impossible event in round %d: %+v", w.round, w)
	}
	for _, l := range w.Lines {
		if l.Cost <= 0 || l.Why == "" {
			t.Fatalf("impossible line: %+v", l)
		}
	}
}

// countingLines is every line of the three files, for the check on the words we use.
func countingLines() []string {
	c := content()
	lines := []string{c.problems.Silence, c.problems.SilenceLesson, c.letters.Right, c.letters.Leave}
	for _, p := range c.problems.Problems {
		lines = append(lines, p.Title, p.Lesson, p.Note)
		for _, a := range p.Answers {
			lines = append(lines, a.Label)
		}
		for _, v := range p.Versions {
			lines = append(lines, v.Body)
			for _, r := range v.Results {
				lines = append(lines, r.Text)
				if r.Later != nil {
					lines = append(lines, r.Later.Text)
				}
			}
		}
	}
	for _, l := range c.letters.Letters {
		lines = append(lines, l.Title, l.Real.Body, l.Real.Right, l.Real.Leave, l.Empty.Body, l.Empty.Right, l.Empty.Leave)
	}
	for _, e := range c.world {
		lines = append(lines, e.Title, e.Coming, e.On, e.Over, e.Reach, e.Ready, e.Missed)
	}
	return lines
}

// TestWhatIsForetoldComes plays whole games, which reach the end that random moves seldom do, and holds every problem to what was said
// of it the turn before.
func TestWhatIsForetoldComes(t *testing.T) {
	for _, players := range []int{2, 4, 6} {
		t.Run(fmt.Sprintf("%d players", players), func(t *testing.T) {
			t.Parallel()
			problems, letters, events := 0, 0, 0
			for seed := range uint64(30) {
				g := newBotGame(t, seed, players)
				must(t, g.Start("p0"))
				for g.inPlay() && g.state.TurnNo <= players*simTurnsPerPlayer {
					if seed%2 == 0 {
						g.firstOut = 0 // so that the event waits for the first dream. Otherwise it is nearly always over by then, and brings nobody a problem
					}
					id := g.Pending()[0]
					p, phase := g.player(id), g.state.Phase
					var coming *Next
					if p.hasDream() && phase == phaseRoll {
						coming = p.Next
					}
					must(t, g.Apply(id, g.BotAction(id)))
					checkInvariants(t, g)
					card := g.state.Card
					if card == nil || phase != phaseRoll || g.state.Phase != phaseCard {
						continue
					}
					switch card.Kind {
					case kindLetter:
						letters++
					case kindProblem:
						problems++
						from := card.Publicity.Problem
						if from.Group == groupWorld {
							events++
						}
						if coming == nil || coming.In != 1 || coming.Group != from.Group || coming.Size != from.Size || coming.Name != from.Name {
							t.Fatalf("seed %d: %+v came, after %+v was foretold", seed, from, coming)
						}
					case kindPublicity:
						if coming != nil && coming.In == 1 {
							t.Fatalf("seed %d: %+v never came", seed, coming)
						}
					}
				}
			}
			if problems == 0 || letters == 0 || events == 0 {
				t.Errorf("%d problems, %d of them from the event, and %d letters: not a useful mix", problems, events, letters)
			}
			t.Logf("%d problems, %d of them from the event, and %d letters", problems, events, letters)
		})
	}
}
