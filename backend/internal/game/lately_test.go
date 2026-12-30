package game

import (
	"maps"
	"slices"
	"strings"
	"testing"
)

// again finishes the game on the table and starts its rematch.
func again(t *testing.T, g *Game) *Player {
	t.Helper()
	if g.state.Closing == nil {
		g.startClosing(closingLate, "", 1)
	}
	g.finish()
	g.StopWatching()
	must(t, g.Rematch("p0"))
	everybodyReady(t, g)
	started(t, g)
	return current(g)
}

func TestARematchTellsOtherStories(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleBuilder)
	answerable(p)
	seen := met{}
	faces := func() string {
		p.faced = nil
		return g.takeTrouble(p, groupTenants).name()
	}
	first := faces()
	seen[first] = true
	bigs := map[string]bool{}
	for range len(content().big) / 2 {
		g.state.Phase = phaseChoose
		must(t, g.choose(p, sizeBig))
		bigs[g.state.Card.Title] = true
	}
	for range len(content().goodDeals) / 2 {
		g.offerBigDeal(p)
		bigs[g.state.Card.Title] = true
	}
	listed := []string{g.state.Companies[0].Name, g.state.Companies[1].Name, g.state.Companies[2].Name}

	p = again(t, g)
	for _, l := range g.state.Companies {
		if slices.Contains(listed, l.Name) {
			t.Errorf("%s is back at once", l.Name)
		}
	}
	for range len(content().big) / 2 {
		g.state.Phase = phaseChoose
		must(t, g.choose(p, sizeBig))
		if bigs[g.state.Card.Title] {
			t.Errorf("%s came in the last game", g.state.Card.Title)
		}
	}
	for range len(content().goodDeals) / 2 {
		g.offerBigDeal(p)
		if bigs[g.state.Card.Title] {
			t.Errorf("%s came in the last game", g.state.Card.Title)
		}
	}
	for range len(content().problems.Problems) {
		if len(seen) == len(p.troubles(groupTenants)) {
			break
		}
		name := faces()
		if seen[name] {
			t.Fatalf("%s came again with others left", name)
		}
		seen[name] = true
	}
	equal(t, "and then the first one is welcome again", faces() != "", true)
}

// Only the last game counts, and a table that plays for ever cannot fill the memory with anything but the titles there are.
func TestTheMemoryIsShortAndSmall(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	sendOut(p, 0)
	first := g.state.Companies[0].Name
	for range 500 {
		g.publish()
		g.offerBigDeal(p)
	}
	c := content()
	if most := len(c.investor.Companies) + len(c.goodDeals); len(g.lately.now) > most {
		t.Errorf("%d things are remembered, and there are only %d", len(g.lately.now), most)
	}
	equal(t, "met in this game", g.lately.staleness(first), 2)
	again(t, g)
	if n := g.lately.staleness(first); n == 0 {
		t.Error("the last game is forgotten")
	}
	g.lately.now = met{}
	again(t, g)
	equal(t, "the game before that is forgotten", len(g.lately.last), 0)
}

func TestWhatWasMetStaysOutOfTheState(t *testing.T) {
	g := table(t, 2)
	again(t, g)
	raw := snapshot(t, g)
	for name := range maps.Keys(g.lately.last) {
		if strings.Contains(raw, name) {
			t.Errorf("%s was in the last game, and is on the wire", name)
		}
	}
}

// Two players at one table should not be sent the same letter while there is another.
func TestTheTableHearsEachStoryOnce(t *testing.T) {
	g := table(t, 2)
	titles := map[string]bool{}
	for _, p := range g.state.Players {
		sendOut(p, 1_000_000)
		p.deeds.homes = 3
		equal(t, "a letter", g.post(p), true)
		equal(t, "from", g.state.Card.Publicity.Problem.Group, groupTenants)
		titles[g.state.Card.Title] = true
	}
	equal(t, "different letters", len(titles), 2)
}
