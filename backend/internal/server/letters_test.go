package server

import (
	"testing"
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
