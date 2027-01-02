package room

import (
	"encoding/json"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

type joinedMessage struct {
	Type     string `json:"type"`
	Code     string `json:"code"`
	PlayerID string `json:"playerId"`
	Token    string `json:"token"`
}

// stateMessage carries what the whole table may see, and then what only the player at this seat may.
type stateMessage struct {
	Type  string        `json:"type"`
	State game.Public   `json:"state"`
	Mine  *game.Private `json:"mine,omitempty"` // added by WithMine
}

// lettersMessage answers "letters", which a player sends to read theirs again. It goes to nobody else.
type lettersMessage struct {
	Type string `json:"type"`
	game.Letters
}

const mineKey = `,"mine":`

// WithMine adds one seat's own part, if it has any, to a state encoded once for everybody. The shared bytes are left as they were.
func WithMine(shared, mine []byte) []byte {
	if mine == nil {
		return shared
	}
	message := make([]byte, 0, len(shared)+len(mineKey)+len(mine))
	message = append(message, shared[:len(shared)-1]...) // all but the closing brace
	message = append(append(message, mineKey...), mine...)
	return append(message, '}')
}

// encodeMine is one seat's own part, or nil if there is nothing in it.
func encodeMine(mine *game.Private) []byte {
	if mine == nil {
		return nil
	}
	return encode(mine)
}

func encode(message any) []byte {
	data, err := json.Marshal(message)
	if err != nil {
		panic(err) // the wire types hold only plain values
	}
	return data
}
