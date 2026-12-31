package game

import (
	"math"
	"slices"
	"strconv"
)

// A small deal is judged by one sum: what it brings in over the time, less what the borrowing costs, with what it would sell for at the end
// and less the cash put in. What is owed on it is the same at the end as at the start, since nobody pays a mortgage down in The Grind.

const (
	grindSoon, grindLate = 6, 24 // months that a deal may be kept
	meetsAt              = 0.6   // of what a seller could give, on average, from one who meets a buyer part of the way
	eventMonths          = 6     // that bad news about a business counts for, as luck
)

// cardLoan is what somebody borrowed with a card in front of them, and what that adds to every month.
type cardLoan struct {
	card               string
	cash, monthly, fee int
}

// thing is something bought in The Grind, followed until it goes or its owner leaves. Judged is the place of the choice that bought it.
type thing struct {
	holdingID     string
	judged        int
	paid, brought int
	payday        float64
	gone          bool
}

// owedInAll is every loan and mortgage of a player.
func (p *Player) owedInAll() int {
	owed := 0
	for _, l := range p.Loans {
		owed += l.Balance
	}
	for _, h := range p.Holdings {
		owed += h.Mortgage
	}
	return owed
}

// noteLoan adds a loan to what the card in front of the player has made them borrow.
func (p *Player) noteLoan(card *Card) func() {
	id, cash, left, owed := card.ID, p.Cash, p.Finances.Cashflow, p.owedInAll()
	return func() {
		l := &p.chose.loan
		if l.card != id {
			*l = cardLoan{card: id}
		}
		got := p.Cash - cash
		l.cash += got
		l.monthly += left - p.Finances.Cashflow
		l.fee += p.owedInAll() - owed - got
	}
}

// loanFor is the part of what was borrowed that a cost took.
func (p *Player) loanFor(card *Card) cardLoan {
	l := p.chose.loan
	if l.card != card.ID || l.cash <= 0 {
		return cardLoan{}
	}
	if used := card.Cost; used < l.cash {
		l.monthly, l.fee, l.cash = l.monthly*used/l.cash, l.fee*used/l.cash, used
	}
	return l
}

// smallDeal reports whether a card is one of the small deals, in whichever words it is told, or the same thing offered as a first business.
func smallDeal(card *Card) bool {
	return !card.Sayso && slices.ContainsFunc(content().small, func(d deal) bool { return d.Kind == card.Kind && d.isCalled(card.Title) })
}

// comesTo is the sum for buying a deal with cash and keeping it for so many paydays.
func (c *Card) comesTo(paydays int) float64 {
	return float64(c.Cashflow*paydays + c.Worth - c.Mortgage - c.Cost)
}

// sound reports whether a deal is worth its price however long it is kept.
func (c *Card) sound() bool { return c.comesTo(grindSoon) > 0 && c.comesTo(grindLate) > 0 }

// weighDeal judges taking or leaving a small deal at the price now on the card.
func (g *Game) weighDeal(p *Player, card *Card, yes bool) func() {
	const take, leave = 0, 1
	if p.Ring != ringInner || !smallDeal(card) {
		return nil
	}
	loan, chosen, words := cardLoan{}, leave, chose("left")
	if yes {
		if loan, chosen, words = p.loanFor(card), take, chose("bought"); loan.cash > 0 {
			words = chose("borrowed", "{money}", pounds(loan.cash))
		}
	}
	needs := card.Cost // to have had the choice at all
	if !yes && card.sound() {
		needs += p.Finances.Expenses
	}
	if !yes && p.Cash < needs {
		return nil
	}
	var ends [][]float64
	for _, months := range []int{grindSoon, grindLate} {
		with := card.comesTo(months)
		end := []float64{with - float64(loan.monthly*months+loan.fee), 0}
		if loan.cash > 0 && p.Cash-p.chose.loan.cash >= card.Cost+p.Finances.Expenses {
			end = append(end, with) // they had the money
		}
		ends = append(ends, end)
	}
	stake, lost, ok := measure(p.payday(), mostStake, chosen, ends...)
	if !ok {
		return nil
	}
	j := judged{kind: choiceDeal, title: card.Title, chose: words, stake: stake, lost: lost, paid: !yes && !card.sound()}
	if !yes {
		return func() { p.chose.add(g, j) }
	}
	paid, payday := card.Cost, p.payday()
	return func() {
		if p.isFree() {
			j.lost = 0 // it has them out on their next turn
		}
		p.chose.add(g, j)
		p.chose.things = append(p.chose.things, thing{holdingID: p.Holdings[len(p.Holdings)-1].ID, judged: len(p.chose.judged) - 1, paid: paid, payday: payday})
	}
}

// brought counts what something has made or, below zero, cost.
func (c *choices) brought(holdingID string, amount int) {
	for i := range c.things {
		if c.things[i].holdingID == holdingID {
			c.things[i].brought += amount
		}
	}
}

// befell counts as luck the news about a business that its owner could do nothing about.
func (c *choices) befell(was Holding, card *Card) {
	for _, t := range c.things {
		if t.holdingID != was.ID {
			continue
		}
		change := card.Gain + card.Covered - card.Cost + card.Cashflow*eventMonths
		if card.Effect == effectClose {
			change -= was.value() - was.Mortgage
		}
		c.judged[t.judged].luck += float64(change) / t.payday
	}
}

// settled says how something turned out in the end, with what it fetched or would have.
func (c *choices) settled(holdingID string, fetched int) {
	for i := range c.things {
		if t := &c.things[i]; t.holdingID == holdingID && !t.gone {
			t.gone, c.judged[t.judged].paid = true, t.brought+fetched >= t.paid
		}
	}
}

// settleAll does that for whatever a player still owns, as they leave The Grind or the game ends.
func (c *choices) settleAll(p *Player) {
	for i := range p.Holdings {
		c.settled(p.Holdings[i].ID, p.Holdings[i].value()-p.Holdings[i].Mortgage)
	}
}

// weighOffer judges the one offer that somebody makes a seller.
func (g *Game) weighOffer(p *Player, card *Card, amount int) func() {
	i := slices.Index(card.Offers, amount)
	if i < 0 || !card.sound() { // on a deal that is not worth its price, a low offer is a way of saying no
		return nil
	}
	return g.weighAsking(p, card, i, func() bool {
		return card.Haggle.Answer == answerYes || card.Haggle.Answer == answerMeet
	})
}

// weighPrice judges paying the asking price without having made an offer.
func (g *Game) weighPrice(p *Player, card *Card, yes bool) func() {
	if !yes || len(card.Offers) == 0 || !card.sound() {
		return nil
	}
	asked := card.Price
	return g.weighAsking(p, card, -1, func() bool { return card.Floor >= asked })
}

// weighAsking does both. Offer is the place of theirs among those on the card, or below zero for none. An offer may lose the deal, which
// costs nothing at one end, as there will be others, and everything the deal would have brought at the other.
func (g *Game) weighAsking(p *Player, card *Card, offer int, paid func() bool) func() {
	const free, dear = 0, 1
	late := grindLate
	if p.Ring == ringOuter {
		late = outerLate
	}
	ends := [][]float64{{}, {}}
	for _, o := range card.Offers {
		saves, loses := card.offerDoes(o)
		ends[free] = append(ends[free], saves)
		ends[dear] = append(ends[dear], saves-loses*card.comesTo(late))
	}
	ends[free], ends[dear] = append(ends[free], 0), append(ends[dear], 0)
	chosen, words := len(card.Offers), chose("asked")
	if offer >= 0 {
		less := float64(card.Price-card.Offers[offer]) * 100 / float64(card.Price)
		chosen, words = offer, chose("offered", "{percent}", strconv.Itoa(int(math.Round(less))))
	}
	stake, lost, ok := measure(p.payday(), mostHaggling, chosen, ends...)
	if !ok {
		return nil
	}
	j := judged{kind: choiceHaggle, title: card.Title, chose: words, stake: stake, lost: lost}
	asked, payday, expected := card.Price, p.payday(), ends[free][chosen]
	return func() {
		j.paid = paid()
		if offer >= 0 {
			j.luck = (float64(asked-card.Price) - expected) / payday
		}
		p.chose.add(g, j)
	}
}

// moodOf is what the words about a seller suggest.
func moodOf(words string) string {
	for _, c := range content().haggling.Clues {
		if c.Body == words {
			return c.Mood
		}
	}
	return moodOrdinary
}

// offerDoes is what an offer takes off the price on average, by the clue on the card and how often such clues are right, and how likely it is
// to lose the deal.
func (c *Card) offerDoes(offer int) (saves, loses float64) {
	clue := moodOf(c.Seller)
	for _, mood := range moods {
		odds := float64(100-clueHonest) / 100 / float64(len(moods)-1)
		if mood == clue {
			odds = clueHonest / 100.0
		}
		room := gives[mood]
		for percent := room.low; percent <= room.high; percent++ {
			each := odds / float64(room.high-room.low+1)
			floor := (c.Price - max(0, c.Price-c.Worth)*room.excess/100) * (100 - max(0, percent)) / 100
			if offer >= floor {
				saves += each * float64(c.Price-offer)
				continue
			}
			walks := float64(walkChance(c.Price, floor, offer)) / 100
			loses += each * walks
			saves += each * (1 - walks) * float64(c.Price-floor) * meetsAt
		}
	}
	return saves, loses
}
