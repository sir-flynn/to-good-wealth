package room

import (
	"encoding/json"
	"strings"
	"testing"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

func (c *fakeClient) lastLetters(t *testing.T) *game.Letters {
	t.Helper()
	c.mu.Lock()
	defer c.mu.Unlock()
	for i := len(c.raw) - 1; i >= 0; i-- {
		var m lettersMessage
		if strings.HasPrefix(c.raw[i], `{"type":"letters"`) {
			must(t, json.Unmarshal([]byte(c.raw[i]), &m))
			return &m.Letters
		}
	}
	return nil
}

func TestLettersGoOnlyToWhoeverAsksForTheirOwn(t *testing.T) {
	m := NewManager(DefaultTimings(), 5)
	host, guest, ada, ben := table(t, m)
	fromNothing(t, host, guest) // what they begin with would bring the first letter about tax
	must(t, host.Start())
	must(t, host.SendLetters())
	if got := ada.lastLetters(t); got == nil || got.Letters == nil || len(got.Letters) != 0 {
		t.Fatalf("Ada was sent %+v", got)
	}
	if ben.told(`"type":"letters"`) {
		t.Error("Ben was sent somebody else's letters")
	}
	back := &fakeClient{}
	again, err := m.Rejoin(ada.state().Code, ada.token, back)
	must(t, err)
	if host.SendLetters() == nil {
		t.Error("a connection that has lost its seat can still read the letters")
	}
	must(t, again.SendLetters())
	if back.lastLetters(t) == nil {
		t.Error("the letters did not survive a new connection")
	}
}
