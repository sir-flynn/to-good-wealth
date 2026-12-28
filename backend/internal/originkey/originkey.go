// Package originkey turns away whatever did not come through our own proxy.
package originkey

import (
	"crypto/sha256"
	"crypto/subtle"
	"errors"
	"net/http"
	"net/netip"
	"strings"
)

const (
	Header     = "X-Origin-Key"
	healthPath = "/healthz"
	minLength  = 32
	maxKeys    = 2 // the old and the new one, while they are being changed over
)

var errKey = errors.New("ORIGIN_KEY must be one key of at least 32 characters, or two separated by a comma")

// Key is the hash of a key that our own proxy sends, so the key itself cannot end up in a log. Comparing hashes
// also hides how long the key is.
type Key [sha256.Size]byte

// Parse only turns the check off for an unset value: anything else malformed stops the server from starting.
func Parse(raw string) ([]Key, error) {
	if raw == "" {
		return nil, nil
	}
	parts := strings.Split(raw, ",")
	if len(parts) > maxKeys {
		return nil, errKey
	}
	var keys []Key
	for _, part := range parts {
		part = strings.TrimSpace(part)
		if len(part) < minLength {
			return nil, errKey
		}
		keys = append(keys, sha256.Sum256([]byte(part)))
	}
	return keys, nil
}

// Require turns away whatever did not come through our own proxy, because anyone else's could forge the
// addresses that the limits rely on. The machine's own health check is let in without a key.
func Require(keys []Key, next http.Handler) http.Handler {
	if len(keys) == 0 {
		return next
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !hasKey(r, keys) && !isLocalHealthCheck(r) {
			http.Error(w, "Forbidden", http.StatusForbidden)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func hasKey(r *http.Request, keys []Key) bool {
	given := sha256.Sum256([]byte(r.Header.Get(Header)))
	match := 0
	for _, key := range keys {
		match |= subtle.ConstantTimeCompare(given[:], key[:])
	}
	return match == 1
}

// isLocalHealthCheck goes by the TCP peer alone, since a forwarded address can be forged.
func isLocalHealthCheck(r *http.Request) bool {
	peer, err := netip.ParseAddrPort(r.RemoteAddr)
	return err == nil && peer.Addr().Unmap().IsLoopback() && r.Method == http.MethodGet && r.URL.Path == healthPath
}
