package game

import (
	"encoding/json"
	"math/rand/v2"
	"os"
	"testing"
)

const (
	townGameFile   = "../../../frontend/src/scene/town/visitsGame.json"
	townGameRounds = 53
)

// townStep is what the towns and the camera go by after one move: nothing that a player has only to themselves.
type townStep struct {
	Round    int          `json:"round"`
	TurnNo   int          `json:"turnNo"`
	TurnID   string       `json:"turnId"`
	Phase    string       `json:"phase"`
	Waiting  []string     `json:"waiting"`
	Card     *townCard    `json:"card"`
	Roll     *townRoll    `json:"roll,omitempty"`     // only when it is new
	Happened []Happening  `json:"happened,omitempty"` // to something with a plot, since the step before
	Players  []townPlayer `json:"players,omitempty"`  // whose town may have changed
}

type townRoll struct {
	Seq      int    `json:"seq"`
	PlayerID string `json:"playerId"`
	Ring     string `json:"ring"`
	From     int    `json:"from"`
	To       int    `json:"to"`
}

type townCard struct {
	ID    string `json:"id"`
	Taken bool   `json:"taken,omitempty"`
}

type townPlayer struct {
	ID       string        `json:"id"`
	Ring     string        `json:"ring"`
	Children int           `json:"children"`
	Holdings []townHolding `json:"holdings"`
}

type townHolding struct {
	ID      string   `json:"id"`
	Kind    string   `json:"kind"`
	Class   string   `json:"class"`
	Name    string   `json:"name"`
	Plot    *int     `json:"plot,omitempty"`
	PlaceID string   `json:"placeId,omitempty"`
	Stage   int      `json:"stage,omitempty"`
	Level   int      `json:"level,omitempty"`
	RunDown bool     `json:"runDown,omitempty"`
	Works   *Works   `json:"works,omitempty"`
	Garden  []string `json:"garden,omitempty"`
}

func townPlayerOf(p *Player) townPlayer {
	out := townPlayer{ID: p.ID, Ring: p.Ring, Children: p.Children, Holdings: []townHolding{}}
	for _, h := range p.Holdings {
		if h.Kind != kindShares {
			out.Holdings = append(out.Holdings, townHolding{h.ID, h.Kind, h.Class, h.Name, h.Plot, h.PlaceID, h.Stage, h.Level, h.RunDown || h.Snag != "", h.Works, h.Garden})
		}
	}
	return out
}

// TestTownGame plays a game between four bots for the frontend's test of the towns' camera. The file need not follow every change of a
// rule or a card, so this only sees that one can still be told. To write it again: go test ./internal/game -run TownGame -update
func TestTownGame(t *testing.T) {
	for seed := range uint64(200) {
		g := New("TOWN", rand.New(rand.NewPCG(seed, 7)))
		for i, id := range []string{"p0", "p1", "p2", "p3"} {
			must(t, g.AddPlayer(id, id, i > 0))
			must(t, g.SetDream(id, pickByTerms(g).ID))
		}
		must(t, g.Start("p0"))
		steps := tellTownGame(t, g)
		if g.state.Phase != phaseOver || steps[len(steps)-1].Round != townGameRounds {
			continue
		}
		if *update {
			writeTownGame(t, steps)
		}
		return
	}
	t.Fatalf("no game of %d rounds", townGameRounds)
}

func tellTownGame(t *testing.T, g *Game) []townStep {
	t.Helper()
	var steps []townStep
	roll, told, towns := 0, 0, map[string]string{}
	note := func() {
		s := &g.state
		step := townStep{Round: s.Race.Round, TurnNo: s.TurnNo, TurnID: s.TurnID, Phase: s.Phase, Waiting: g.Pending()}
		if s.Card != nil {
			step.Card = &townCard{s.Card.ID, s.Card.Taken}
		}
		if s.LastRoll != nil && s.LastRoll.Seq != roll {
			r := s.LastRoll
			step.Roll, roll = &townRoll{r.Seq, r.PlayerID, r.Ring, r.From, r.To}, r.Seq
		}
		for _, h := range s.Happenings {
			if h.Seq > told {
				told = h.Seq
				if h.Plot != nil || h.Kind == saysFreshStart {
					step.Happened = append(step.Happened, Happening{Seq: h.Seq, Kind: h.Kind, PlayerID: h.PlayerID, OtherID: h.OtherID, HoldingID: h.HoldingID, Plot: h.Plot, Shot: h.Shot})
				}
			}
		}
		for _, p := range s.Players {
			town := townPlayerOf(p)
			encoded, err := json.Marshal(town)
			must(t, err)
			if towns[p.ID] != string(encoded) {
				towns[p.ID] = string(encoded)
				step.Players = append(step.Players, town)
			}
		}
		steps = append(steps, step)
	}
	note()
	for g.inPlay() && g.state.Race.Round <= townGameRounds {
		id := g.Pending()[0]
		must(t, g.Apply(id, g.BotAction(id)))
		note()
	}
	return steps
}

// writeTownGame puts each step on a line of its own.
func writeTownGame(t *testing.T, steps []townStep) {
	t.Helper()
	out := []byte("[\n")
	for i, step := range steps {
		encoded, err := json.Marshal(step)
		must(t, err)
		out = append(out, encoded...)
		if i < len(steps)-1 {
			out = append(out, ',')
		}
		out = append(out, '\n')
	}
	must(t, os.WriteFile(townGameFile, append(out, ']', '\n'), 0o644))
}
