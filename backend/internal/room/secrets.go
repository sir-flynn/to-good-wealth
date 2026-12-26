package room

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"math/big"
	mathrand "math/rand/v2"
)

const (
	codeLength   = 5
	codeAlphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789" // no I, L, O, 0 or 1
	tokenBytes   = 16
)

func newCode() string {
	size := big.NewInt(int64(len(codeAlphabet)))
	code := make([]byte, codeLength)
	for i := range code {
		n, err := rand.Int(rand.Reader, size)
		if err != nil {
			panic(err) // crypto/rand never fails on supported platforms
		}
		code[i] = codeAlphabet[n.Int64()]
	}
	return string(code)
}

func newToken() string {
	raw := make([]byte, tokenBytes)
	rand.Read(raw)
	return base64.RawURLEncoding.EncodeToString(raw)
}

func sameToken(a, b string) bool {
	return subtle.ConstantTimeCompare([]byte(a), []byte(b)) == 1
}

func newGameRand() *mathrand.Rand {
	var seed [32]byte
	rand.Read(seed[:])
	return mathrand.New(mathrand.NewChaCha8(seed))
}
