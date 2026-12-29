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
	drops []DropReason
	told  []string // refusals and other notices
}

func (c *fakeClient) Send(message []byte) {
	var m struct {
		Token   string
		Message string
		State   *game.State
	}
	if err := json.Unmarshal(message, &m); err != nil {
		panic(err)
	}
	c.mu.Lock()
	defer c.mu.Unlock()
	if m.Token != "" {
		c.token = m.Token
	}
	if m.Message != "" {
		c.told = append(c.told, m.Message)
	}
	if m.State != nil {
		c.last = m.State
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

func (c *fakeClient) heard() []string {
	c.mu.Lock()
	defer c.mu.Unlock()
	return slices.Clone(c.told)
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
