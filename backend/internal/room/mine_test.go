package room

import (
	"encoding/json"
	"strconv"
	"strings"
	"testing"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// told tells whether anything a client was ever sent mentions some words.
func (c *fakeClient) told(words string) bool {
	c.mu.Lock()
	defer c.mu.Unlock()
	return strings.Contains(strings.Join(c.raw, "\n"), words)
}

func (c *fakeClient) evidence(id string) string {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.mine == nil {
		return ""
	}
	return c.mine.Evidence[id]
}

// What one player keeps to themselves must never reach another player's connection, whoever comes, goes or comes back.
func TestPrivateFactsReachOnlyTheirOwner(t *testing.T) {
	const adas, bens = "The builder wrote twice.", "Eleven guests complained."
	timings := DefaultTimings()
	timings.ShowEvery = 0 // nothing is held back, so every change is told at once
	m := NewManager(timings, 5)
	host, guest, ada, ben := table(t, m)
	fromNothing(t, host, guest) // or whoever goes first has a letter about tax of their own
	cleo := &fakeClient{}
	code := ada.state().Code
	third, err := m.Join(code, "Cleo", cleo)
	must(t, err)
	must(t, third.SetReady(true))
	must(t, host.Start())
	must(t, host.room.locked(func() error {
		host.room.game.Confide(host.playerID, "suit-1", adas)
		host.room.game.Confide(guest.playerID, "suit-1", bens)
		host.room.commit()
		return nil
	}))

	check := func(when string) {
		t.Helper()
		if ada.evidence("suit-1") != adas || ben.evidence("suit-1") != bens {
			t.Fatalf("%s: Ada was told %q and Ben %q", when, ada.evidence("suit-1"), ben.evidence("suit-1"))
		}
		if ada.told(bens) || ben.told(adas) || cleo.told(adas) || cleo.told(bens) || cleo.told(`"evidence"`) {
			t.Fatalf("%s: somebody was told what is not theirs", when)
		}
	}
	check("at first")

	guest.Disconnect() // Ada and Cleo are shown the state without him
	check("while Ben is away")
	back := &fakeClient{}
	_, err = m.Rejoin(code, ben.token, back)
	must(t, err)
	if back.evidence("suit-1") != bens || back.told(adas) {
		t.Fatal("Ben came back to somebody else's facts, or to none")
	}
	check("once Ben is back")

	again := &fakeClient{}
	_, err = m.Rejoin(code, cleo.token, again) // in another tab, with nothing of her own
	must(t, err)
	if again.told(adas) || again.told(bens) || again.told(`"evidence"`) {
		t.Fatal("Cleo was told what is not hers")
	}
	must(t, third.room.locked(func() error {
		third.room.game.Confide(guest.playerID, "suit-1", "")
		third.room.commit()
		return nil
	}))
	if back.evidence("suit-1") != "" {
		t.Fatal("what was taken back is still there")
	}
}

// A copy for every seat, in a queue of 32 for each, would let a few slow connections fill the server.
func TestEverySeatIsHandedTheSameBytes(t *testing.T) {
	host, guest, ada, ben := table(t, NewManager(DefaultTimings(), 5))
	must(t, host.Start())
	must(t, host.room.locked(func() error {
		for _, s := range []*Session{host, guest} {
			host.room.game.Confide(s.playerID, "suit-1", "Only for "+s.playerID)
		}
		host.room.commit()
		return nil
	}))
	if ada.evidence("suit-1") == ben.evidence("suit-1") {
		t.Fatal("each should have something of their own")
	}
	if &ada.shared[0] != &ben.shared[0] {
		t.Error("there is a copy of the whole state for each seat")
	}
}

func TestTheStateIsEncodedOnceForEverybody(t *testing.T) {
	shared := encode(stateMessage{Type: "state", State: game.New("ABCDE", newGameRand()).Public()})
	before := string(shared)
	if got := WithMine(shared, encodeMine(nil)); &got[0] != &shared[0] {
		t.Error("a seat with nothing of its own needs no copy")
	}
	var message struct {
		State game.State
		Mine  game.Mine
	}
	must(t, json.Unmarshal(WithMine(shared, encodeMine(&game.Private{Mine: &game.Mine{Evidence: map[string]string{"suit-1": `She said "no".`}}})), &message))
	if message.State.Code != "ABCDE" || message.Mine.Evidence["suit-1"] != `She said "no".` {
		t.Errorf("got %+v", message)
	}
	if string(shared) != before {
		t.Error("one player's part was written into what everybody gets")
	}
}

// Of a letter from the Ministry the others learn only that one came, from everything that is ever sent to them.
func TestALetterFromTheMinistryReachesOnlyItsReader(t *testing.T) {
	timings := DefaultTimings()
	timings.ShowEvery, timings.SkipBoard = 0, true
	m := NewManager(timings, 5)
	host, guest, ada, ben := table(t, m)
	fromNothing(t, host, guest)
	cleo := &fakeClient{}
	third, err := m.Join(ada.state().Code, "Cleo", cleo)
	must(t, err)
	must(t, third.SetReady(true))
	must(t, host.Start())
	sessions := map[string]*Session{host.playerID: host, guest.playerID: guest, third.playerID: third}
	views := map[string]*fakeClient{host.playerID: ada, guest.playerID: ben, third.playerID: cleo}
	r := host.room
	must(t, r.locked(func() error {
		for _, p := range r.game.State().Players { // each has a return to send, with a sum of its own
			p.Cash, p.Ministry = 1_000_000, &game.Ministry{Free: 1_000, Rate: 40, DueIn: 6, Due: 7_000_001 + 10*len(p.Name)*int(p.ID[1])}
		}
		return nil
	}))
	came := map[string]bool{}
	for range 200 {
		var id string
		var a game.Action
		var card *game.Card
		must(t, r.locked(func() error {
			id, card = r.game.Pending()[0], r.game.State().Card
			a = r.game.IdleAction(id)
			return nil
		}))
		if card != nil && card.Return != nil && card.Tax.Outcome == nil {
			came[id] = true
			if own := views[id].state().Card; own == nil || own.Title != card.Title || own.Return == nil {
				t.Fatalf("its reader was sent %+v", own)
			}
			for other, view := range views {
				if other == id {
					continue
				}
				if seen := view.state().Card; seen == nil || seen.From != "ministry" || seen.Title != "" || seen.Body != "" || seen.Return != nil || seen.Tax != nil {
					t.Fatalf("somebody else was sent %+v", seen)
				}
				for _, words := range []string{card.Title, card.Body, card.Tax.Answers[2], strconv.Itoa(card.Return.Tax), strconv.Itoa(card.Return.Monthly)} {
					if view.told(words) && !came[other] { // who has had one of their own knows the words
						t.Fatalf("somebody else was told %q", words)
					}
				}
			}
		}
		if len(came) == len(views) {
			return
		}
		must(t, sessions[id].Act(a))
	}
	t.Fatalf("only %d of them had a letter", len(came))
}
