package server

import (
	"fmt"
	"net/netip"
	"net/url"
	"strconv"
	"strings"

	"github.com/sir-flynn/to-good-wealth/backend/internal/originkey"
	"github.com/sir-flynn/to-good-wealth/backend/internal/slot"
)

const devOrigin = "http://localhost:5173"

// Config is what an operator may set through the environment.
type Config struct {
	Host           string // the one address of this machine to listen on; empty for all of them
	Port           int
	StaticDir      string   // empty serves no frontend
	AllowedOrigins []string // besides the server's own origin
	TrustedProxies int      // proxies in front of us that append to X-Forwarded-For
	MaxRooms       int
	Slot           slot.Slot       // which of two servers running side by side this is, if there are two
	Control        string          // the address where the machine's own scripts and the other slot can reach us; empty for none
	OriginKeys     []originkey.Key // any one of them must come with every request; none turns the check off
}

func ConfigFromEnv(getenv func(string) string) (Config, error) {
	cfg := Config{Host: getenv("LISTEN_HOST"), StaticDir: getenv("STATIC_DIR"), Control: getenv("CONTROL")}
	if err := checkHost(cfg.Host); err != nil {
		return Config{}, err
	}
	numbers := []struct {
		name          string
		into          *int
		fallback, min int
		max           int
	}{
		{"PORT", &cfg.Port, 8080, 1, 65535},
		{"TRUST_PROXY", &cfg.TrustedProxies, 0, 0, 5},
		{"MAX_ROOMS", &cfg.MaxRooms, 500, 1, 100_000},
	}
	for _, n := range numbers {
		value, err := intOr(getenv(n.name), n.fallback)
		if err != nil || value < n.min || value > n.max {
			return Config{}, fmt.Errorf("%s must be a number from %d to %d", n.name, n.min, n.max)
		}
		*n.into = value
	}

	place, err := slot.Parse(getenv("SLOT"))
	if err != nil {
		return Config{}, err
	}
	cfg.Slot = place
	if err := checkControl(cfg.Control); err != nil {
		return Config{}, err
	}

	keys, err := originkey.Parse(getenv("ORIGIN_KEY"))
	if err != nil {
		return Config{}, err
	}
	cfg.OriginKeys = keys

	for _, raw := range strings.Split(getenv("ALLOWED_ORIGINS"), ",") {
		if raw = strings.TrimSpace(raw); raw == "" {
			continue
		}
		origin, err := parseOrigin(raw)
		if err != nil {
			return Config{}, err
		}
		cfg.AllowedOrigins = append(cfg.AllowedOrigins, origin)
	}
	if getenv("DEV") == "1" {
		cfg.AllowedOrigins = append(cfg.AllowedOrigins, devOrigin)
	}
	return cfg, nil
}

// checkHost wants a plain address, as a name could stand for several.
func checkHost(host string) error {
	if host == "" {
		return nil
	}
	if _, err := netip.ParseAddr(host); err != nil {
		return fmt.Errorf("LISTEN_HOST: %q is not an address such as 127.0.0.1", host)
	}
	return nil
}

// checkControl keeps the control address off the network, as whoever reaches it needs no key.
func checkControl(address string) error {
	if address == "" {
		return nil
	}
	at, err := netip.ParseAddrPort(address)
	if err != nil || !at.Addr().IsLoopback() {
		return fmt.Errorf("CONTROL: %q is not an address on this machine, such as 127.0.0.1:9081", address)
	}
	return nil
}

func intOr(raw string, fallback int) (int, error) {
	if raw == "" {
		return fallback, nil
	}
	return strconv.Atoi(raw)
}

// parseOrigin insists on exact origins, because the WebSocket library would treat wildcards as patterns.
func parseOrigin(raw string) (string, error) {
	u, err := url.Parse(strings.TrimSuffix(raw, "/"))
	if err != nil || (u.Scheme != "https" && u.Scheme != "http") || u.Host == "" ||
		u.Scheme+"://"+u.Host != strings.TrimSuffix(raw, "/") || strings.ContainsAny(raw, `*?[\`) {
		return "", fmt.Errorf("ALLOWED_ORIGINS: %q is not an exact origin such as https://example.com", raw)
	}
	return u.Scheme + "://" + u.Host, nil
}
