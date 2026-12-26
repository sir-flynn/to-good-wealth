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

type stateMessage struct {
	Type  string      `json:"type"`
	State *game.State `json:"state"`
}

func encode(message any) []byte {
	data, err := json.Marshal(message)
	if err != nil {
		panic(err) // the wire types hold only plain values
	}
	return data
}
