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
	mine := Mine{Evidence: maps.Clone(p.mine.Evidence), Hidden: g.hiddenOf(p), Arrival: p.mine.Arrival, Letters: p.letterbox.changes, Sleeping: g.sleepingOf(p)}
	if p.Missed != nil {
		mine.Reasons = slices.Clone(p.Missed.reasons)
	}
	if len(mine.Evidence) == 0 && p.mine.Score == nil && mine.Hidden == nil && mine.Arrival == "" && mine.Letters == 0 && len(mine.Reasons) == 0 && mine.Sleeping == nil {
		return nil
	}
	if p.mine.Score != nil {
		score := *p.mine.Score
		mine.Score = &score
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
