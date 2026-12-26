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

func refuse(format string, args ...any) error {
	return fmt.Errorf("%w: %s", ErrNotAllowed, fmt.Sprintf(format, args...))
}
