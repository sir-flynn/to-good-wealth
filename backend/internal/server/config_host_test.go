package server

import "testing"

func TestTheServerCanKeepToThisMachine(t *testing.T) {
	for _, host := range []string{"", "127.0.0.1", "::1"} {
		config, err := ConfigFromEnv(func(name string) string {
			if name == "LISTEN_HOST" {
				return host
			}
			return ""
		})
		if err != nil || config.Host != host {
			t.Errorf("LISTEN_HOST=%q gave %q, %v", host, config.Host, err)
		}
	}
}

func TestAnAddressToListenOnMustBeAnAddress(t *testing.T) {
	for _, host := range []string{"localhost", "127.0.0.1:8080", "nonsense"} {
		_, err := ConfigFromEnv(func(name string) string {
			if name == "LISTEN_HOST" {
				return host
			}
			return ""
		})
		if err == nil {
			t.Errorf("LISTEN_HOST=%q was accepted", host)
		}
	}
}
