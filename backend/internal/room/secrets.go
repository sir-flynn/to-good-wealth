package room

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"math"
	"math/big"
	mathrand "math/rand/v2"

	"github.com/sir-flynn/to-good-wealth/backend/internal/slot"
)

const tokenBytes = 16

func newCode(in slot.Slot) string {
	code := []byte{pick(in.Letters())}
	for len(code) < slot.CodeLength {
		code = append(code, pick(slot.Alphabet))
	}
	return string(code)
}

func pick(letters string) byte {
	n, err := rand.Int(rand.Reader, big.NewInt(int64(len(letters))))
	if err != nil {
		panic(err) // crypto/rand never fails on supported platforms
	}
	return letters[n.Int64()]
}

func newToken() string {
	raw := make([]byte, tokenBytes)
	rand.Read(raw)
	return base64.RawURLEncoding.EncodeToString(raw)
}

func sameToken(a, b string) bool {
	return subtle.ConstantTimeCompare([]byte(a), []byte(b)) == 1
}

// newTownSeed is never 0, which would mean that there is none. A page counts in numbers that hold 32 bits exactly.
func newTownSeed() uint32 {
	n, err := rand.Int(rand.Reader, big.NewInt(math.MaxUint32))
	if err != nil {
		panic(err) // crypto/rand never fails on supported platforms
	}
	return uint32(n.Uint64()) + 1
}

func newGameRand() *mathrand.Rand {
	var seed [32]byte
	rand.Read(seed[:])
	return mathrand.New(mathrand.NewChaCha8(seed))
}
