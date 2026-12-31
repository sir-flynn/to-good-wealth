package game

import (
	"slices"
	"testing"
)

// checkLandmarks is part of checkInvariants.
func checkLandmarks(t *testing.T, g *Game) {
	t.Helper()
	open := 0
	for _, l := range g.state.Landmarks {
		if l.Parts == nil || l.Of != landmarkParts || len(l.Parts) > l.Of || (l.Done > 0) != (len(l.Parts) == l.Of) || l.Open && l.Done > 0 {
			t.Fatalf("impossible landmark: %+v", l)
		}
		if l.Open {
			open++
		}
	}
	if open > 2 {
		t.Fatalf("%d landmarks are open at once", open)
	}
	for _, p := range g.state.Players {
		if n := g.partsOf(p.ID); n > mostParts {
			t.Fatalf("%s has %d parts", p.ID, n)
		}
	}
}

func TestEveryLandmarkHasItsWords(t *testing.T) {
	var ids []string
	for _, l := range content().landmarks {
		ids = append(ids, l.ID)
		for _, words := range []string{l.Name, l.Does} {
			if words == "" || banned.MatchString(words) {
				t.Errorf("%s: %q", l.ID, words)
			}
		}
	}
	slices.Sort(ids)
	if want := []string{landmarkFerry, landmarkLookout, landmarkTram, landmarkWorkshop}; !slices.Equal(ids, want) {
		t.Errorf("landmarks are %v, want %v", ids, want)
	}
}

func TestPartsBringPointsForGood(t *testing.T) {
	g := newBotGame(t, 1, 2)
	must(t, g.Start("p0"))
	p := g.player("p1")
	before := p.score(g)
	part := Part{PlayerID: p.ID, Name: p.Name, Colour: p.Colour}
	g.state.Landmarks = []Landmark{{ID: landmarkFerry, Parts: []Part{part, {PlayerID: "gone"}, part}, Of: landmarkParts, Done: 9}, {ID: landmarkTram, Parts: []Part{}, Of: landmarkParts, Open: true}}
	after := p.score(g)
	equal(t, "points for two parts", after.Landmarks-before.Landmarks, 2*partPoints)
	equal(t, "in the total", after.Total-before.Total, 2*partPoints)
	equal(t, "the ferry is running", g.finished(landmarkFerry), true)
	equal(t, "the tram is running", g.finished(landmarkTram), false)
}
