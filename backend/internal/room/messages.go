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
	Type  string      `json:"type"`
	State *game.State `json:"state"`
	Mine  *game.Mine  `json:"mine,omitempty"` // added by withMine
}

// lettersMessage answers "letters", which a player sends to read theirs again. It goes to nobody else.
type lettersMessage struct {
	Type string `json:"type"`
	game.Letters
}

// withMine adds one seat's own part to a state encoded once for everybody. The shared bytes are left as they were.
func withMine(shared []byte, mine *game.Mine) []byte {
	if mine == nil {
		return shared
	}
	message := append([]byte{}, shared[:len(shared)-1]...) // all but the closing brace
	message = append(message, `,"mine":`...)
	return append(append(message, encode(mine)...), '}')
}

func encode(message any) []byte {
	data, err := json.Marshal(message)
	if err != nil {
		panic(err) // the wire types hold only plain values
	}
	return data
}
