package server

import (
	"net/http"
	"slices"
	"testing"

	"github.com/sir-flynn/to-good-wealth/backend/internal/address"
)

func env(values map[string]string) func(string) string {
	return func(name string) string { return values[name] }
}

func TestConfigFromEnv(t *testing.T) {
	got, err := ConfigFromEnv(env(nil))
	if err != nil || got.Port != 8080 || got.TrustedProxies != 0 || len(got.AllowedOrigins) != 0 || len(got.OriginKeys) != 0 {
		t.Fatalf("defaults: %+v, %v", got, err)
	}
	got, err = ConfigFromEnv(env(map[string]string{"DEV": "1", "ALLOWED_ORIGINS": "https://a.example/, https://b.example"}))
	if err != nil || !slices.Equal(got.AllowedOrigins, []string{"https://a.example", "https://b.example", devOrigin}) {
		t.Fatalf("origins: %+v, %v", got, err)
	}
	for name, value := range map[string]string{"PORT": "x", "MAX_ROOMS": "0", "TRUST_PROXY": "yes", "ALLOWED_ORIGINS": "https://*"} {
		if _, err := ConfigFromEnv(env(map[string]string{name: value})); err == nil {
			t.Errorf("%s=%s was accepted", name, value)
		}
	}
}

func TestClientOrigin(t *testing.T) {
	for _, c := range []struct {
		remote, forwarded string
		proxies           int
		want              string
	}{
		{"192.0.2.1:99", "203.0.113.9", 0, "192.0.2.1"},
		{"192.0.2.1:99", "6.6.6.6, 203.0.113.9", 1, "203.0.113.9"},
		{"192.0.2.1:99", "6.6.6.6, 203.0.113.9, 198.51.100.1", 2, "203.0.113.9"},
		{"192.0.2.1:99", "", 1, "192.0.2.1"},
		{"192.0.2.1:99", "nonsense", 1, "192.0.2.1"},
		{"[2001:db8:1:2:3::4]:99", "", 0, "2001:db8:1:2::/64"},
		{"[::ffff:192.0.2.1]:99", "", 0, "192.0.2.1"},
	} {
		r := &http.Request{RemoteAddr: c.remote, Header: http.Header{}}
		if c.forwarded != "" {
			r.Header.Set("X-Forwarded-For", c.forwarded)
		}
		if got := address.Of(r, c.proxies); got.Address != c.want {
			t.Errorf("%+v: got %s", c, got)
		}
	}
}
