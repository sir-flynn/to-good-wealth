package server

import (
	"bytes"
	"encoding/json"
	"fmt"
	"slices"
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
	first, _ := a.outbox.take()
	second, _ := b.outbox.take()
	if &first.body[0] != &shared[0] || &second.body[0] != &shared[0] {
		t.Error("a queue has a copy of its own")
	}
	var got struct{ Mine struct{ Letters int } }
	if err := json.Unmarshal(room.WithMine(second.body, second.mine), &got); err != nil || got.Mine.Letters != 2 {
		t.Errorf("got %+v, %v", got, err)
	}
}

// A page that reads slowly would otherwise have a long row of answers wait, each with all of its letters.
func TestNobodyWhoIsBehindIsSentMoreLetters(t *testing.T) {
	o := newOutbox()
	for range 4 {
		if o.behind() {
			t.Fatal("a few that wait are nothing to hold back for")
		}
		o.put(outgoing{}, 32)
	}
	if !o.behind() {
		t.Error("four messages wait and more letters would be sent")
	}
	o.take()
	if o.behind() {
		t.Error("letters are still held back once the rest is read")
	}
}

func TestLettersAskedForByWhoeverIsBehindAreNotAdded(t *testing.T) {
	s, err := New(Config{}, DefaultLimits(), room.NewManager(room.DefaultTimings(), 1))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(s.rooms.Close)
	c := newConn(s, nil, address.Origin{})
	if err := c.handle([]byte(`{"type":"create","name":"Ada"}`)); err != nil {
		t.Fatal(err)
	}
	answers := func() (n int) {
		c.outbox.mu.Lock()
		defer c.outbox.mu.Unlock()
		for _, each := range c.outbox.waiting {
			if bytes.Contains(each.body, []byte(`"type":"letters"`)) {
				n++
			}
		}
		return n
	}
	ask := func() {
		if err := c.handle([]byte(`{"type":"letters"}`)); err != nil {
			t.Fatal(err)
		}
	}
	if ask(); answers() != 1 {
		t.Fatalf("%d answers wait for somebody who keeps up", answers())
	}
	for !c.outbox.behind() {
		c.Send([]byte("more"))
	}
	if ask(); answers() != 1 {
		t.Errorf("%d answers wait for somebody who is behind", answers())
	}
}

// Whoever stops reading would have the server keep state after state, of up to 82 KB each, though the last of them says it all.
func TestOnlyTheNewestStateWaits(t *testing.T) {
	limits := DefaultLimits()
	limits.SendQueue = 3
	s, err := New(Config{}, limits, room.NewManager(room.DefaultTimings(), 1))
	if err != nil {
		t.Fatal(err)
	}
	c := newConn(s, nil, address.Origin{})
	c.Send([]byte("joined"))
	for i := range 100 {
		c.SendState(fmt.Appendf(nil, "state %d", i), fmt.Appendf(nil, "mine %d", i))
		if i == 40 {
			c.Send([]byte("letters"))
		}
	}
	c.Send([]byte("error"))
	if c.ctx.Err() != nil {
		t.Fatal("cut off for states alone")
	}
	c.Send([]byte("one too many"))
	if c.ctx.Err() == nil {
		t.Error("still there with more waiting than it may have")
	}
	var got []string
	for {
		<-c.outbox.ready
		message, _ := c.outbox.take()
		got = append(got, string(message.body)+string(message.mine))
		if len(c.outbox.ready) == 0 {
			break
		}
	}
	if want := []string{"joined", "letters", "state 99mine 99", "error"}; !slices.Equal(got, want) {
		t.Errorf("got %q, want %q", got, want)
	}
}
