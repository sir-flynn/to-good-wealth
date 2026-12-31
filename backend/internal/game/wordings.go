package game

import (
	"math/rand/v2"
	"slices"
)

// wordings says which of its titles and stories each deal in The Grind has in this game. Only the words differ: the figures, and whatever
// should make a careful reader stop, are the same in all of them. A deal is always known to the rules by its first title.
type wordings struct {
	rng *rand.Rand     // never the game's own dice, or the words would change what happens
	now map[string]int // by first title. Without a generator it stays empty, and every deal keeps its first words
}

// VaryWords has the deals told in other words from one game to the next. The generator must not be the one the game was made with.
func (g *Game) VaryWords(rng *rand.Rand) { g.words.rng = rng }

// turnOver chooses the words for a new game. The first time they are drawn, and after that each deal moves on to its next ones, so that a
// table hears all of them before any comes back.
func (w *wordings) turnOver() {
	if w.rng == nil {
		return
	}
	last := w.now
	w.now = map[string]int{}
	for _, d := range slices.Concat(content().small, content().big) {
		ways := len(d.Others) + 1
		if ways == 1 {
			continue
		}
		if was, told := last[d.Title]; told {
			w.now[d.Title] = (was + 1) % ways
		} else {
			w.now[d.Title] = w.rng.IntN(ways)
		}
	}
}

// cardFor puts a deal on a card, in the words it has in this game.
func (g *Game) cardFor(d deal) Card {
	card := d.card()
	if way := g.words.now[d.Title]; way > 0 {
		card.Title, card.Body = d.Others[way-1].Title, d.Others[way-1].Body
	}
	return card
}

// isCalled reports whether a title is one of the deal's.
func (d deal) isCalled(title string) bool {
	return d.Title == title || slices.ContainsFunc(d.Others, func(o moment) bool { return o.Title == title })
}
