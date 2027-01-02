package room

import (
	"encoding/json"
	"os"
	"testing"
)

// Everybody begins with two things from the packs. In a real room some of them have to have other words than their first.
func TestARoomTellsItsDealsInOtherWords(t *testing.T) {
	first := map[string]bool{}
	for _, file := range []string{"small_deals", "big_deals"} {
		raw, err := os.ReadFile("../game/content/" + file + ".json")
		must(t, err)
		var deals []struct{ Title string }
		must(t, json.Unmarshal(raw, &deals))
		for _, d := range deals {
			first[d.Title] = true
		}
	}
	usual, others := 0, 0
	for range 30 {
		host, _, view, _ := table(t, NewManager(DefaultTimings(), 5))
		must(t, host.Start())
		for _, p := range view.state().Players {
			for _, h := range p.Holdings {
				if first[h.Name] {
					usual++
				} else {
					others++
				}
			}
		}
	}
	if usual == 0 || others <= usual/2 { // about one in three keeps its first words
		t.Errorf("%d things have their first words, and %d have others", usual, others)
	}
}
