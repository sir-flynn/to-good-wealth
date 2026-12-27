// Package slot tells the two places on the machine where a release can run apart. It knows nothing of the game, so that the
// front desk stays the same program from one release to the next.
package slot

import (
	"fmt"
	"strings"
)

const (
	CodeLength = 5
	Alphabet   = "ABCDEFGHJKMNPQRSTUVWXYZ23456789" // no I, L, O, 0 or 1
)

// Slot is one of the two places on the machine where a release can run. The first letter of a room's code says which slot
// the room is in, so whoever holds the code can be sent there without anybody keeping a list.
type Slot string

const (
	A Slot = "a"
	B Slot = "b"
)

// Parse allows no slot at all, for a server on its own.
func Parse(raw string) (Slot, error) {
	switch slot := Slot(raw); slot {
	case "", A, B:
		return slot, nil
	}
	return "", fmt.Errorf("SLOT must be %s or %s", A, B)
}

// Letters are those a code in this slot may start with.
func (s Slot) Letters() string {
	half := len(Alphabet) / 2
	switch s {
	case A:
		return Alphabet[:half]
	case B:
		return Alphabet[half:]
	}
	return Alphabet
}

// Of says where a room with this code would be, or nothing if no code looks like that.
func Of(code string) Slot {
	code = strings.ToUpper(strings.TrimSpace(code))
	if len(code) != CodeLength {
		return ""
	}
	for _, slot := range []Slot{A, B} {
		if strings.IndexByte(slot.Letters(), code[0]) >= 0 {
			return slot
		}
	}
	return ""
}
