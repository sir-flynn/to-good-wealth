package game

import (
	"fmt"
	"slices"
)

const (
	servicePercent = 60 // of the bills where the garage could ask, until it has asked once
	tickingPercent = 45 // of the later ones, for somebody who put it off
	carRests       = 3  // turns before the first question about a car, and between that and the engine
	carDiesPercent = 70
	carDiesFrom    = 3 // turns of its owner's after the radio is turned up
	carDiesBy      = 6

	carService = 0 // the answer that pays, to either question
	carPutOff  = 1
)

type carTrouble struct {
	Title   string   `json:"title"`
	Body    string   `json:"body"`
	Cost    int      `json:"cost"`
	Answers []string `json:"answers"`
	Results []string `json:"results"`
}

type carContent struct {
	Service carTrouble        `json:"service"`
	Ticking carTrouble        `json:"ticking"`
	Died    carTrouble        `json:"died"`
	Lessons map[string]string `json:"lessons"`
}

// wheels is what the engine keeps back about a car. Nothing the player can see says that putting a service off matters, or when a
// ticking engine will stop.
type wheels struct {
	asked  bool // about a service
	putOff int  // the turn they put it off, or 0
	price  int  // what it would have cost them
	ticked bool // it has happened once, and never does again
	left   int  // turns of theirs until it is settled
	dies   bool // or else it stops ticking by itself
}

// drives is whether a player has a car. Somebody who walks to work never hears from a garage.
func (p *Player) drives() bool { return !content().profession(p.Profession).Walks }

// billsFor is every bill that could come to this player.
func billsFor(p *Player) []bill {
	if p.drives() {
		return content().bills
	}
	return slices.DeleteFunc(slices.Clone(content().bills), func(b bill) bool { return b.Car })
}

func (g *Game) drawBill(p *Player) bill {
	b := g.decks.bills.draw()
	for b.Car && !p.drives() {
		b = g.decks.bills.draw()
	}
	return b
}

// insurable is whether any cover pays for a bill. The odds behind a quote count on those coming as often as the deck deals them.
func insurable(b bill) bool {
	return slices.ContainsFunc(content().insurance, func(pl plan) bool { return slices.Contains(pl.Covers, b.Title) })
}

// turnsSince is about how many turns of their own everybody has had since one of them.
func (g *Game) turnsSince(turn int) int { return (g.turnsTaken() - turn) / len(g.state.Players) }

// carTrouble puts one of the two questions about a car on the table, in place of a bill.
func (g *Game) carTrouble(p *Player) bool {
	w, c := &p.wheels, content().car
	switch {
	case !p.drives():
	case !w.asked && g.turnsSince(0) >= carRests && g.chance(servicePercent):
		w.asked = true
		w.price = g.askAboutCar(p, c.Service)
		return true
	case w.putOff > 0 && !w.ticked && g.turnsSince(w.putOff) >= carRests && g.chance(tickingPercent):
		w.ticked = true
		p.Car = &Car{Ticking: true}
		g.askAboutCar(p, c.Ticking)
		g.tell(Happening{Kind: saysCarTicking, PlayerID: p.ID})
		return true
	}
	return false
}

func (g *Game) askAboutCar(p *Player, t carTrouble) (due int) {
	due, _, mended := g.garageBill(p, t.Cost)
	g.show(p, Card{Kind: kindCar, Title: t.Title, Body: t.Body + mended, Car: &Mending{Answers: t.Answers, Costs: []int{due, 0}}})
	return due
}

// settleCar carries out an answer about a car. Chosen is what the player pressed, or -1.
func (g *Game) settleCar(p *Player, chosen, does int) {
	card, w := g.state.Card, &p.wheels
	t, engine := content().car.Service, p.Car != nil
	if engine {
		t = content().car.Ticking
	}
	paid := card.Car.Costs[does]
	card.Taken = true
	card.Car.Outcome = &MendingOutcome{Chosen: chosen, Result: mendingMended, Text: t.Results[does], Paid: paid}
	if does == carPutOff {
		card.Car.Outcome.Result = mendingWorse
		if engine {
			w.dies, w.left = g.chance(carDiesPercent), g.between(carDiesFrom, carDiesBy)
		} else {
			w.putOff = g.turnsTaken()
		}
		return
	}
	p.pay(-paid, card.Title)
	_, saved, _ := g.garageBill(p, t.Cost)
	g.noteSaving(p, saved, "garage bill")
	g.log(p.ID, fmt.Sprintf("%s paid the garage %s.", p.Name, pounds(paid)))
	if engine {
		p.Car = &Car{Lesson: p.carLesson("mended")}
	}
}

func (p *Player) carLesson(how string) string {
	return filled(content().car.Lessons[how], p.wheels.price)
}

// driveOn wears a ticking engine on by a turn. When it dies it takes the place of whatever they landed on. Fame keeps a car at home.
func (g *Game) driveOn(p *Player) bool {
	w := &p.wheels
	if p.Car == nil || !p.Car.Ticking {
		return false
	}
	if w.left--; w.left > 0 {
		return false
	}
	if !w.dies {
		p.Car = &Car{Lesson: p.carLesson("survived")}
		return false
	}
	p.Car = &Car{Lesson: p.carLesson("died")}
	p.leaveSleeping(content().sleeping.Died, 0)
	died := content().car.Died
	due, saved := g.billCost(died.Cost)
	g.tell(Happening{Kind: saysCarDied, PlayerID: p.ID})
	g.log(p.ID, fmt.Sprintf("%s's car has died. Another one cost %s.", p.Name, pounds(due)))
	g.noteSaving(p, saved, "car")
	g.charge(p, due, "Another car")
	g.tell(Happening{Kind: saysCarReplaced, PlayerID: p.ID, Amount: due})
	g.show(p, Card{Kind: kindCar, Title: died.Title, Body: died.Body, Cost: due, Saved: saved, Taken: true})
	return true
}

// leaveCar ends the story of a car on the way into The Good Life. The years at the gate have paid for an engine that was still ticking.
// How any other ended is told on arrival, since this is the turn on which its owner would have read it.
func (p *Player) leaveCar() {
	switch {
	case p.Car == nil:
		return
	case p.Car.Ticking:
		p.Carried.Car = p.carLesson("left")
	default:
		p.Carried.Car = p.Car.Lesson
	}
	p.Car = nil
}
