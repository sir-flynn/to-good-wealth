package server

import (
	"os"
	"regexp"
	"strings"
	"testing"

	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

// Every move the page can send must reach the rules. In the lobby they refuse it, but the server must know what it is.
func TestServerKnowsEveryMoveThePageCanSend(t *testing.T) {
	raw, err := os.ReadFile("../../../frontend/src/net/protocol.ts")
	if err != nil {
		t.Fatal(err)
	}
	_, rest, _ := strings.Cut(string(raw), "export type GameAction =")
	actions, _, _ := strings.Cut(rest, "export type ClientMessage")
	var moves []string
	for _, line := range regexp.MustCompile(`type: ('[a-zA-Z]+'(?: \| '[a-zA-Z]+')*)`).FindAllStringSubmatch(actions, -1) {
		for _, move := range strings.Split(line[1], " | ") {
			moves = append(moves, strings.Trim(move, "'"))
		}
	}
	if len(moves) < 35 {
		t.Fatalf("only found %v", moves)
	}
	limits := DefaultLimits()
	limits.MessageBurst = 100
	client := dial(t, startServer(t, Config{}, limits, room.DefaultTimings()))
	client.create("Ada")
	for _, move := range moves {
		client.send(map[string]any{"type": move})
		if r := client.next("error"); r.Code != "not_allowed" {
			t.Errorf("%s: got %s, want the rules to refuse it", move, r.Code)
		}
	}
}
