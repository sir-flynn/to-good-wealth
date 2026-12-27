package room

import (
	"slices"
	"strings"
	"testing"

	"github.com/sir-flynn/to-good-wealth/backend/internal/slot"
)

func TestCleanName(t *testing.T) {
	good := map[string]string{
		"  Ada  ":               "Ada",
		"Ada\t\nLovelace":       "Ada Lovelace",
		"A\x00d\x1ba":           "Ada",
		"\u202eAda":             "Ada",
		"Zoë":                   "Zoë",
		"👩\u200d🚀":              "👩\u200d🚀",
		strings.Repeat("é", 20): strings.Repeat("é", 20),
		"Zoe\u0308":             "Zoë",
		"❤\ufe0f\u200d🔥":        "❤\ufe0f\u200d🔥",
		"👩🏽\u200d🚀\u200d":       "👩🏽\u200d🚀",
	}
	for _, name := range []string{
		"ප්\u200dරියා", "র\u200d্যাব", "علی\u200cرضا", "葛\U000E0100", "1\ufe0f\u20e3", "🙂\u200d↔\ufe0f", "❤\ufe0f\u200d🔥",
		"🏴\U000E0067\U000E0062\U000E0065\U000E006E\U000E0067\U000E007F",
	} {
		good[name] = name
	}
	for raw, want := range good {
		if got, err := cleanName(raw); err != nil || got != want {
			t.Errorf("cleanName(%q) = %q, %v; want %q", raw, got, err, want)
		}
	}
	for _, raw := range []string{"", "   ", "\x00\x01", "\u200d", "\u202e", "\u3164", "\u2800", "\U0001d159", "\ufffc", strings.Repeat("a", 21), "\xff"} {
		if got, err := cleanName(raw); err == nil {
			t.Errorf("cleanName(%q) = %q; want a refusal", raw, got)
		}
	}
}

func TestNamesThatLookAlike(t *testing.T) {
	for _, name := range []string{
		"anna", "An\u200dna", "An\u200cna", "Anna\ufe0f", "An\u034fna", "Аnna", "ANNА", "Ａnna", "Anna\U000E0100", "Anna\U0001d159", "Anna\u2800",
	} {
		if cleaned, err := cleanName(name); err != nil || !alike("Anna", cleaned) {
			t.Errorf("%q (%q, %v) passes for somebody other than Anna", name, cleaned, err)
		}
	}
	for a, b := range map[string]string{"Влад": "ВЛАД", "Ian": "lan", "Al": "A1", "Zoë": "Zoe\u0308", "Bob": "B0b"} {
		if !alike(a, b) {
			t.Errorf("%q and %q are told apart", a, b)
		}
	}
	for a, b := range map[string]string{"Anna": "Hanna", "Zoë": "Zoe", "Влад": "Bnad", "👩\u200d🚀": "👩"} {
		if alike(a, b) {
			t.Errorf("%q is taken for %q", a, b)
		}
	}
}

func TestCodesAndTokens(t *testing.T) {
	for range 200 {
		code := newCode("")
		if len(code) != slot.CodeLength || strings.Trim(code, slot.Alphabet) != "" {
			t.Fatalf("bad code %q", code)
		}
	}
	if token := newToken(); len(token) != 22 || token == newToken() {
		t.Fatalf("bad token %q", token)
	}
}

func TestNamesAtOneTableAreTold(t *testing.T) {
	m := NewManager(DefaultTimings(), 5)
	host, _, view, _ := table(t, m)
	for _, name := range []string{"ada", "ＡＤＡ", strings.Repeat("b", 20), strings.Repeat("B", 20)} {
		_, err := m.Join(view.state().Code, name, &fakeClient{})
		must(t, err)
	}
	got := []string{}
	for _, p := range view.state().Players {
		got = append(got, p.Name)
	}
	want := []string{"Ada", "Ben", "ada 2", "ＡＤＡ 3", strings.Repeat("b", 20), strings.Repeat("B", 18) + " 2"}
	if !slices.Equal(got, want) {
		t.Fatalf("got %q, want %q", got, want)
	}
	must(t, host.RemovePlayer("p6"))
	_, err := m.Join(view.state().Code, "Marlowe", &fakeClient{})
	must(t, err)
	must(t, host.RemovePlayer("p5"))
	must(t, host.AddBot())
	if bot := view.state().Players[5]; bot.Name != "Ottilie" {
		t.Fatalf("the bot is called %q", bot.Name)
	}
}
