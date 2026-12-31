package room

import (
	"encoding/json"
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
		if ada.told(bens) || ben.told(adas) || cleo.told(adas) || cleo.told(bens) || cleo.told(`"mine"`) {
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
	if again.told(adas) || again.told(bens) || again.told(`"mine"`) {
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
	shared := encode(stateMessage{Type: "state", State: game.New("ABCDE", newGameRand()).State()})
	before := string(shared)
	if got := WithMine(shared, encodeMine(nil)); &got[0] != &shared[0] {
		t.Error("a seat with nothing of its own needs no copy")
	}
	var message stateMessage
	must(t, json.Unmarshal(WithMine(shared, encodeMine(&game.Mine{Evidence: map[string]string{"suit-1": `She said "no".`}})), &message))
	if message.State.Code != "ABCDE" || message.Mine.Evidence["suit-1"] != `She said "no".` {
		t.Errorf("got %+v", message)
	}
	if string(shared) != before {
		t.Error("one player's part was written into what everybody gets")
	}
}
