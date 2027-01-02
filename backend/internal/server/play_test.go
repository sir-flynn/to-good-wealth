package server

import (
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

func TestCreateJoinStartAndPlay(t *testing.T) {
	web := defaultServer(t)
	host, guest := dial(t, web), dial(t, web)
	joined, state := host.create("  Ada ")
	if state.Code != joined.Code || state.HostID != joined.PlayerID || state.Players[0].Name != "Ada" {
		t.Fatalf("unexpected lobby: %+v", state)
	}

	guest.send(map[string]any{"type": "join", "code": strings.ToLower(joined.Code), "name": "Ben"})
	second := guest.next("joined")
	guest.next("state")
	host.next("state")

	guest.send(map[string]any{"type": "start"})
	guest.refused("not_allowed")
	guest.send(map[string]any{"type": "addBot"})
	guest.refused("not_allowed")

	piece := game.Pieces[0]
	if piece == state.Players[0].Piece {
		piece = game.Pieces[1] // choosing the same one again would show nothing
	}
	host.send(map[string]any{"type": "setPiece", "piece": piece, "colour": state.Players[0].Colour})
	if state = host.next("state").State; state.Players[0].Piece != piece {
		t.Fatalf("piece is %q", state.Players[0].Piece)
	}
	guest.next("state")
	wanted := unseatedDreams(state)[0]
	host.send(map[string]any{"type": "setDream", "dreamId": wanted})
	for _, client := range []*testClient{host, guest} {
		seen := client.next("state").State
		if got := seen.Players[0].DreamID; got != wanted {
			t.Fatalf("the dream is %q, want %q", got, wanted)
		}
		if n := spacesFor(seen, wanted); n != 1 {
			t.Fatalf("%d spaces hold the new dream", n)
		}
	}

	host.send(map[string]any{"type": "addBot"})
	bots := guest.next("state").State.Players
	host.next("state")
	host.send(map[string]any{"type": "removePlayer", "playerId": joined.PlayerID})
	host.refused("not_allowed")
	host.send(map[string]any{"type": "removePlayer", "playerId": bots[2].ID})
	if n := len(host.next("state").State.Players); n != 2 {
		t.Fatalf("%d players after removing the bot", n)
	}
	guest.next("state")

	host.send(map[string]any{"type": "start"})
	host.refused("not_allowed") // nobody starts without somebody who is still choosing
	guest.send(map[string]any{"type": "setReady", "ready": true})
	if guest.next("state"); !host.next("state").State.Players[1].Ready {
		t.Fatal("the host was not told that the guest is ready")
	}

	host.send(map[string]any{"type": "start"})
	state = host.next("state").State
	guest.next("state")
	if len(state.Dreams) != 6 {
		t.Fatalf("%d dreams in play", len(state.Dreams))
	}
	for _, p := range state.Players {
		if !slices.ContainsFunc(state.Dreams, func(d game.Dream) bool { return d.ID == p.DreamID }) {
			t.Fatalf("%s is saving for %s, which is not in play", p.Name, p.DreamID)
		}
	}
	guest.send(map[string]any{"type": "pause"})
	guest.next("state")
	host.next("state")
	host.send(map[string]any{"type": "agreePause"})
	if guest.next("state"); !host.next("state").State.Pause.On {
		t.Fatal("both agreed, and there is no pause")
	}
	host.send(map[string]any{"type": "resume"})
	guest.next("state")
	host.next("state")
	current, other := host, guest
	if state.TurnID == second.PlayerID {
		current, other = guest, host
	}
	other.send(map[string]any{"type": "roll", "dice": 1})
	other.refused("not_allowed")
	current.send(map[string]any{"type": "roll", "dice": 1})
	if state = current.next("state").State; state.LastRoll == nil || state.Phase == "roll" {
		t.Fatalf("the roll did nothing: phase %s", state.Phase)
	}
	other.next("state")

	late := dial(t, web)
	late.send(map[string]any{"type": "join", "code": joined.Code, "name": "Cal"})
	late.refused("started")

	guest.send(map[string]any{"type": "leave"})
	if n := len(host.next("state").State.Players); n != 1 {
		t.Fatalf("%d players after leaving", n)
	}
	guest.closedWith(statusLeft)
}

func TestRemovedByTheHost(t *testing.T) {
	web := defaultServer(t)
	host, guest := dial(t, web), dial(t, web)
	joined, _ := host.create("Ada")
	guest.send(map[string]any{"type": "join", "code": joined.Code, "name": "Ada"})
	seat := guest.next("joined")
	if name := guest.next("state").State.Players[1].Name; name != "Ada 2" {
		t.Fatalf("the second Ada is called %q", name)
	}
	host.next("state")
	host.send(map[string]any{"type": "removePlayer", "playerId": seat.PlayerID})
	guest.closedWith(statusRemoved)
	if n := len(host.next("state").State.Players); n != 1 {
		t.Fatalf("%d players left", n)
	}
}

func TestRejoin(t *testing.T) {
	web := defaultServer(t)
	first, second, thief := dial(t, web), dial(t, web), dial(t, web)
	joined, _ := first.create("Ada")

	thief.send(map[string]any{"type": "rejoin", "code": joined.Code, "token": "wrong"})
	thief.refused("not_allowed")
	thief.send(map[string]any{"type": "rejoin", "code": "ZZZZZ", "token": joined.Token})
	thief.refused("no_room")

	second.send(map[string]any{"type": "rejoin", "code": joined.Code, "token": joined.Token})
	if again := second.next("joined"); again.PlayerID != joined.PlayerID || again.Token != joined.Token {
		t.Fatal("rejoined as somebody else")
	}
	if state := second.next("state").State; len(state.Players) != 1 || !state.Players[0].Connected {
		t.Fatalf("unexpected state after rejoining: %+v", state.Players)
	}
	first.closedWith(statusReplaced)
	second.send(map[string]any{"type": "addBot"})
	second.next("state")
}

func TestWholeGameOverWebSockets(t *testing.T) {
	limits := DefaultLimits()
	limits.SendQueue = 100_000
	quick := room.Timings{BotThink: 50 * time.Microsecond, BotRead: 50 * time.Microsecond, BotReadMany: 50 * time.Microsecond,
		BotNext: 50 * time.Microsecond, SkipBoard: true, Absent: time.Millisecond, Turn: 100 * time.Microsecond,
		LobbyGone: time.Minute, Empty: time.Minute, Idle: time.Hour}
	host := dial(t, startServer(t, Config{}, limits, quick))
	host.create("Ada")
	for range 3 {
		host.send(map[string]any{"type": "addBot"})
		host.next("state")
	}
	host.send(map[string]any{"type": "start"})
	for giveUp := time.Now().Add(time.Minute); ; {
		state := host.next("state").State
		if state.Phase == "over" {
			if state.WinnerID == "" {
				t.Fatal("the game ended without a winner")
			}
			t.Logf("won on turn %d", state.TurnNo)
			break
		}
		if time.Now().After(giveUp) {
			t.Fatalf("no winner by turn %d", state.TurnNo)
		}
	}
	host.send(map[string]any{"type": "rematch"})
	if state := host.next("state").State; state.Phase != "lobby" {
		t.Fatalf("rematch left the phase at %s", state.Phase)
	}
}
