package game

import (
	"fmt"
	"slices"
	"strings"
	"testing"
)

func carLines() []string {
	c := content().car
	var lines []string
	for _, t := range []carTrouble{c.Service, c.Ticking, c.Died} {
		lines = append(append(append(lines, t.Title, t.Body), t.Answers...), t.Results...)
	}
	for _, how := range []string{"died", "mended", "survived", "left"} {
		lines = append(lines, c.Lessons[how])
	}
	return lines
}

// driver is a player with a car and this much cash, whose turn it is, late enough for a garage to ask.
func driver(t *testing.T, g *Game, cash int) *Player {
	t.Helper()
	p := current(g)
	p.Profession, p.Cash = "Postie", cash
	g.state.TurnNo = 40
	return p
}

// hear asks again and again until the card comes, because only some bills are replaced.
func hear(t *testing.T, ask func() bool) {
	t.Helper()
	for range 200 {
		if ask() {
			return
		}
	}
	t.Fatal("it never came")
}

// ticking puts a player in a car with an engine that they have left to tick.
func ticking(t *testing.T, g *Game, p *Player) {
	t.Helper()
	g.carAsks(t, p)
	do(t, g, p, Action{Type: "answer", Option: carPutOff})
	p.wheels.putOff = g.state.TurnNo - 20
	g.carAsks(t, p)
	do(t, g, p, Action{Type: "answer", Option: carPutOff})
}

func (g *Game) carAsks(t *testing.T, p *Player) {
	t.Helper()
	hear(t, func() bool { return g.carTrouble(p) })
}

func TestAServicePaidForIsTheEndOfIt(t *testing.T) {
	g := table(t, 2)
	p := driver(t, g, 5_000)
	g.carAsks(t, p)
	do(t, g, p, Action{Type: "answer", Option: carService})
	equal(t, "cash", p.Cash, 5_000-180)
	equal(t, "result", g.state.Card.Car.Outcome.Result, mendingMended)
	g.state.TurnNo += 100
	for range 200 {
		if g.carTrouble(p) {
			t.Fatal("the garage asked again")
		}
	}
}

func TestPuttingAServiceOffCostsNothingAndSaysNothing(t *testing.T) {
	g := table(t, 2)
	p := driver(t, g, 100)
	g.carAsks(t, p)
	if err := g.Apply(p.ID, Action{Type: "answer", Option: carService}); err == nil {
		t.Fatal("paid with money they did not have")
	}
	do(t, g, p, Action{Type: "done"}) // which leaves the card up, to read
	equal(t, "cash", p.Cash, 100)
	equal(t, "chosen", g.state.Card.Car.Outcome.Chosen, -1)
	if p.Car != nil || strings.Contains(snapshot(t, g), "ticking") {
		t.Fatal("the state gives away that it matters")
	}
	if p.wheels.putOff == 0 {
		t.Fatal("nobody noted that it was put off")
	}
}

func TestATickingEngineKeepsItsSecret(t *testing.T) {
	g := table(t, 2)
	p := driver(t, g, 5_000)
	ticking(t, g, p)
	if !p.Car.Ticking || p.wheels.left < carDiesFrom || p.wheels.left > carDiesBy {
		t.Fatalf("car %+v, %+v", p.Car, p.wheels)
	}
	seen := func(dies bool, left int) string {
		p.wheels.dies, p.wheels.left = dies, left
		return snapshot(t, g)
	}
	equal(t, "what the table is sent", seen(true, 3), seen(false, 6))
}

func TestACarDiesAndIsReplaced(t *testing.T) {
	g := table(t, 2)
	p := driver(t, g, 5_000)
	ticking(t, g, p)
	p.wheels.dies, p.wheels.left = true, 2
	if g.driveOn(p) {
		t.Fatal("it died a turn early")
	}
	if !g.driveOn(p) {
		t.Fatal("it did not die")
	}
	equal(t, "cash", p.Cash, 5_000-3_600)
	equal(t, "price", g.state.Card.Cost, 3_600)
	equal(t, "lesson", p.Car.Lesson, "The oil change would have cost £180.")
	kinds := []string{}
	for _, h := range g.state.Happenings {
		kinds = append(kinds, h.Kind)
	}
	if !slices.Contains(kinds, saysCarTicking) || !slices.Contains(kinds, saysCarDied) || kinds[len(kinds)-1] != saysCarReplaced {
		t.Fatalf("told %v", kinds)
	}
}

func TestACarThatDiesIsBorrowedFor(t *testing.T) {
	g := table(t, 2)
	p := driver(t, g, 5_000)
	ticking(t, g, p)
	p.wheels.dies, p.wheels.left, p.Cash = true, 1, 1_000
	g.driveOn(p)
	equal(t, "loan", p.loan(bankLoanID).Balance, 3_000)
	equal(t, "cash", p.Cash, 400)
}

func TestSomebodyGetsAwayWithIt(t *testing.T) {
	g := table(t, 2)
	p := driver(t, g, 5_000)
	ticking(t, g, p)
	p.wheels.dies, p.wheels.left = false, 1
	if g.driveOn(p) {
		t.Fatal("it took a turn")
	}
	if p.Car.Ticking || !strings.Contains(p.Car.Lesson, "got away with it") {
		t.Fatalf("car: %+v", p.Car)
	}
	p.readPost()
	if p.Car != nil {
		t.Fatal("it is still news after the next roll")
	}
	equal(t, "cash", p.Cash, 5_000)
}

func TestLeavingWithATickingEngineCostsNothing(t *testing.T) {
	g := table(t, 2)
	p := driver(t, g, 5_000)
	ticking(t, g, p)
	wellOff(p)
	cash := p.Cash
	g.crossOver(p, 0)
	if p.Car != nil || !strings.Contains(p.Carried.Car, "£180") {
		t.Fatalf("car %+v, carried %+v", p.Car, p.Carried)
	}
	equal(t, "cash", p.Cash, cash+p.Carried.Paid-p.Carried.Cleared)
}

func TestSomebodyWhoGotAwayWithItIsToldOnTheWayOut(t *testing.T) {
	g := table(t, 2)
	p := driver(t, g, 5_000)
	ticking(t, g, p)
	p.wheels.dies, p.wheels.left = false, 1
	g.driveOn(p)
	wellOff(p)
	g.escapeIfFree(p) // at the start of their next turn, before they could read it
	if p.Car != nil || !strings.Contains(p.Carried.Car, "got away with it") || !strings.Contains(p.Carried.Car, "£180") {
		t.Fatalf("car %+v, carried %+v", p.Car, p.Carried)
	}
}

// The turn number tells the seats apart, so nothing a bot decides may be counted off by it.
func TestBotsInEverySeatSometimesPutAServiceOff(t *testing.T) {
	g := table(t, 3)
	for seat, p := range g.state.Players {
		off := 0
		for round := range 300 {
			g.state.TurnID, g.state.TurnNo = p.ID, 40*3+3*round+seat
			p.Profession, p.Cash = "Postie", 50_000
			g.askAboutCar(p, content().car.Service)
			if a, _ := g.botAsked(p, g.state.Card); a.Option == carPutOff {
				off++
			}
		}
		if off < 60 || off > 140 {
			t.Errorf("seat %d put it off %d times in 300", seat, off)
		}
	}
}

func TestNobodyWhoWalksHearsFromAGarage(t *testing.T) {
	g := table(t, 2)
	p := driver(t, g, 5_000)
	p.Profession = "Barista"
	for range 200 {
		if g.carTrouble(p) {
			t.Fatal("a garage asked somebody without a car")
		}
		if b := g.drawBill(p); b.Car {
			t.Fatalf("they were sent %q", b.Title)
		}
	}
}

func TestTheWiperIsASmallBill(t *testing.T) {
	found := 0
	for _, b := range content().bills {
		if strings.Contains(strings.ToLower(b.Title), "wiper") {
			found++
			if !b.Car || b.Cost < 60 || b.Cost > 140 {
				t.Errorf("%s: %+v", b.Title, b)
			}
		}
	}
	equal(t, "wipers", found, 2)
	for _, b := range content().bills {
		if b.Cost >= content().car.Died.Cost {
			t.Errorf("%s costs more than another car", b.Title)
		}
	}
	if c := content().car; c.Died.Cost != 3*c.Ticking.Cost {
		t.Error(fmt.Sprintf("another car costs %d, which is not three times the repair", c.Died.Cost))
	}
}
