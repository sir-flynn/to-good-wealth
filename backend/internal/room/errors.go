package room

import (
	"errors"
	"strings"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// Error is a refusal that is safe to show to the player. Code is one of the error codes in protocol.ts.
type Error struct {
	Code    string
	Message string
}

func (e *Error) Error() string { return e.Code + ": " + e.Message }

var (
	errNoRoom      = &Error{"no_room", "We can't find that game. Check the code, or start a new one."}
	errServerFull  = &Error{"server_full", "Every table is taken right now. Please try again in a few minutes."}
	errRetired     = &Error{"not_allowed", "A newer version of the game is out. Please try once more to get it."}
	errBadToken    = &Error{"not_allowed", "We couldn't put you back in that game."}
	errReplaced    = &Error{"not_allowed", "You are playing this game somewhere else."}
	errHostOnly    = &Error{"not_allowed", "Only the host can do that."}
	errLobbyOnly   = &Error{"started", "The game has already started."}
	errSomebodyNew = &Error{"not_allowed", "Somebody else is still choosing. Look at the list again."}
	errTooFew      = &Error{"not_allowed", "That would leave you by yourself. Wait for them, or add a bot."}
	errNotHere     = &Error{"not_allowed", "That player has already gone."}
	errOwnSeat     = &Error{"not_allowed", "To give up your own seat, leave the game."}
	errPaused      = &Error{"not_allowed", "The game is paused. Resume it to carry on."}
	errNothingOn   = &Error{"not_allowed", "There is no game going on to play for you."}
	errNotAsked    = &Error{"not_allowed", "Nobody has asked that yet."}
	errNoGame      = &Error{"not_allowed", "There is no game going on to pause."}
	errAskedNow    = &Error{"not_allowed", "You asked for a pause a moment ago. Try again in a couple of minutes."}
	errBadName     = &Error{"bad_request", "Choose a name between 1 and 20 characters."}
)

var engineCodes = []struct {
	err  error
	code string
}{
	{game.ErrRoomFull, "room_full"},
	{game.ErrStarted, "started"},
	{game.ErrNotAllowed, "not_allowed"},
}

// fromEngine turns an engine error into one for the player, keeping only the friendly reason.
func fromEngine(err error) error {
	if err == nil {
		return nil
	}
	for _, known := range engineCodes {
		if errors.Is(err, known.err) {
			return &Error{known.code, strings.TrimPrefix(err.Error(), known.err.Error()+": ")}
		}
	}
	return &Error{"not_allowed", "That move isn't possible right now."}
}
