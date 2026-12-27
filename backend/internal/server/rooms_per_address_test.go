package server

import (
	"errors"
	"testing"
	"testing/synctest"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/address"
	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

func TestRoomsPerAddress(t *testing.T) {
	limits := DefaultLimits()
	limits.RoomsPerIP = 2
	web := startServer(t, Config{}, limits, room.DefaultTimings())
	first, second, third := dial(t, web), dial(t, web), dial(t, web)
	first.create("Ada")
	joined, _ := second.create("Ben")
	third.send(map[string]any{"type": "create", "name": "Cal"})
	if r := third.next("error"); r.Code != errManyRooms.Code || r.Message != errManyRooms.Message {
		t.Fatalf("got %q %q", r.Code, r.Message)
	}
	if refusals := web.Config.Handler.(*Server).tally.take(); refusals[refusedRooms] != 1 || len(refusals) != 1 {
		t.Fatalf("refusals: %v", refusals)
	}
	guest := dial(t, web)
	guest.send(map[string]any{"type": "join", "code": joined.Code, "name": "Dee"})
	guest.next("joined") // joining is not limited

	first.send(map[string]any{"type": "leave"})
	first.closedWith(statusLeft)
	third.create("Cal")
}

// The room still takes up a table when the creator gives up their seat to a guest, so it still counts.
func TestRoomCountsAfterItsCreatorLeaves(t *testing.T) {
	limits := DefaultLimits()
	limits.RoomsPerIP = 1
	web := startServer(t, Config{}, limits, room.DefaultTimings())
	host, guest, other := dial(t, web), dial(t, web), dial(t, web)
	joined, _ := host.create("Ada")
	guest.send(map[string]any{"type": "join", "code": joined.Code, "name": "Ben"})
	guest.next("joined")
	host.send(map[string]any{"type": "leave"})
	host.closedWith(statusLeft)
	other.send(map[string]any{"type": "create", "name": "Cal"})
	other.refused(errManyRooms.Code)
	guest.send(map[string]any{"type": "leave"})
	guest.closedWith(statusLeft)
	other.create("Cal")
}

func TestRoomThatNeverOpenedDoesNotCount(t *testing.T) {
	limits := DefaultLimits()
	limits.RoomsPerIP = 1
	client := dial(t, startServer(t, Config{}, limits, room.DefaultTimings()))
	for range 2 {
		client.send(map[string]any{"type": "create", "name": " "})
		client.refused("bad_request")
	}
	client.create("Ada")
}

func mayOpen(v *visitors, from address.Origin) bool {
	c, _ := v.claimRoom(from)
	return c != nil
}

func TestRoomsPerSite(t *testing.T) {
	limits := DefaultLimits()
	v := newVisitors(limits)
	var claims []*claim
	for n := range 50 {
		for c, _ := v.claimRoom(network(1, n)); c != nil; c, _ = v.claimRoom(network(1, n)) {
			claims = append(claims, c)
		}
		if n == 0 && len(claims) != limits.RoomsPerIP {
			t.Fatalf("one /64 opened %d rooms", len(claims))
		}
	}
	if want := limits.RoomsPerIP * address.SiteFactor; len(claims) != want {
		t.Fatalf("one /48 opened %d rooms, want %d", len(claims), want)
	}
	if !mayOpen(v, network(2, 0)) {
		t.Fatal("a neighbouring site was refused too")
	}
	claims[0].release()
	claims[0].release() // closing twice frees one place only
	if !mayOpen(v, network(1, 40)) || mayOpen(v, network(1, 41)) {
		t.Fatal("one closed room should make space for exactly one")
	}
}

func TestOpenRoomsAreNotForgotten(t *testing.T) {
	limits := DefaultLimits()
	limits.RoomsPerIP = 1
	v := newVisitors(limits)
	from := network(1, 1)
	v.connect(from)
	open, _ := v.claimRoom(from)
	v.disconnect(from)
	later := time.Now().Add(2 * forgetAfter)
	v.sweep(later)
	if mayOpen(v, from) {
		t.Fatal("the room was forgotten once its creator had been away for a while")
	}
	open.release()
	v.sweep(later.Add(2 * forgetAfter))
	if len(v.known) != 0 {
		t.Fatalf("%d visitors kept for nothing", len(v.known))
	}
}

func TestClosedServerFreesItsRooms(t *testing.T) {
	web := startServer(t, Config{}, DefaultLimits(), room.DefaultTimings())
	s := web.Config.Handler.(*Server)
	client := dial(t, web)
	client.create("Ada")
	s.rooms.Close()
	client.closedWith(statusRoomClosed)
	s.visitors.mu.Lock()
	defer s.visitors.mu.Unlock()
	for _, who := range s.visitors.known {
		if len(who.rooms) != 0 {
			t.Fatalf("%d rooms still counted", len(who.rooms))
		}
	}
}

// Somebody who opens games and walks away must not shut out everyone else behind the same address or site.
func TestAbandonedRoomsMakeWay(t *testing.T) {
	for name, test := range map[string]struct {
		rooms int
		from  func(n int) address.Origin
	}{
		"address": {DefaultLimits().RoomsPerIP, func(int) address.Origin { return network(1, 0) }},
		"site":    {DefaultLimits().RoomsPerIP * address.SiteFactor, func(n int) address.Origin { return network(1, n/DefaultLimits().RoomsPerIP) }},
	} {
		t.Run(name, func(t *testing.T) {
			synctest.Test(t, func(t *testing.T) {
				s, err := New(Config{}, DefaultLimits(), room.NewManager(room.DefaultTimings(), 100))
				if err != nil {
					t.Fatal(err)
				}
				defer s.rooms.Close()
				host := func(n int) (*room.Session, error) { return newConn(s, nil, test.from(n)).create("Ada") }
				var first *room.Session
				for n := range test.rooms {
					session, err := host(n)
					if err != nil {
						t.Fatal(err)
					}
					if first == nil {
						first = session
					}
					if err := errors.Join(session.AddBot(), session.Start()); err != nil {
						t.Fatal(err)
					}
					if n > 0 {
						session.Disconnect()
					}
				}
				if _, err := host(test.rooms); err != errManyRooms {
					t.Fatalf("a room was given up as soon as it was empty: %v", err)
				}
				time.Sleep(time.Minute)
				for n := 1; n < test.rooms; n++ {
					if _, err := host(test.rooms + n); err != nil {
						t.Fatalf("abandoned room %d is in the way: %v", n, err)
					}
				}
				if _, err := host(test.rooms); err != errManyRooms {
					t.Fatalf("with somebody in every room: %v", err)
				}
				if err := first.Leave(); err != nil {
					t.Fatalf("the game somebody was still in was closed: %v", err)
				}
			})
		})
	}
}
