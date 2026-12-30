package game

import (
	"math/rand/v2"
	"slices"
	"testing"
)

const reelRestaurant = "Eleven Madison Park"

// The dreams stand where the welcome screen shows them, so that nothing moves as the reel begins. See scene/seats.ts.
var reelDreams = map[int]string{4: "vegas-modest", 9: "lake-cabin", 12: "starbonne", 20: "invisible-house", 25: "finca-cortesin", 28: "alpine-winter"}

// reel is a real game in which the dice and the decks are arranged beforehand, so that it tells the story of the reel.
type reel struct {
	*Game
	you, rival *Player
}

// reelAtTimeshare plays the first few turns, as far as a deal that is quietly a bad one.
func reelAtTimeshare(t *testing.T, m *moments) *reel {
	t.Helper()
	g := New("reel", rand.New(rand.NewPCG(27, 12)))
	must(t, g.AddPlayer("you", "You", false))
	must(t, g.AddPlayer("rival", "Marlowe", true))
	must(t, g.SetHeadStart("you", false)) // it tells how somebody with nothing gets out
	must(t, g.SetPiece("you", "suitcase", "#E58E9A"))
	must(t, g.SetPiece("rival", "vintage-racer", "#9DB8AE"))
	for pos := range g.state.Outer {
		if id := reelDreams[pos]; id != "" {
			g.state.Outer[pos].seat(g.dream(id))
			g.replaceVenue(id)
		}
	}
	r := &reel{Game: g, you: g.player("you"), rival: g.player("rival")}
	r.you.DreamID, r.rival.DreamID = "alpine-winter", "lake-cabin"
	r.bookRestaurant(t)
	must(t, g.Start("you"))
	r.you, r.rival = g.player("you"), g.player("rival")
	r.you.Home = 0 // a barista rents
	r.you.takeJob(jobCalled(t, "Barista"))
	r.rival.takeJob(jobCalled(t, "Vet"))
	r.rival.Pos = 20
	r.beginTurn(g.indexOf("you"))
	r.state.TurnNo = 1

	r.throw(t, 5)
	r.endTurn(t)
	r.throw(t, 6)
	r.deal(t, sizeSmall, r.decks.small, "Studio flat")
	r.endTurn(t)
	r.throw(t, 2)
	r.endTurn(t)
	if m != nil {
		m.note(t, "start", g)
	}
	r.throw(t, 4)
	if m != nil {
		m.note(t, "landed", g)
	}
	r.deal(t, sizeSmall, r.decks.small, "Timeshare fortnight")
	if m != nil {
		m.note(t, "timeshare", g)
	}
	return r
}

func jobCalled(t *testing.T, name string) profession {
	t.Helper()
	jobs := content().professions
	i := slices.IndexFunc(jobs, func(p profession) bool { return p.Name == name })
	if i < 0 {
		t.Fatalf("nobody works as %q", name)
	}
	return jobs[i]
}

// bookRestaurant puts one restaurant on the second space of The Good Life, as the draw might have.
func (r *reel) bookRestaurant(t *testing.T) {
	t.Helper()
	places := content().places
	i := slices.IndexFunc(places, func(p Place) bool { return p.Name == reelRestaurant })
	if i < 0 {
		t.Fatalf("%s is not among the places", reelRestaurant)
	}
	place := places[i]
	r.replaceVenue(place.ID)
	space := &r.state.Outer[2]
	space.Label, space.Place, space.Price = place.Name, &place, visitCost(place)
}

// throw rolls these dice, by finding a generator that is about to.
func (r *reel) throw(t *testing.T, dice ...int) {
	t.Helper()
	for seed := uint64(0); ; seed++ {
		next := rand.New(rand.NewPCG(seed, 1))
		if slices.ContainsFunc(dice, func(want int) bool { return next.IntN(6)+1 != want }) {
			continue
		}
		r.rng = rand.New(rand.NewPCG(seed, 1))
		do(t, r.Game, r.you, Action{Type: "roll", Dice: len(dice)})
		return
	}
}

func (r *reel) deal(t *testing.T, size string, from *deck[deal], title string) {
	t.Helper()
	stack(t, from, func(d deal) bool { return d.Title == title })
	do(t, r.Game, r.you, Action{Type: "choose", Size: size})
}

// endTurn ends your turn. The other player misses theirs, as after losing a job, so that one story is told at a time.
func (r *reel) endTurn(t *testing.T) {
	t.Helper()
	r.rival.SkipTurns = 1
	if r.you.Ring == ringOuter {
		r.rival.SkipTurns = 2 // whoever is last in The Grind has two turns a round
	}
	do(t, r.Game, r.you, Action{Type: "done"})
	equal(t, "turn", r.state.TurnID, r.you.ID)
}

// later puts you on another space some laps on, with what you might have by then.
func (r *reel) later(pos, cash int) {
	r.you.Pos, r.you.Cash = pos, cash
	r.state.TurnNo += 12
}

// stack puts a card on top of its deck.
func stack[T any](t *testing.T, d *deck[T], is func(T) bool) {
	t.Helper()
	i := slices.IndexFunc(d.items, is)
	if i < 0 {
		t.Fatal("that card is not in the deck")
	}
	if d.next == len(d.items) {
		d.next = 0
	}
	d.items[i], d.items[d.next] = d.items[d.next], d.items[i]
}
