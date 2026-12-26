package server

import (
	"fmt"
	"net/url"
	"strconv"
	"strings"
)

const devOrigin = "http://localhost:5173"

// Config is what an operator may set through the environment.
type Config struct {
	Port           int
	StaticDir      string   // empty serves no frontend
	AllowedOrigins []string // besides the server's own origin
	TrustedProxies int      // proxies in front of us that append to X-Forwarded-For
	MaxRooms       int
	OriginKeys     []originKey // any one of them must come with every request; none turns the check off
}

func ConfigFromEnv(getenv func(string) string) (Config, error) {
	cfg := Config{StaticDir: getenv("STATIC_DIR")}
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

	keys, err := parseOriginKeys(getenv("ORIGIN_KEY"))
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
