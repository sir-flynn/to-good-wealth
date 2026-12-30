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
	mu    sync.Mutex
	token string
	last  *game.State
	mine  *game.Mine
	heard []string // every message, as it came
	drops []DropReason
}

func (c *fakeClient) Send(message []byte) {
	var m struct {
		Token string
		State *game.State
		Mine  *game.Mine
	}
	if err := json.Unmarshal(message, &m); err != nil {
		panic(err)
	}
	c.mu.Lock()
	defer c.mu.Unlock()
	c.heard = append(c.heard, string(message))
	if m.Token != "" {
		c.token = m.Token
	}
	if m.State != nil {
		c.last, c.mine = m.State, m.Mine
	}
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

func must(t *testing.T, err error) {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
}

// table opens a room with two connected humans; the first is the host.
func table(t *testing.T, m *Manager) (host, guest *Session, hostView, guestView *fakeClient) {
	t.Helper()
	hostView, guestView = &fakeClient{}, &fakeClient{}
	host, err := m.Create("Ada", hostView, func() {})
	must(t, err)
	guest, err = m.Join(hostView.state().Code, "Ben", guestView)
	must(t, err)
	return host, guest, hostView, guestView
}
