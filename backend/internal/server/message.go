package server

import (
	"encoding/json"
	"errors"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

// maxNumber keeps every client-supplied number far from overflow once the engine multiplies it.
const maxNumber = 1_000_000_000

// inbound holds the fields of every ClientMessage in protocol.ts.
type inbound struct {
	Type     string   `json:"type"`
	Name     string   `json:"name"`
	Code     string   `json:"code"`
	Token    string   `json:"token"`
	DreamID  string   `json:"dreamId"`
	Piece    string   `json:"piece"`
	Colour   string   `json:"colour"`
	PlayerID string   `json:"playerId"`
	Ready    bool     `json:"ready"`
	Length   string   `json:"length"`
	On       bool     `json:"on"`
	Without  []string `json:"without"`
	Question string   `json:"question"`
	game.Action
}

type outboundError struct {
	Type    string `json:"type"`
	Code    string `json:"code"`
	Message string `json:"message"`
}

var (
	errBadRequest  = &room.Error{Code: "bad_request", Message: "We didn't understand that. Try refreshing the page."}
	errRateLimited = &room.Error{Code: "rate_limited", Message: "That's a little fast. Give it a moment and try again."}
	errManyRooms   = &room.Error{Code: "rate_limited", Message: "Your internet connection already has several games open. Finish one, or try again in a few minutes."}
	errNotSeated   = &room.Error{Code: "not_allowed", Message: "Join a game first."}
	errSeated      = &room.Error{Code: "not_allowed", Message: "Leave your current game first."}
)

func parse(data []byte) (inbound, error) {
	var m inbound
	if err := json.Unmarshal(data, &m); err != nil {
		return m, errBadRequest
	}
	for _, n := range []int{m.Dice, m.Qty, m.Amount, m.Option, m.Owed, m.Price, m.Held} {
		if n < 0 || n > maxNumber {
			return m, errBadRequest
		}
	}
	m.Action.Type = m.Type
	return m, nil
}

func asRefusal(err error) *room.Error {
	refusal := errBadRequest
	errors.As(err, &refusal)
	return refusal
}

func encodeError(refusal *room.Error) []byte {
	data, _ := json.Marshal(outboundError{"error", refusal.Code, refusal.Message}) // three strings always encode
	return data
}
