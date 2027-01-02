package game

import (
	"fmt"
	"slices"
	"strings"
)

const (
	hobbyPercent = 40 // of splurges that are no offer to stay in a hotel, for somebody without one
	mostHobbies  = 2  // offers in a game, to each player
	hobbyPaydays = 5  // until it brings what it has to give
	kitBack      = 3  // selling the kit brings in one part in this many

	hobbyJoin = 0 // and borrow the kit
	hobbyKit  = 1 // buy it all now
	hobbyNo   = 2

	// What a hobby leaves somebody with. Each is used once, whether or not they still go.
	hobbyJoined = "joined"
	hobbyLeft   = "left"

	learntFriends = "friends" // miss one turn after a redundancy, and not two
	learntEye     = "eye"     // a survey for nothing
	learntMeeting = "meeting" // somebody at their next landing on a payday
	learntPot     = "pot"     // a present for a garden for nothing
	learntWings   = "wings"   // a visit without a roll
)

var hobbyAnswers = []string{"Join, and borrow the kit", "Join, and buy it all now", "Not for me"}

type hobby struct {
	ID       string   `json:"id"`
	Name     string   `json:"name"`
	Called   string   `json:"called"` // as it starts a sentence
	At       string   `json:"at"`     // where they are when something happens
	Join     int      `json:"join"`
	Monthly  int      `json:"monthly"`
	Kit      int      `json:"kit"`
	Never    string   `json:"never"`   // the job that is offered it at work
	Drivers  bool     `json:"drivers"` // only for somebody with a car
	Body     string   `json:"body"`
	Gives    string   `json:"gives"`
	Stamp    string   `json:"stamp"`
	Goodwill int      `json:"goodwill"`
	Boost    int      `json:"boost"`
	Cash     int      `json:"cash"`
	Saves    int      `json:"saves"`  // off living costs each payday
	Brings   int      `json:"brings"` // each payday
	Sells    int      `json:"sells"`  // for this much, once it is finished
	Mends    bool     `json:"mends"`  // half of what a garage charges
	Gain     *Learnt  `json:"gain"`
	Story    []string `json:"story"`   // at the first, third and fifth paydays
	KitLine  string   `json:"kitLine"` // at the third, for somebody who bought it all
	Later    string   `json:"later"`   // ten years on
}

func (l *library) hobby(id string) hobby {
	i := slices.IndexFunc(l.hobbies, func(h hobby) bool { return h.ID == id })
	return l.hobbies[i]
}

func (h hobby) suits(p *Player) bool {
	return h.Join <= p.Cash && h.Never != p.Profession && (!h.Drivers || p.drives()) && !slices.Contains(p.hobbiesMet, h.ID)
}

// offerHobby sometimes has somebody asked along to something, in place of a place to go.
func (g *Game) offerHobby(p *Player) bool {
	if p.Ring != ringInner || p.Hobby != nil || p.tight.inCar || len(p.hobbiesMet) == mostHobbies || !g.chance(hobbyPercent) {
		return false
	}
	h := g.decks.hobbies.draw()
	for range g.decks.hobbies.items {
		if h.suits(p) {
			break
		}
		h = g.decks.hobbies.draw()
	}
	if !h.suits(p) {
		return false
	}
	p.hobbiesMet = append(p.hobbiesMet, h.ID)
	g.show(p, h.card())
	return true
}

func (h hobby) card() Card {
	return Card{Kind: kindHobby, Title: h.Name, Body: h.Body, Hobby: &HobbyCard{
		Mending: Mending{Answers: hobbyAnswers, Costs: []int{h.Join, h.Join + h.Kit, 0}},
		ID:      h.ID, Join: h.Join, Monthly: h.Monthly, All: h.Join + hobbyPaydays*h.Monthly, Kit: h.Kit, Gives: h.Gives,
	}}
}

// settleHobby carries out an answer about joining. Chosen is what the player pressed, or -1.
func (g *Game) settleHobby(p *Player, chosen, does int) {
	card := g.state.Card
	h, paid := content().hobby(card.Hobby.ID), card.Hobby.Costs[does]
	card.Taken = true
	card.Hobby.Outcome = &MendingOutcome{Chosen: chosen, Result: hobbyLeft, Text: "They will ask somebody else.", Paid: paid}
	if does == hobbyNo {
		return
	}
	card.Hobby.Outcome.Result, card.Hobby.Outcome.Text = hobbyJoined, "You start before the next payday. They are glad to have you."
	p.Hobby = &Hobby{ID: h.ID, Name: h.Name, Monthly: h.Monthly, Spent: paid, Gives: h.Gives}
	if does == hobbyKit {
		p.Hobby.Kit = h.Kit
	}
	p.pay(-paid, h.Name)
	p.refresh()
	g.log(p.ID, fmt.Sprintf("%s has taken up a hobby: %s.", p.Name, lowerFirst(h.Name)))
}

// hobbyBill is what a hobby adds to a player's expenses, after any food it grows.
func (p *Player) hobbyBill() int {
	if p.Hobby == nil || p.Hobby.waits {
		return 0
	}
	return p.Hobby.Monthly - p.Hobby.Saves
}

// hobbyIncome comes in each payday, but it is pocket money. It gets nobody out of The Grind.
func (p *Player) hobbyIncome() int {
	if p.Hobby == nil || p.Hobby.waits {
		return 0
	}
	return p.Hobby.Brings
}

// hobbyDrain is what missing a month of it would save.
func (p *Player) hobbyDrain() int { return max(0, p.hobbyBill()-p.hobbyIncome()) }

// monthOfHobby decides whether there is the money for it this payday. A month is missed sooner than anything is borrowed for it.
func (g *Game) monthOfHobby(p *Player) {
	h := p.Hobby
	if h == nil {
		return
	}
	short := p.hobbyDrain() > 0 && p.Cash+p.Finances.Cashflow+p.vatInTill() < 0
	if !short && !p.tight.inCar {
		return
	}
	h.waits = true
	p.refresh()
}

// afterHobby tells the next of its story, once the payday has been settled.
func (g *Game) afterHobby(p *Player) {
	h := p.Hobby
	if h == nil {
		return
	}
	if h.waits {
		h.waits = false
		if p.tight.inCar { // which is nobody else's business
			if p.tight.paydays == 1 {
				p.tight.news = andThen(p.tight.news, content().hobby(h.ID).Called+" will keep until you are indoors again.")
			}
			p.refresh()
			return
		}
		h.Missed++
		p.HobbyNews = fmt.Sprintf("%s has to wait a month. There is not the money for it.", content().hobby(h.ID).Called)
		p.refresh()
		return
	}
	h.Paydays++
	h.Spent += h.Monthly
	c := content().hobby(h.ID)
	if h.Paydays > hobbyPaydays || h.Paydays%2 == 0 {
		return
	}
	line := c.Story[h.Paydays/2]
	if h.Paydays == 3 && h.Kit > 0 {
		line += " " + c.KitLine
	}
	p.HobbyNews = line
	g.log(p.ID, fmt.Sprintf("%s, %s: “%s”", p.Name, c.At, line))
	if h.Paydays == hobbyPaydays {
		g.finishHobby(p, c)
	}
}

// finishHobby is the fifth payday. What it gives is theirs from here on, and it goes on costing until they give it up.
func (g *Game) finishHobby(p *Player, c hobby) {
	h := p.Hobby
	h.Done, h.Saves, h.Brings, h.Sells = true, c.Saves, c.Brings, c.Sells
	p.stamp(Stamp{Name: c.Stamp})
	p.Goodwill += c.Goodwill
	p.BoostTurns += c.Boost
	if c.Cash > 0 {
		p.pay(c.Cash, c.Name)
	}
	switch {
	case c.Gain == nil:
	case c.Gain.Kind == learntMeeting && p.Partner != nil:
		p.BoostTurns++
	default:
		p.Learnt = append(p.Learnt, *c.Gain)
	}
	p.refresh()
}

// use takes something a player has learnt, if they have it. It is there once.
func (p *Player) use(kind string) bool {
	i := slices.IndexFunc(p.Learnt, func(l Learnt) bool { return l.Kind == kind })
	if i < 0 {
		return false
	}
	p.Learnt = slices.Delete(p.Learnt, i, i+1)
	return true
}

func (p *Player) knows(kind string) bool {
	return slices.ContainsFunc(p.Learnt, func(l Learnt) bool { return l.Kind == kind })
}

// giveUp ends a hobby before a roll. The kit sells for a third, and a motorbike that goes sells for more than that.
func (g *Game) giveUp(p *Player) error {
	switch {
	case p.ID != g.state.TurnID || g.state.Phase != phaseRoll:
		return refuse("give it up on your own turn, before rolling")
	case p.Hobby == nil:
		return refuse("you have no hobby to give up")
	case p.Ring != ringInner:
		return refuse("it costs you nothing out here, so you may as well keep it")
	}
	sold := p.Hobby.Sells
	g.log(p.ID, fmt.Sprintf("%s has given up a hobby: %s.", p.Name, lowerFirst(p.Hobby.Name)))
	p.HobbyNews = p.endHobby(true)
	if sold > 0 {
		p.pay(sold, "Sold the motorbike")
		p.HobbyNews += fmt.Sprintf(" It sold for %s.", pounds(sold))
	}
	return nil
}

// endHobby closes the account, and says what it all came to. Sells is whether there is anybody to buy the kit.
func (p *Player) endHobby(sells bool) string {
	h := p.Hobby
	p.Hobby = nil
	if back := h.Kit / kitBack; sells && back > 0 {
		p.pay(back, "Sold the kit")
	}
	p.refresh()
	return h.inAll(sells)
}

func (h *Hobby) inAll(sells bool) string {
	line := content().hobby(h.ID).Called + ": " + pounds(h.Spent) + overPaydays(h.Paydays)
	if h.Kit > 0 {
		line += fmt.Sprintf(" %s of that was kit you could have borrowed until you knew.", pounds(h.Kit))
		if sells {
			line += fmt.Sprintf(" It sold for %s.", pounds(h.Kit/kitBack))
		}
	}
	return line
}

func overPaydays(n int) string {
	switch n {
	case 0:
		return ", and not one payday of it."
	case 1:
		return " over one payday."
	}
	return fmt.Sprintf(" over %d paydays.", n)
}

// leaveHobby is what becomes of one on the way into The Good Life. A finished one comes too, and costs nothing out here.
func (p *Player) leaveHobby() {
	p.use(learntFriends) // which only a job could need
	h := p.Hobby
	if h == nil {
		return
	}
	if !h.Done {
		p.HobbyNews = strings.TrimSpace(p.HobbyNews + " " + p.endHobby(true))
		return
	}
	p.HobbyNews = strings.TrimSpace(p.HobbyNews + " " + h.inAll(false) + " It costs you nothing out here.")
	h.Monthly, h.Saves, h.Brings, h.Sells = 0, 0, 0, 0
}

// garageBill is what a garage charges somebody who may have done half of it already.
func (g *Game) garageBill(p *Player, printed int) (due, saved int, body string) {
	due, saved = g.billCost(printed)
	if p.Hobby != nil && p.Hobby.Done && content().hobby(p.Hobby.ID).Mends {
		return due - due/2, saved, " You had done half of it yourself."
	}
	return due, saved, ""
}

// fly takes somebody with wings straight to a visit, once, in place of a roll. Paydays on the way are not paid. It
// is a landing like any other, so nobody can fly past a problem, the press or a turn of fame.
func (g *Game) fly(p *Player, pos int) error {
	switch {
	case p.ID != g.state.TurnID || g.state.Phase != phaseRoll:
		return refuse("you can only fly on your own turn, in place of a roll")
	case p.Ring != ringOuter || !p.knows(learntWings):
		return refuse("you cannot fly yourself anywhere")
	case pos < 0 || pos >= outerSize || g.state.Outer[pos].Kind != kindVisit:
		return refuse("choose somewhere to visit")
	case g.caseToAnswer(p) != nil:
		return refuse("answer the case first, and then you can go")
	}
	p.use(learntWings)
	g.setOff(p)
	p.casinoWait, p.taxWait = max(0, p.casinoWait-1), max(0, p.taxWait-1)
	p.Pos, p.Rolled = pos, g.state.TurnNo
	g.log(p.ID, fmt.Sprintf("%s flew to %s.", p.Name, g.state.Outer[pos].Label))
	if !g.crazeTurn(p) && !g.rowTurn(p, 0) {
		g.landOuter(p, 0)
	}
	return nil
}
