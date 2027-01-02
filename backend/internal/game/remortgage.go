package game

import (
	"fmt"
	"slices"
	"strconv"
)

const (
	// A property's extra payment is set on the day at this much over the player's rate, and stays there, like the rest of its mortgage.
	propertyMargin = 40

	remortgageFeePercent = 4 // of the whole new mortgage, so a little at a time costs more, and at 2 a good score made it free money
	leastRelease         = 1_000
)

func propertyPayment(amount, rate int) int { return amount * (propertyMargin + rate) / 12_000 }

// remortgages is what the bank would lend against the player's home and each of their properties today. It values a property at what
// a buyer in front of the player is offering for it. Selling to that buyer always brings in more than borrowing against them does, so
// nobody gains by taking the money and then losing the property, however that comes about.
func (p *Player) remortgages() []Remortgage {
	var all []Remortgage
	limit := bandOf(p.Credit.Score).lends
	if home := p.loan(homeLoanID); home != nil && p.Home > 0 {
		all = append(all, p.remortgageOf(Remortgage{ID: homeLoanID, Name: "Your home", Worth: p.Home, Owed: home.Balance, Limit: limit}))
	}
	for _, h := range p.Holdings {
		if h.Kind != kindProperty || h.Mortgage == 0 {
			continue
		}
		r := Remortgage{ID: h.ID, Name: h.Name, Worth: h.value(), Owed: h.Mortgage, Limit: limit, Quotes: []RemortgageQuote{}}
		if p.buyer == nil || !p.buyer.wants(h) {
			r.Why = "The bank goes by what buyers are offering. It will look at this when your own turn brings one for a place like it."
		} else {
			r.Worth = p.buyer.offer(h)
			r = p.remortgageOf(r)
		}
		all = append(all, r)
	}
	return all
}

// remortgageOf adds the amounts on offer, or the reason there are none: the most the bank would lend, and half of it.
func (p *Player) remortgageOf(r Remortgage) Remortgage {
	r.Quotes = []RemortgageQuote{}
	room := r.room(r.Limit)
	if p.quoteFor(r, room).Cash < leastRelease {
		r.Why = p.whyNoRoom(r)
		return r
	}
	most, spare := room, p.worstCashflow()
	for most > 0 && p.dearestExtra(r, most) > spare {
		most -= loanStep
	}
	for _, amount := range []int{most / 2 / loanStep * loanStep, most} {
		if q := p.quoteFor(r, amount); q.Cash >= leastRelease {
			r.Quotes = append(r.Quotes, q)
		}
	}
	if len(r.Quotes) == 0 {
		r.Why = "Your monthly cashflow could not carry a bigger mortgage if rates went up."
	}
	return r
}

// room is how much more the bank would lend at a limit, in whole steps.
func (r Remortgage) room(limit int) int { return (r.Worth*limit/100 - r.Owed) / loanStep * loanStep }

func (p *Player) quoteFor(r Remortgage, amount int) RemortgageQuote {
	owed := r.Owed + amount
	fee := owed * remortgageFeePercent / 100
	return RemortgageQuote{Amount: amount, Fee: fee, Cash: amount - fee, Monthly: p.extraPayment(r, amount, p.Rate), Owed: owed}
}

// extraPayment is what a bigger mortgage adds each month. On the home it follows the player's rate, as the rest of that loan does.
func (p *Player) extraPayment(r Remortgage, amount, rate int) int {
	if r.ID == homeLoanID {
		return homePayment(r.Owed+amount, rate) - homePayment(r.Owed, rate)
	}
	return propertyPayment(amount, p.Rate)
}

func (p *Player) dearestExtra(r Remortgage, amount int) int {
	return p.extraPayment(r, amount, max(p.Rate, topRate))
}

// whyNoRoom is worked out after every move of every player, so it is put together without fmt, which took a fifth of the time of a simulated game.
func (p *Player) whyNoRoom(r Remortgage) string {
	why := "The bank lends you up to " + strconv.Itoa(r.Limit) + "% of what it is worth, and what you owe already leaves too little room once its " + strconv.Itoa(remortgageFeePercent) + "% fee is taken."
	for _, band := range creditBands {
		if band.lends <= r.Limit || p.quoteFor(r, r.room(band.lends)).Cash < leastRelease {
			continue
		}
		why += " With a credit score of " + strconv.Itoa(band.from) + " it would lend up to " + strconv.Itoa(band.lends) + "%."
		if band.from > thinScore && !p.Credit.Proven {
			why += " Yours cannot pass " + strconv.Itoa(thinScore) + " until you meet a payday while owing the bank a loan."
		}
		break
	}
	return why
}

// remortgage takes one of the quotes, which has been checked already. It is named by the mortgage it leaves, which only ever grows, so
// the same move sent twice cannot take a second one.
func (g *Game) remortgage(p *Player, id string, owed int) error {
	switch {
	case p.ID != g.state.TurnID || g.state.Phase == phaseChoose:
		return refuse("you can only remortgage on your own turn, before rolling or with a card in front of you")
	case p.Ring != ringInner:
		return refuse("there are no loans in The Good Life")
	case !g.lending():
		return refuse("nobody lends anything once the last lap has been called")
	}
	at := slices.IndexFunc(p.Remortgages, func(r Remortgage) bool { return r.ID == id })
	if at < 0 {
		return refuse("you have no mortgage on that")
	}
	r := p.Remortgages[at]
	chosen := slices.IndexFunc(r.Quotes, func(q RemortgageQuote) bool { return q.Owed == owed })
	switch {
	case len(r.Quotes) == 0:
		return refuse("the bank will not lend more against that at the moment")
	case chosen < 0:
		return refuse("choose one of the amounts on offer")
	}
	q, name, theirs := r.Quotes[chosen], r.Name, r.Name // as the player is told of it, and as everybody else is
	if id == homeLoanID {
		p.loan(homeLoanID).Balance = q.Owed
		name, theirs = "your home", "their home"
	} else {
		h := p.holding(id)
		h.Mortgage = q.Owed
		p.tookOut(h, q.Cash)
		h.Cashflow -= q.Monthly
	}
	p.pay(q.Cash, "Remortgaged "+name)
	p.habits.asked = true
	p.deeds.risks++
	p.refresh()
	g.logPrivately(p, fmt.Sprintf("%s remortgaged %s and took out %s, after a fee of %s.", p.Name, theirs, pounds(q.Cash), pounds(q.Fee)), "")
	return nil
}

// seeBuyer tells the bank which buyer, if any, is in front of a player.
func (p *Player) seeBuyer(card *Card) {
	p.buyer = nil
	if card != nil && card.Kind == kindMarket {
		p.buyer = card
	}
	p.refresh()
}
