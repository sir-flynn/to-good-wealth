package game

import (
	"maps"
	"slices"
)

// Mine is what only this player may see, or nil if there is nothing. It is a copy, so it may be kept once the lock has gone.
func (g *Game) Mine(playerID string) *Mine {
	p := g.player(playerID)
	if p == nil {
		return nil
	}
	mine := Mine{Evidence: maps.Clone(p.mine.Evidence), Hidden: g.hiddenOf(p), Secrets: g.secretsOf(p), Arrival: p.mine.Arrival, Letters: p.letterbox.changes, Sleeping: g.sleepingOf(p), Backing: g.backingOf(p), Chose: g.choosingOf(p), Honours: g.honoursOf(p), Dinner: p.dinnerNews()}
	if p.Missed != nil {
		mine.Reasons = slices.Clone(p.Missed.reasons)
	}
	if len(mine.Evidence) == 0 && mine.Hidden == nil && mine.Secrets == nil && mine.Arrival == "" && mine.Letters == 0 && len(mine.Reasons) == 0 && mine.Sleeping == nil && mine.Backing == nil && mine.Chose == nil && mine.Honours == nil && mine.Dinner == nil {
		return nil
	}
	return &mine
}

// Confide tells one player something that nobody else may know, under the id of the grounds or the case it belongs to. An empty fact
// takes it back.
func (g *Game) Confide(playerID, id, fact string) {
	p := g.player(playerID)
	switch {
	case p == nil:
	case fact == "":
		delete(p.mine.Evidence, id)
	case p.mine.Evidence == nil:
		p.mine.Evidence = map[string]string{id: fact}
	default:
		p.mine.Evidence[id] = fact
	}
}
