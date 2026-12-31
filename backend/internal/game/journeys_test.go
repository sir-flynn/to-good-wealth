package game

import (
	"bytes"
	"encoding/json"
	"os"
	"testing"
)

const (
	journeysFile   = "../../../frontend/src/scene/world/game.json"
	journeysRounds = 53
	journeysSeeds  = 2000
)

// seenPlayer is what the page looks at to know whether something has happened that is worth a journey.
type seenPlayer struct {
	ID        string   `json:"id"`
	DreamID   string   `json:"dreamId"`
	DreamTurn int      `json:"dreamTurn,omitempty"`
	Stay      string   `json:"stay,omitempty"`
	Hotels    []string `json:"hotels,omitempty"` // the id of each stake, then that of its place
	Stamp     string   `json:"stamp,omitempty"`  // the first place they went to
}

type seenState struct {
	Phase   string       `json:"phase"`
	TurnID  string       `json:"turnId"`
	TurnNo  int          `json:"turnNo"`
	Round   int          `json:"round"`
	Waiting []string     `json:"waiting"`
	Roll    *Roll        `json:"roll,omitempty"`
	Players []seenPlayer `json:"players,omitempty"` // only when they differ from those before
}

func seenNow(g *Game) seenState {
	s := g.state
	now := seenState{Phase: s.Phase, TurnID: s.TurnID, TurnNo: s.TurnNo, Round: s.Race.Round, Waiting: s.Waiting, Roll: s.LastRoll}
	for _, p := range s.Players {
		seen := seenPlayer{ID: p.ID, DreamID: p.DreamID, DreamTurn: p.DreamTurn}
		if p.Residency != nil {
			seen.Stay = p.Residency.Place.ID
		}
		for _, h := range p.Holdings {
			if h.Kind == kindHotel {
				seen.Hotels = append(seen.Hotels, h.ID, h.PlaceID)
			}
		}
		if len(p.Stamps) > 0 {
			seen.Stamp = p.Stamps[0].PlaceID
		}
		now.Players = append(now.Players, seen)
	}
	return now
}

// TestJourneysGame writes a whole game between four bots for the page's test of when a journey may begin. Any game of that length will do, so
// nothing has to be written again when a rule changes: go test ./internal/game -run JourneysGame -update
func TestJourneysGame(t *testing.T) {
	if !*update {
		t.Skip("only written when asked for")
	}
	for seed := range uint64(journeysSeeds) {
		var game [][]byte
		var players []byte
		r := playBotsWith(t, seed, 4, func(g *Game) {
			now := seenNow(g)
			told, err := json.Marshal(now.Players)
			must(t, err)
			if bytes.Equal(told, players) {
				now.Players = nil
			}
			players = told
			line, err := json.Marshal(now)
			must(t, err)
			game = append(game, line)
		})
		if r.rounds != journeysRounds {
			continue
		}
		must(t, os.WriteFile(journeysFile, append(append([]byte("[\n"), bytes.Join(game, []byte(",\n"))...), "\n]\n"...), 0o644))
		t.Logf("seed %d, %d states", seed, len(game))
		return
	}
	t.Fatalf("no game of %d rounds", journeysRounds)
}
