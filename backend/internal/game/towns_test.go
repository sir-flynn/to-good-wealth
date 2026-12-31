package game

import (
	"bytes"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"testing"
)

const townsFile = "../../../frontend/src/scene/town/botGame.json"

// round is what is told of one round: of each player whatever has changed since the round before, and everything that only they may see.
type round struct {
	Players map[string]map[string]json.RawMessage `json:"players"`
	Mine    map[string]*Mine                      `json:"mine"`
	Letters map[string]Letters                    `json:"letters"`
}

// eachRound plays a whole game between bots and looks at it once a round.
func eachRound(t *testing.T, seed uint64, players int, look func(*Game)) {
	t.Helper()
	last := -1
	playBotsWith(t, seed, players, func(g *Game) {
		if now := g.state.Race.Round; now != last {
			last = now
			look(g)
		}
	})
}

// TestTownsGame writes a whole game with what only each player may see, for the test that no town gives any of it away. What no bot met
// with in it, that test makes up. The game need not be one of today's, so nothing here fails when a rule changes:
// go test ./internal/game -run TownsGame -update
func TestTownsGame(t *testing.T) {
	if !*update {
		t.Skip("only writes a file for the frontend's tests")
	}
	var rounds []round
	before := map[string]map[string]json.RawMessage{}
	eachRound(t, 4, 2, func(g *Game) {
		r := round{map[string]map[string]json.RawMessage{}, map[string]*Mine{}, map[string]Letters{}}
		for _, p := range g.state.Players {
			encoded, err := json.Marshal(p)
			must(t, err)
			var now map[string]json.RawMessage
			must(t, json.Unmarshal(encoded, &now))
			news := map[string]json.RawMessage{}
			for key, value := range now {
				if !bytes.Equal(value, before[p.ID][key]) {
					news[key] = value
				}
			}
			for key := range before[p.ID] {
				if now[key] == nil {
					news[key] = json.RawMessage("null")
				}
			}
			before[p.ID], r.Players[p.ID] = now, news
			if mine := g.Mine(p.ID); mine != nil {
				r.Mine[p.ID] = mine
			}
			if letters := g.Letters(p.ID); len(rounds)%8 == 0 && len(letters.Letters) > 0 {
				r.Letters[p.ID] = letters
			}
		}
		rounds = append(rounds, r)
	})
	encoded, err := json.Marshal(rounds)
	must(t, err)
	must(t, os.WriteFile(townsFile, append(encoded, '\n'), 0o644))
}

// TestTownsStates writes the state of a game at every round into a folder, for tools/towns/look.mjs, which asks for it.
func TestTownsStates(t *testing.T) {
	folder := os.Getenv("TOWNS_STATES")
	if folder == "" {
		t.Skip("only for tools/towns/look.mjs")
	}
	for _, players := range []int{2, 6} {
		var states []json.RawMessage
		eachRound(t, 4, players, func(g *Game) {
			encoded, err := json.Marshal(g.State())
			must(t, err)
			states = append(states, encoded)
		})
		encoded, err := json.Marshal(states)
		must(t, err)
		must(t, os.WriteFile(filepath.Join(folder, fmt.Sprintf("%d.json", players)), encoded, 0o644))
	}
}
