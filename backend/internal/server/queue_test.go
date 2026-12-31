package server

import (
	"encoding/json"
	"fmt"
	"testing"

	"github.com/sir-flynn/to-good-wealth/backend/internal/address"
	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

// What is only for one player is a small part of a message, and the only part that a queue may have a copy of.
func TestAQueueSharesTheStateWithTheRestOfTheTable(t *testing.T) {
	s, err := New(Config{}, DefaultLimits(), room.NewManager(room.DefaultTimings(), 1))
	if err != nil {
		t.Fatal(err)
	}
	a, b := newConn(s, nil, address.Origin{}), newConn(s, nil, address.Origin{})
	shared := []byte(`{"type":"state","state":{}}`)
	for i, c := range []*conn{a, b} {
		c.SendState(shared, fmt.Appendf(nil, `{"letters":%d}`, i+1))
	}
	first, second := <-a.queue, <-b.queue
	if &first.body[0] != &shared[0] || &second.body[0] != &shared[0] {
		t.Error("a queue has a copy of its own")
	}
	var got struct{ Mine struct{ Letters int } }
	if err := json.Unmarshal(room.WithMine(second.body, second.mine), &got); err != nil || got.Mine.Letters != 2 {
		t.Errorf("got %+v, %v", got, err)
	}
}
