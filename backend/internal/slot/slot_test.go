package slot

import (
	"strings"
	"testing"
)

func TestEveryCodeBelongsToOneSlot(t *testing.T) {
	if got := A.Letters() + B.Letters(); got != Alphabet {
		t.Fatalf("the slots share out %q", got)
	}
	for _, place := range []Slot{A, B} {
		for _, letter := range place.Letters() {
			if got := Of(" " + strings.ToLower(string(letter)) + "2345 "); got != place {
				t.Errorf("%c went to %q, want %q", letter, got, place)
			}
		}
	}
	for _, code := range []string{"", "A", "ABCDEF", "0AAAA", "../ab", "?????"} {
		if got := Of(code); got != "" {
			t.Errorf("%q went to %q", code, got)
		}
	}
	if _, err := Parse("c"); err == nil {
		t.Error("a third slot was accepted")
	}
}
