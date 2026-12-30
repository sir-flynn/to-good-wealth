package game

import "slices"

// met is what a table has come across in one game: problems, letters, big deals of both kinds and companies open to investors. It holds
// names from the content files and nothing else, so it can never outgrow them, however long a table plays on.
type met map[string]bool

// memory is what keeps a rematch from telling the same stories as the game before it. It is never sent to anybody.
type memory struct{ now, last met }

// turnOver begins a new game: what was met in the one just played is worth avoiding, and what was met before that is fresh again.
func (m *memory) turnOver() { m.last, m.now = m.now, met{} }

func (m *memory) note(name string) { m.now[name] = true }

// staleness is how lately a table has come across something: not in this game or the last, in the last one, or in this one.
func (m *memory) staleness(name string) int {
	switch {
	case m.now[name]:
		return 2
	case m.last[name]:
		return 1
	}
	return 0
}

// pickFresh draws one of the items that a table has gone longest without, and notes it.
func pickFresh[T any](g *Game, items []T, name func(T) string) T {
	least := slices.MinFunc(items, func(a, b T) int { return g.lately.staleness(name(a)) - g.lately.staleness(name(b)) })
	item := pick(g, slices.DeleteFunc(slices.Clone(items), func(x T) bool {
		return g.lately.staleness(name(x)) > g.lately.staleness(name(least))
	}))
	g.lately.note(name(item))
	return item
}

// freshDeck is a shuffled deck with whatever was met in the last game at the bottom.
func freshDeck[T any](g *Game, items []T, name func(T) string) *deck[T] {
	d := newDeck(items, g.rng)
	slices.SortStableFunc(d.items, func(a, b T) int { return g.lately.staleness(name(a)) - g.lately.staleness(name(b)) })
	return d
}
