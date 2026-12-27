package server

import (
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/sir-flynn/to-good-wealth/backend/internal/originkey"
	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

const (
	oldKey = "old-key-old-key-old-key-old-key-"
	newKey = "new-key-new-key-new-key-new-key-"
)

func originKeys(t *testing.T, raw string) []originkey.Key {
	t.Helper()
	keys, err := originkey.Parse(raw)
	if err != nil {
		t.Fatal(err)
	}
	return keys
}

func TestOriginKeySetting(t *testing.T) {
	for raw, want := range map[string]int{"": 0, oldKey: 1, oldKey + "\n": 1, oldKey + ", " + newKey: 2} {
		if got, err := ConfigFromEnv(env(map[string]string{"ORIGIN_KEY": raw})); err != nil || len(got.OriginKeys) != want {
			t.Errorf("%q: %d keys, %v", raw, len(got.OriginKeys), err)
		}
	}
	short := oldKey[1:]
	for _, raw := range []string{short, " ", ",", oldKey + ",", oldKey + "," + short, oldKey + "," + newKey + "," + oldKey} {
		_, err := ConfigFromEnv(env(map[string]string{"ORIGIN_KEY": raw}))
		if err == nil {
			t.Errorf("%q was accepted", raw)
		} else if strings.Contains(err.Error(), short) {
			t.Errorf("the error gives the key away: %v", err)
		}
	}
	if config := (Config{OriginKeys: originKeys(t, oldKey)}); strings.Contains(fmt.Sprintf("%+v %s", config, config.OriginKeys), short) {
		t.Error("printing the settings gives the key away")
	}
}

func TestOriginKeyIsRequired(t *testing.T) {
	config := Config{TrustedProxies: 1, OriginKeys: originKeys(t, oldKey+","+newKey)}
	s, err := New(config, DefaultLimits(), room.NewManager(room.DefaultTimings(), 1))
	if err != nil {
		t.Fatal(err)
	}
	const outside = "192.0.2.1:99"
	for _, c := range []struct {
		method, path, peer, key, forwarded string
		status                             int
	}{
		{"GET", "/healthz", outside, oldKey, "", 200},
		{"GET", "/healthz", outside, newKey, "", 200},
		{"GET", "/healthz", outside, "", "", 403},
		{"GET", "/healthz", outside, oldKey[1:], "", 403},
		{"GET", "/healthz", outside, oldKey + "," + newKey, "", 403},
		{"GET", "/healthz", outside, "", "127.0.0.1", 403},
		{"GET", "/healthz", "127.0.0.1:99", "", "", 200},
		{"GET", "/healthz", "127.0.0.1:99", "", "203.0.113.9", 200},
		{"GET", "/healthz", "[::1]:99", "", "", 200},
		{"GET", "/healthz", "[::ffff:127.0.0.1]:99", "", "", 200},
		{"POST", "/healthz", "127.0.0.1:99", "", "", 403},
		{"GET", "/", "127.0.0.1:99", "", "", 403},
		{"GET", "/ws", "127.0.0.1:99", "", "", 403},
		{"GET", "//healthz", "127.0.0.1:99", "", "", 403},
	} {
		r := httptest.NewRequest(c.method, "http://game.example"+c.path, nil)
		r.RemoteAddr = c.peer
		for name, value := range map[string]string{originkey.Header: c.key, "X-Forwarded-For": c.forwarded} {
			if value != "" {
				r.Header.Set(name, value)
			}
		}
		w := httptest.NewRecorder()
		s.ServeHTTP(w, r)
		if w.Code != c.status {
			t.Errorf("%+v: got %d", c, w.Code)
		}
	}
}

func TestPlayersNeedTheOriginKeyToo(t *testing.T) {
	web := startServer(t, Config{OriginKeys: originKeys(t, oldKey)}, DefaultLimits(), room.DefaultTimings())
	if _, response, err := tryDial(web, nil); err == nil || response.StatusCode != http.StatusForbidden {
		t.Fatalf("without a key: %v", err)
	}
	ws, _, err := tryDial(web, http.Header{originkey.Header: {oldKey}})
	if err != nil {
		t.Fatal(err)
	}
	_ = ws.CloseNow()
}
