package game

import (
	"math/rand/v2"
	"slices"
	"sync"
	"testing"
)

// checkCraze is part of the invariants every random game is held to.
func checkCraze(t *testing.T, p *Player) {
	t.Helper()
	x := p.Craze
	if x == nil {
		return
	}
	ends := []string{"", crazeHome, crazeFaded, crazeKept, crazeSold, crazeGiven, crazeRight, crazeSilent}
	if x.Past == nil || len(x.Past) > crazeTurns || x.Left < 0 || x.Left > crazeTurns || x.Ended != "" && x.Left > 0 || !slices.Contains(ends, x.Ended) ||
		x.Minutes != content().craze.Ladder[x.rung].Minutes || x.Caption != x.story.Captions[x.rung] || (x.Mark > 0) != (x.Ended == crazeSilent) ||
		x.Ended == "" && p.Fame != nil || !p.hasStamp(stampFamous) {
		t.Fatalf("%s has impossible fame: %+v", p.ID, x)
	}
}

func checkLegacy(t *testing.T, g *Game) {
	t.Helper()
	bill := g.state.Inner[spaceOf(g.state.Inner, kindBill)].Label
	if l := g.state.Legacy; (l != nil) != (bill == labelPlainBill) || l != nil && l.Saved < 0 {
		t.Fatalf("legacy %+v on a board that says %q", l, bill)
	}
}

// strikeAgain makes somebody famous far more often than the rules do, so that random play reaches every part of it. It notes how the last time ended.
func strikeAgain(rng *rand.Rand, g *Game, endings *sync.Map) {
	p := g.state.Players[rng.IntN(len(g.state.Players))]
	if g.craze.struck != "" || p.Craze != nil && p.Craze.Ended == "" || p.Fame != nil || rng.IntN(20) > 0 {
		return
	}
	if p.Craze != nil {
		endings.Store(p.Craze.Ended, true)
	}
	p.Craze, g.craze.struck = nil, p.ID
}
