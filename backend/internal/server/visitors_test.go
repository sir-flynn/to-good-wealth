package server

import (
	"bytes"
	"fmt"
	"log/slog"
	"net/netip"
	"strings"
	"testing"
	"time"

	"github.com/coder/websocket"

	"github.com/sir-flynn/to-good-wealth/backend/internal/address"
	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

func network(third, fourth int) address.Origin {
	return address.Group(netip.MustParseAddr(fmt.Sprintf("2001:db8:%x:%x::1", third, fourth)))
}

func TestOneSiteCannotTakeEveryRoom(t *testing.T) {
	limits := DefaultLimits()
	v := newVisitors(limits)
	created := 0
	for n := range 200 {
		from := network(1, n)
		if v.connect(from) != "" {
			continue
		}
		for v.mayEnter(from, true) {
			created++
		}
	}
	if want := int(limits.CreateBurst) * address.SiteFactor; created != want {
		t.Fatalf("one /48 created %d rooms, want %d", created, want)
	}
	other := network(2, 0)
	if v.connect(other) != "" || !v.mayEnter(other, true) {
		t.Fatal("a neighbouring site was refused too")
	}
	for n := range 200 {
		v.connect(network(3, n))
	}
	if refusal := v.connect(network(3, 0)); refusal != refusedAddress {
		t.Fatalf("one /48 may open any number of connections: %q", refusal)
	}
}

func TestConnectionThatNeverJoinsIsClosed(t *testing.T) {
	limits := DefaultLimits()
	limits.JoinWithin = 100 * time.Millisecond
	web := startServer(t, Config{}, limits, room.DefaultTimings())
	seated := dial(t, web)
	seated.create("Ada")
	dial(t, web).closedWith(websocket.StatusPolicyViolation)
	seated.send(map[string]any{"type": "addBot"})
	seated.next("state")
}

func TestActivityLogNamesNobody(t *testing.T) {
	var out bytes.Buffer
	before := slog.Default()
	slog.SetDefault(slog.New(slog.NewTextHandler(&out, nil)))
	t.Cleanup(func() { slog.SetDefault(before) })
	s, err := New(Config{}, DefaultLimits(), room.NewManager(room.DefaultTimings(), 5))
	if err != nil {
		t.Fatal(err)
	}
	s.visitors.connect(network(1, 1))
	s.tally.refused("server_full")
	s.tally.refused("server_full")
	s.logActivity()
	log := out.String()
	for _, want := range []string{"connections=1", "server_full:2", "every room is taken"} {
		if !strings.Contains(log, want) {
			t.Errorf("no %q in %s", want, log)
		}
	}
	if strings.Contains(log, "2001:") {
		t.Errorf("an address was logged: %s", log)
	}
}
