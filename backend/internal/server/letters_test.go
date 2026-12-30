package server

import (
	"testing"

	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

func TestAPlayerCanAskForTheirLetters(t *testing.T) {
	web := defaultServer(t)
	early := dial(t, web)
	early.send(map[string]any{"type": "letters"})
	early.refused("not_allowed") // nobody has letters without a seat
	client := dial(t, web)
	client.create("Ada")
	client.send(map[string]any{"type": "letters"})
	client.next("letters")
}

func TestAskingForLettersOverAndOverIsRefused(t *testing.T) {
	limits := DefaultLimits()
	limits.LettersBurst, limits.LettersPerS = 2, 0.001
	client := dial(t, startServer(t, Config{}, limits, room.DefaultTimings()))
	client.create("Ada")
	for range int(limits.LettersBurst) {
		client.send(map[string]any{"type": "letters"})
		client.next("letters")
	}
	client.send(map[string]any{"type": "letters"})
	client.refused("rate_limited")
}
