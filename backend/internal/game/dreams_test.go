package game

import (
	"fmt"
	"maps"
	"math/rand/v2"
	"slices"
	"testing"
)

// plots maps each dream space to the dream standing on it.
func plots(g *Game) map[int]string {
	seated := map[int]string{}
	for i, s := range g.state.Outer {
		if s.Kind == kindDream {
			seated[i] = s.DreamID
		}
	}
	return seated
}

// changedPlots counts the plots whose dream is no longer the one it was.
func changedPlots(before, now map[int]string) int {
	changed := 0
	for i, id := range before {
		if now[i] != id {
			changed++
		}
	}
	return changed
}

// spareDreams are in the catalogue but not on the board.
func spareDreams(g *Game) []string {
	var ids []string
	for _, d := range g.state.Dreams {
		if g.plotOf(d.ID) < 0 {
			ids = append(ids, d.ID)
		}
	}
	return ids
}

// A real business must not find a figure here that was worked out from its accounts.
func TestTheResortsValueComesFromItsPriceInTheGame(t *testing.T) {
	for _, d := range content().dreams {
		if d.ID == "finca-cortesin" {
			if d.Value != 16*d.Price {
				t.Errorf("%s has a value of %d, not sixteen times its price of %d", d.Name, d.Value, d.Price)
			}
			return
		}
	}
	t.Error("the resort is gone")
}

func TestDreamPlots(t *testing.T) {
	g := New("TEST", rand.New(rand.NewPCG(1, 2)))
	checkBoard(t, g)
	equal(t, "plots", fmt.Sprint(slices.Sorted(maps.Keys(plots(g)))), "[4 9 12 20 25 28]")
}

func TestNewPlayersGetDifferentDreamsWithoutMovingAny(t *testing.T) {
	g := New("TEST", rand.New(rand.NewPCG(1, 2)))
	before, picked := plots(g), map[string]bool{}
	for i := range maxPlayers {
		id := fmt.Sprint(i)
		must(t, g.AddPlayer(id, id, i > 0))
		picked[g.player(id).DreamID] = true
	}
	equal(t, "different dreams", len(picked), maxPlayers)
	equal(t, "changed plots", changedPlots(before, plots(g)), 0)
}

func TestBotsPickVariedDreams(t *testing.T) {
	picked := map[string]bool{}
	for seed := range uint64(200) {
		for _, p := range newBotGame(t, seed, 2).state.Players {
			if p.Bot {
				picked[p.DreamID] = true
			}
		}
	}
	equal(t, "dreams bots have picked", len(picked), len(content().dreams))
}

func TestSixNewChoicesAreAllSeated(t *testing.T) {
	g := lobby(t, maxPlayers)
	for i, id := range spareDreams(g)[:maxPlayers] {
		before := plots(g)
		must(t, g.SetDream(fmt.Sprintf("p%d", i), id))
		equal(t, "changed plots", changedPlots(before, plots(g)), 1)
		checkBoard(t, g)
	}
	started(t, g)
	checkBoard(t, g)
}

func TestSharedDreams(t *testing.T) {
	g := lobby(t, 3)
	wanted := spareDreams(g)[0]
	must(t, g.SetDream("p0", wanted))
	before := plots(g)
	must(t, g.SetDream("p1", wanted))
	must(t, g.SetDream("p2", wanted))
	equal(t, "sharing moves nothing", changedPlots(before, plots(g)), 0)

	plot := g.plotOf(wanted)
	must(t, g.SetDream("p0", spareDreams(g)[0]))
	equal(t, "still wanted, still there", g.plotOf(wanted), plot)
	equal(t, "changed plots", changedPlots(before, plots(g)), 1)
	checkBoard(t, g)
}

func TestTryingOutDreamsOnlyChangesOnePlot(t *testing.T) {
	g := lobby(t, 2)
	before := plots(g)
	for _, id := range spareDreams(g) {
		must(t, g.SetDream("p0", id))
		checkBoard(t, g)
	}
	equal(t, "changed plots", changedPlots(before, plots(g)), 1)
	now := plots(g)
	refused(t, g.SetDream("p0", "castle"))
	equal(t, "a refusal changes nothing", changedPlots(now, plots(g)), 0)
}

func TestLeavingFreesAPlotButKeepsTheBoard(t *testing.T) {
	g := lobby(t, maxPlayers)
	left := g.player("p3").DreamID
	before := plots(g)
	g.RemovePlayer("p3")
	equal(t, "changed plots", changedPlots(before, plots(g)), 0)

	plot := g.plotOf(left)
	must(t, g.AddPlayer("new", "New", false))
	equal(t, "takes the free one", g.player("new").DreamID, left)
	wanted := spareDreams(g)[0]
	must(t, g.SetDream("new", wanted))
	equal(t, "plot", g.plotOf(wanted), plot)

	everybodyReady(t, g)
	started(t, g)
	before = plots(g)
	g.RemovePlayer("new")
	equal(t, "leaving in play", changedPlots(before, plots(g)), 0)
	checkBoard(t, g)
}

func TestStartFixesTheSeatsAndTrimsTheCatalogue(t *testing.T) {
	g := lobby(t, 2)
	equal(t, "lobby catalogue", len(g.state.Dreams), len(content().dreams))
	before, unseated := plots(g), spareDreams(g)[0]
	must(t, g.Start("p0"))
	equal(t, "changed plots", changedPlots(before, plots(g)), 0)
	equal(t, "catalogue in play", len(g.state.Dreams), maxPlayers)
	for _, d := range g.state.Dreams {
		if g.plotOf(d.ID) < 0 {
			t.Errorf("%s was sent but is not on the board", d.ID)
		}
	}
	refused(t, g.SetDream("p0", unseated))
	checkBoard(t, g)
}

func TestRematchKeepsChosenDreamsAndRedrawsTheRest(t *testing.T) {
	g := table(t, 3)
	before := plots(g)
	g.state.Phase = phaseOver
	must(t, g.Rematch("p0"))
	checkBoard(t, g)
	equal(t, "catalogue", len(g.state.Dreams), len(content().dreams))
	now := plots(g)
	for _, p := range g.state.Players {
		equal(t, "plot of "+p.DreamID, before[g.plotOf(p.DreamID)], p.DreamID)
	}
	if maps.Equal(before, now) {
		t.Error("the dreams nobody chose should be drawn again")
	}
	must(t, g.SetDream("p0", spareDreams(g)[0]))
	everybodyReady(t, g)
	must(t, g.Start("p0"))
	checkBoard(t, g)
}

// A place that is also a dream may not be both in one game.
func TestSeatedDreamIsNotAlsoAPlace(t *testing.T) {
	places := content().places
	at := slices.IndexFunc(places, func(p Place) bool { return p.ID == "finca-cortesin" })
	finca := places[at]
	onBoard := func(g *Game) int {
		return slices.IndexFunc(g.state.Outer, func(s Space) bool { return s.Place != nil && s.Place.ID == finca.ID })
	}
	replaced := 0
	for seed := range uint64(200) {
		g := newBotGame(t, seed, 2)
		venture := onBoard(g)
		must(t, g.SetDream("p0", finca.ID))
		if venture >= 0 {
			replaced++
			equal(t, "the space keeps its kind", g.state.Outer[venture].Kind, kindVenture)
		}
		equal(t, "venture", onBoard(g), -1)
		checkBoard(t, g)
		must(t, g.Start("p0"))
		if slices.ContainsFunc(g.decks.splurges.items, func(p Place) bool { return p.ID == finca.ID }) {
			t.Fatal("a seated dream is also a splurge")
		}
	}
	if replaced == 0 {
		t.Fatal("no game had the hotel on the board first, so nothing was tested")
	}
}

// Being known and having a dream are two things: a reputation counts for points, and leaves a dream still to be won.
func TestBeingKnownIsNotHavingADream(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	sendOut(p, g.dream(p.DreamID).Price)
	fillPassport(p, g.dream(p.DreamID).Stamps)
	g.becomeKnown(p)
	p.Pos = g.plotOf(p.DreamID)
	equal(t, "still in reach", g.dreamInReach(p), true)
	equal(t, "in line for a problem", g.next(p, g.relying(p)) == nil, true)
	s := p.score(g)
	equal(t, "for the dream", s.Dream, 0)
	p.Fame.Reputation += nameStep
	equal(t, "for reputation", p.score(g).Reputation, namePoints)

	p.Partner, p.Children = nil, 0
	g.landDream(p, &g.state.Outer[p.Pos])
	do(t, g, p, Action{Type: "buy"})
	equal(t, "bought", p.hasDream(), true)
}
