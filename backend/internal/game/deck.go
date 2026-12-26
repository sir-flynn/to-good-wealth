package game

import "math/rand/v2"

// deck deals items in random order and reshuffles when it runs out.
type deck[T any] struct {
	items []T
	next  int
	rng   *rand.Rand
}

func newDeck[T any](items []T, rng *rand.Rand) *deck[T] {
	d := &deck[T]{items: append([]T(nil), items...), rng: rng}
	d.shuffle()
	return d
}

func (d *deck[T]) shuffle() {
	d.rng.Shuffle(len(d.items), func(i, j int) { d.items[i], d.items[j] = d.items[j], d.items[i] })
	d.next = 0
}

func (d *deck[T]) draw() T {
	if d.next == len(d.items) {
		d.shuffle()
	}
	item := d.items[d.next]
	d.next++
	return item
}
