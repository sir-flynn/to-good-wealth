package game

import (
	"errors"
	"fmt"
	"math/rand/v2"
	"slices"
	"testing"
)

func must(t *testing.T, err error) {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
}

func refused(t *testing.T, err error) {
	t.Helper()
	if !errors.Is(err, ErrNotAllowed) {
		t.Fatalf("got %v, want a refusal", err)
	}
}

func equal[T comparable](t *testing.T, what string, got, want T) {
	t.Helper()
	if got != want {
		t.Fatalf("%s: got %v, want %v", what, got, want)
	}
}

// lobby seats p0 (the host) and others, all human and ready to start.
func lobby(t *testing.T, players int) *Game {
	t.Helper()
	g := New("TEST", rand.New(rand.NewPCG(1, 2)))
	g.state.Race.HeadStart = false // most tests want to know exactly what somebody owns
	for i := range players {
		must(t, g.AddPlayer(fmt.Sprintf("p%d", i), fmt.Sprintf("Player %d", i), false))
	}
	everybodyReady(t, g)
	return g
}

func everybodyReady(t *testing.T, g *Game) {
	t.Helper()
	for _, p := range g.state.Players {
		must(t, g.SetReady(p.ID, true))
	}
}

// table starts a game and gives everyone the same plain finances: 3,000 in, 2,000 out, 5,000 in the bank.
func table(t *testing.T, players int) *Game {
	t.Helper()
	return started(t, lobby(t, players))
}

// dreamTable is a table where everyone is saving for the same dream.
func dreamTable(t *testing.T, players int, dreamID string) *Game {
	t.Helper()
	g := lobby(t, players)
	for _, p := range g.state.Players {
		must(t, g.SetDream(p.ID, dreamID))
	}
	return started(t, g)
}

func started(t *testing.T, g *Game) *Game {
	t.Helper()
	must(t, g.Start("p0"))
	for _, p := range g.state.Players {
		p.Profession, p.Cash = "Florist", 5_000
		p.Salary, p.Tax, p.Living, p.PerChild, p.Loans = 3_000, 500, 1_500, 100, []Loan{}
		p.refresh()
	}
	return g
}

func current(g *Game) *Player { return g.player(g.state.TurnID) }

func after(g *Game, p *Player) *Player {
	i := g.indexOf(p.ID)
	return g.state.Players[(i+1)%len(g.state.Players)]
}

func do(t *testing.T, g *Game, p *Player, a Action) {
	t.Helper()
	must(t, g.Apply(p.ID, a))
}

// sendOut moves a player to The Good Life with the given cash and nothing but a pension, which pays 100,000 every payday.
func sendOut(p *Player, cash int) {
	p.Ring, p.Pos, p.Cash = ringOuter, 0, cash
	p.Pension = Pension{Pot: 100_000 / pensionScale}
	p.Holdings, p.Loans = []Holding{}, []Loan{}
	p.refresh()
}

// ownHotels gives a player this many hotels, and no others. They bring in nothing, so that the sums stay easy.
func ownHotels(p *Player, n int) {
	p.Holdings = slices.DeleteFunc(p.Holdings, func(h Holding) bool { return h.Kind == kindHotel })
	for i := range n {
		p.Holdings = append(p.Holdings, Holding{ID: fmt.Sprintf("hotel-test-%d", i), Kind: kindHotel, Name: "A hotel", Qty: 1})
	}
	p.refresh()
}

func fillPassport(p *Player, n int) {
	for i := range n {
		p.stamp(Stamp{Name: fmt.Sprintf("Somewhere %d", i)})
	}
}

func spaceOf(spaces []Space, kind string) int {
	return slices.IndexFunc(spaces, func(s Space) bool { return s.Kind == kind })
}

// honourDice are those that only honours are decided by.
func honourDice(seed uint64) *rand.Rand { return rand.New(rand.NewPCG(seed, 13)) }

// dinnerDice are those that only a table in the sky is decided by.
func dinnerDice(seed uint64) *rand.Rand { return rand.New(rand.NewPCG(seed, 17)) }

func freshDice(seed uint64) *rand.Rand { return rand.New(rand.NewPCG(seed, 3)) }

// winDream gives a player their dream without a card, and so a reputation.
func winDream(g *Game, p *Player) {
	p.DreamTurn, g.dreamt = g.state.TurnNo, true
	g.becomeKnown(p)
}

// better is how much better people think of a player than on the day they arrived in The Good Life.
func better(p *Player) int { return p.Fame.Reputation - startReputation }
