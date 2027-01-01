package room

import (
	"encoding/json"
	"slices"
	"sync"
	"testing"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// fakeClient remembers what a room told it.
type fakeClient struct {
	mu     sync.Mutex
	token  string
	last   *game.State
	mine   *game.Private
	raw    []string // every message, as it came
	shared []byte   // the part of the last state that is for the whole table
	drops  []DropReason
	notes  []string // refusals and other notices
}

func (c *fakeClient) Send(message []byte) {
	var m struct {
		Token   string
		Message string
		State   *game.State
		Mine    *game.Private
	}
	if err := json.Unmarshal(message, &m); err != nil {
		panic(err)
	}
	c.mu.Lock()
	defer c.mu.Unlock()
	c.raw = append(c.raw, string(message))
	if m.Token != "" {
		c.token = m.Token
	}
	if m.Message != "" {
		c.notes = append(c.notes, m.Message)
	}
	if m.State != nil {
		c.last, c.mine = m.State, m.Mine
		if m.Mine != nil { // as the page does it: what is theirs takes the place of what everybody gets
			if m.Mine.Mine == nil {
				m.Mine.Mine = &game.Mine{}
			}
			for i, p := range m.State.Players {
				if p.ID == m.Mine.Player.ID {
					m.State.Players[i] = m.Mine.Player
				}
			}
			if m.Mine.Card != nil {
				m.State.Card = m.Mine.Card
			}
		}
	}
}

func (c *fakeClient) SendState(shared, mine []byte) {
	c.Send(WithMine(shared, mine))
	c.mu.Lock()
	defer c.mu.Unlock()
	c.shared = shared
}

func (c *fakeClient) Drop(reason DropReason) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.drops = append(c.drops, reason)
}

func (c *fakeClient) dropped() []DropReason {
	c.mu.Lock()
	defer c.mu.Unlock()
	return slices.Clone(c.drops)
}

func (c *fakeClient) heard() []string {
	c.mu.Lock()
	defer c.mu.Unlock()
	return slices.Clone(c.notes)
}

func (c *fakeClient) state() *game.State {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.last
}

func (c *fakeClient) player(id string) *game.Player {
	for _, p := range c.state().Players {
		if p.ID == id {
			return p
		}
	}
	return nil
}

// missed is what the room has kept for somebody who is away, which no seat but theirs is sent.
func (s *Session) missed(t *testing.T) (missed game.Missed) {
	t.Helper()
	must(t, s.room.locked(func() error {
		for _, p := range s.room.game.State().Players {
			if p.ID == s.playerID && p.Missed != nil {
				missed = *p.Missed
			}
		}
		return nil
	}))
	return missed
}

func must(t *testing.T, err error) {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
}

// table opens a room with two connected humans who are ready to start; the first is the host.
func table(t *testing.T, m *Manager) (host, guest *Session, hostView, guestView *fakeClient) {
	t.Helper()
	hostView, guestView = &fakeClient{}, &fakeClient{}
	host, err := m.Create("Ada", hostView, func() {})
	must(t, err)
	guest, err = m.Join(hostView.state().Code, "Ben", guestView)
	must(t, err)
	must(t, guest.SetReady(true))
	return host, guest, hostView, guestView
}
