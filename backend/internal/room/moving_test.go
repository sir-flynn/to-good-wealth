package room

import (
	"encoding/json"
	"errors"
	"testing"
	"testing/synctest"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/slot"
)

// mover also remembers where it was told to go.
type mover struct {
	fakeClient
	to movedMessage
}

func (c *mover) Send(message []byte) {
	var m movedMessage
	if err := json.Unmarshal(message, &m); err == nil && m.Type == "moved" {
		c.mu.Lock()
		defer c.mu.Unlock()
		c.to = m
		return
	}
	c.fakeClient.Send(message)
}

// finished opens a table of two people and a bot whose game is over.
func finished(t *testing.T, m *Manager) (host, guest *Session, hostView, guestView *mover) {
	t.Helper()
	hostView, guestView = &mover{}, &mover{}
	host, err := m.Create("Ada", hostView, func() {})
	must(t, err)
	guest, err = m.Join(hostView.state().Code, "Ben", guestView)
	must(t, err)
	must(t, host.AddBot())
	must(t, host.SetDream("aqualot"))
	must(t, host.SetPiece("yacht", hostView.state().Players[0].Colour))
	must(t, guest.SetReady(true))
	must(t, host.Start())
	must(t, host.room.locked(func() error {
		host.room.game.State().Phase = "over"
		host.room.commit()
		return nil
	}))
	return host, guest, hostView, guestView
}

func TestARematchMovesToTheNewerRelease(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		older, newer := NewManager(DefaultTimings(), 5).In(slot.A), NewManager(DefaultTimings(), 5).In(slot.B)
		host, guest, hostView, guestView := finished(t, older)
		oldToken := guestView.token
		older.Retire(newer.TakeIn)

		if err := guest.Rematch(); err == nil || hostView.to.Code != "" || hostView.state().Phase != "over" {
			t.Fatal("a guest moved the table while the host was there")
		}
		guest.Disconnect()
		must(t, host.Rematch())
		if slot.Of(hostView.to.Code) != slot.B || hostView.to.Token == "" {
			t.Fatalf("the host was sent to %+v", hostView.to)
		}
		if older.Open() != 0 {
			t.Fatal("the old room stayed open")
		}
		old := hostView.state().Code
		var guestSeat *Moved
		for _, m := range []*Manager{older, older, newer} { // as often as they ask, and after the older release has closed
			_, err := m.Rejoin(old, oldToken, &fakeClient{})
			if !errors.As(err, &guestSeat) || guestSeat.Code != hostView.to.Code || guestSeat.Token == "" || guestSeat.Token == hostView.to.Token {
				t.Fatalf("the guest who was away got %v", err)
			}
			var way *Moved
			if _, err := m.Join(old, "Cleo", &fakeClient{}); !errors.As(err, &way) || way.Code != hostView.to.Code || way.Token != "" {
				t.Fatalf("a friend with the old link got %v", err)
			}
			if _, err := m.Rejoin(old, "guess", &fakeClient{}); !errors.Is(err, errNoRoom) {
				t.Fatalf("a wrong token got %v", err)
			}
		}

		again := &fakeClient{}
		_, err := newer.Rejoin(hostView.to.Code, hostView.to.Token, again)
		must(t, err)
		state := again.state()
		if state.Phase != "lobby" || len(state.Players) != 3 {
			t.Fatalf("the new room is in %s with %d players", state.Phase, len(state.Players))
		}
		me := again.player(state.HostID)
		if me.Name != "Ada" || me.DreamID != "aqualot" || me.Piece != "yacht" || !me.Connected {
			t.Fatalf("the host arrived as %+v", me)
		}
		_, err = newer.Rejoin(guestSeat.Code, guestSeat.Token, &fakeClient{})
		must(t, err)
		if _, err := older.Create("Dan", &fakeClient{}, func() {}); !errors.Is(err, errRetired) {
			t.Fatalf("the older release opened another room: %v", err)
		}
		newer.Close()
	})
}

func TestAMovedTableDoesNotWaitForever(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		older, newer := NewManager(DefaultTimings(), 5), NewManager(DefaultTimings(), 5)
		host, guest, _, _ := finished(t, older)
		older.Retire(newer.TakeIn)
		guest.Disconnect()
		must(t, host.Rematch())
		time.Sleep(DefaultTimings().Empty + time.Second)
		if older.Open() != 0 || newer.Open() != 0 {
			t.Fatalf("%d old and %d new rooms are left with nobody in them", older.Open(), newer.Open())
		}
	})
}

func TestATableThatCannotMovePlaysAgainWhereItIs(t *testing.T) {
	m := NewManager(DefaultTimings(), 5)
	host, _, view, _ := finished(t, m)
	m.Retire(func(Table) (Booking, error) { return Booking{}, errors.New("full") })
	must(t, host.Rematch())
	if view.state().Phase != "lobby" || view.to.Code != "" {
		t.Fatalf("the table is in %s and was sent to %q", view.state().Phase, view.to.Code)
	}
	m.Close()
}

func TestAGuestWithUnknownThingsStillGetsASeat(t *testing.T) {
	m := NewManager(DefaultTimings(), 5)
	booking, err := m.TakeIn(Table{Guests: []Guest{{Name: "Ada", Dream: "gone", Piece: "gone", Colour: "gone"}, {Bot: true}}})
	must(t, err)
	if booking.Tokens[0] == "" || booking.Tokens[1] != "" {
		t.Fatalf("got %+v", booking)
	}
	for _, guests := range [][]Guest{nil, {{Bot: true}}, make([]Guest, 7), {{Name: ""}}} {
		if _, err := m.TakeIn(Table{Guests: guests}); err == nil {
			t.Errorf("%+v were let in", guests)
		}
	}
	if m.Open() != 1 {
		t.Fatalf("%d rooms are open", m.Open())
	}
	m.Close()
}

func TestBotsDoNotTakeAnybodysName(t *testing.T) {
	m := NewManager(DefaultTimings(), 5)
	booking, err := m.TakeIn(Table{Guests: []Guest{{Name: "Ada"}, {Name: "Ottilie", Bot: true}, {Name: "Marlowe"}}})
	must(t, err)
	view := &fakeClient{}
	_, err = m.Rejoin(booking.Code, booking.Tokens[2], view)
	must(t, err)
	for i, want := range []string{"Ada", "Ottilie", "Marlowe"} {
		if got := view.state().Players[i].Name; got != want {
			t.Errorf("player %d is called %q, want %q", i, got, want)
		}
	}
	m.Close()
}
