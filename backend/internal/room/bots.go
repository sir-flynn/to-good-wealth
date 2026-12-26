package room

import (
	"strconv"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

var botNames = []string{"Marlowe", "Ottilie", "Rafe", "Clementine", "Juno", "Barnaby", "Saskia", "Hugo"}

func freeBotName(state *game.State) string {
	for _, name := range botNames {
		if !nameTaken(state, name) {
			return name
		}
	}
	return uniqueName(state, "Bot")
}

func (r *Room) addBot() error {
	r.lastID++
	id := "b" + strconv.Itoa(r.lastID)
	return fromEngine(r.game.AddPlayer(id, freeBotName(r.game.State()), true))
}
