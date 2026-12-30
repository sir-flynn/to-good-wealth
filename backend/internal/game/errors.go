package game

import (
	"errors"
	"fmt"
)

// Every error the engine returns wraps one of these; the text after the colon is fit to show a player.
var (
	ErrNotAllowed = errors.New("not allowed")
	ErrRoomFull   = errors.New("room full")
	ErrStarted    = errors.New("already started")
)

// notYet turns down a move whose rules have still to be written.
func notYet() error { return refuse("that is not part of the game yet") }

func refuse(format string, args ...any) error {
	return fmt.Errorf("%w: %s", ErrNotAllowed, fmt.Sprintf(format, args...))
}
