package game

import (
	"bytes"
	"encoding/json"
	"flag"
	"os"
	"slices"
	"testing"
)

const reelFile = "../../../frontend/src/reel/moments.json"

var update = flag.Bool("update", false, "write the moments of the introductory reel to the frontend")

// moments is every state the reel puts on the board. Each is told as what differs from the first, which keeps the file small.
type moments struct {
	Base    map[string]json.RawMessage            `json:"base"`
	Moments map[string]map[string]json.RawMessage `json:"moments"`
}

// hidden is what the reel never shows and so leaves out, emptied rather than dropped.
var hidden = []string{"log", "companies", "endings", "happenings"}

func (m *moments) note(t *testing.T, name string, g *Game) {
	t.Helper()
	encoded, err := json.Marshal(g.State())
	must(t, err)
	var now map[string]json.RawMessage
	must(t, json.Unmarshal(encoded, &now))
	delete(now, "passed") // the other player's turns are missed only for the telling
	delete(now, "result") // it has an ending of its own
	for _, key := range hidden {
		now[key] = json.RawMessage("[]")
	}
	if m.Base == nil {
		m.Base, m.Moments = now, map[string]map[string]json.RawMessage{}
	}
	if m.Moments[name] != nil {
		t.Fatalf("two moments are called %q", name)
	}
	news := map[string]json.RawMessage{}
	for key, value := range now {
		if !bytes.Equal(value, m.Base[key]) {
			news[key] = value
		}
	}
	m.Moments[name] = news
}

// TestReelIsUpToDate keeps the reel at /about honest: its states come from the engine and the cards of today.
// After a change to either: go test ./internal/game -run Reel -update
func TestReelIsUpToDate(t *testing.T) {
	told := tellReel(t)
	encoded, err := json.Marshal(told)
	must(t, err)
	encoded = append(encoded, '\n')
	if *update {
		must(t, os.WriteFile(reelFile, encoded, 0o644))
		return
	}
	kept, err := os.ReadFile(reelFile)
	must(t, err)
	if !bytes.Equal(kept, encoded) {
		t.Fatal("the reel no longer shows the game as it is: run go test ./internal/game -run Reel -update, then watch it")
	}
}

func tellReel(t *testing.T) *moments {
	t.Helper()
	m := &moments{}
	g := reelAtTimeshare(t, m)

	bought := reelAtTimeshare(t, nil)
	do(t, bought.Game, bought.you, Action{Type: "buy"})
	m.note(t, "timeshareBought", bought.Game)
	for i, offer := range g.state.Card.Offers {
		haggled := reelAtTimeshare(t, nil)
		do(t, haggled.Game, haggled.you, Action{Type: "haggle", Amount: offer})
		if haggled.state.Card.gone() {
			t.Fatal("the seller has gone, which is not what the reel says")
		}
		m.note(t, []string{"timeshareHaggled", "timeshareLowball"}[i], haggled.Game)
	}

	g.endTurn(t)
	m.note(t, "timeshareLeft", g.Game)
	g.throw(t, 2)
	g.deal(t, sizeSmall, g.decks.small, "Toastie trailer")
	m.note(t, "trailer", g.Game)
	do(t, g.Game, g.you, Action{Type: "buy"})
	m.note(t, "trailerBought", g.Game)
	g.endTurn(t)

	g.ringTheBell(t, m)
	g.leaveTheGrind(t, m)
	g.goToDinner(t, m)
	g.buyTheDream(t, m)
	return m
}

// ringTheBell grows the trailer a lap later, and floats it once a few more paydays have gone by.
func (r *reel) ringTheBell(t *testing.T, m *moments) {
	t.Helper()
	r.later(1, 5_000)
	stack(t, r.decks.company[stageStartUp], func(e companyEvent) bool { return e.Title == "A second site" })
	r.throw(t, 4)
	do(t, r.Game, r.you, Action{Type: "buy"})
	r.endTurn(t)

	r.later(17, 6_000)
	r.you.lastNews = newsOther // in those turns the trailer had news of another kind
	stack(t, r.decks.company[stageGrowing], func(e companyEvent) bool { return e.Title == "Ring the bell" })
	r.throw(t, 4)
	m.note(t, "bell", r.Game)
	do(t, r.Game, r.you, Action{Type: "buy"})
	m.note(t, "bellRung", r.Game)
	r.endTurn(t)
}

func (r *reel) leaveTheGrind(t *testing.T, m *moments) {
	t.Helper()
	r.throw(t, 4)
	r.deal(t, sizeBig, r.decks.big, "Corner laundrette")
	m.note(t, "laundrette", r.Game)
	do(t, r.Game, r.you, Action{Type: "buy"})
	m.note(t, "laundretteBought", r.Game)
	r.endTurn(t)
	equal(t, "ring", r.you.Ring, ringOuter)
	m.note(t, "escaped", r.Game)
}

func (r *reel) goToDinner(t *testing.T, m *moments) {
	t.Helper()
	r.throw(t, 1, 1)
	equal(t, "card", r.state.Card.Title, reelRestaurant)
	m.note(t, "dinner", r.Game)
	do(t, r.Game, r.you, Action{Type: "buy"})
	m.note(t, "dined", r.Game)
	r.endTurn(t)
}

// buyTheDream takes up the story when the money and the passport are nearly there, and then lets the bots' own judgement play the game out.
func (r *reel) buyTheDream(t *testing.T, m *moments) {
	t.Helper()
	dream := r.dream(r.you.DreamID)
	for _, pos := range []int{1, 3, 15, 19, 23} {
		space := &r.state.Outer[pos]
		r.holdStake(r.you, pos)
		r.you.stamp(placeStamp(space.Place))
	}
	for _, pos := range []int{5, 10, 13} {
		r.you.stamp(placeStamp(r.state.Outer[pos].Place))
	}
	r.you.refresh()
	sendOut(r.rival, 2_500_000)
	r.becomeKnown(r.rival)
	for _, pos := range []int{11, 31} {
		space := &r.state.Outer[pos]
		r.holdStake(r.rival, pos)
		r.rival.stamp(placeStamp(space.Place))
	}
	for _, pos := range []int{2, 3, 5, 10, 13, 15, 18, 19, 21, 26, 29} {
		r.rival.stamp(placeStamp(r.state.Outer[pos].Place))
	}
	r.rival.refresh()
	r.rival.Pos = 1
	r.later(23, dream.Price-r.you.OuterIncome+1_900_000) // with enough kept back for a real choice when the first problem comes
	r.state.TurnNo += 80

	m.note(t, "nearly", r.Game)
	r.throw(t, 2, 3)
	equal(t, "stamps", len(r.you.Stamps), dream.Stamps)
	m.note(t, "dream", r.Game)
	do(t, r.Game, r.you, Action{Type: "buy"})
	m.note(t, "dreamBought", r.Game)

	// So that the problem is the one the reel tells, and comes before the event does.
	r.rival.SkipTurns, r.you.faced, r.you.landings = 0, []string{"check-in", "two-weddings", "the-sheets"}, problemEvery-1
	asked, shut := false, false
	for r.inPlay() && r.state.TurnNo <= 2*simTurnsPerPlayer {
		id := r.Pending()[0]
		must(t, r.Apply(id, r.BotAction(id)))
		if card := r.state.Card; !asked && card.isProblem() && card.unanswered() && r.state.TurnID == r.you.ID {
			asked = true
			m.note(t, "problem", r.Game)
		}
		if w := r.state.World; !shut && w != nil && w.Phase == worldOn {
			shut = true
			m.note(t, "world", r.Game)
		}
	}
	equal(t, "winner", r.state.WinnerID, r.you.ID)
	if !slices.ContainsFunc(r.state.Scores, func(s Score) bool { return s.PlayerID == r.rival.ID && s.Dream > 0 }) {
		t.Fatal("the other player should have given you a game")
	}
	m.note(t, "won", r.Game)
}
