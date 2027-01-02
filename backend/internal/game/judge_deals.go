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

// cardLoan is what somebody raised with a card in front of them, and what that adds to every month. A loan can be paid back out of what they
// have left each month, and a bigger mortgage stays.
type cardLoan struct {
	card                 string
	cash, fee, mortgaged int // the last is each month, for the mortgage
	lent, monthly        int // of the cash, and each month for that
}

// costs is what borrowing comes to over so many months, for somebody who pays this much of it back in each.
func (l cardLoan) costs(months, back int) float64 {
	total, owed := l.fee+l.mortgaged*months, l.lent
	for range months {
		if owed > 0 {
			total += l.monthly * owed / l.lent
			owed -= max(0, back)
		}
	}
	return float64(total)
}

// thing is something bought in The Grind, followed until it goes or its owner leaves. Judged is the place of the choice that bought it.
type thing struct {
	holdingID     string
	judged        int
	paid, brought int
	loan          cardLoan // for it
	lending       int      // what that has cost so far
	payday        float64
	frees         bool // it was to have them out of The Grind on their next turn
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

// noteLoan adds a loan, or a bigger mortgage, to what the card in front of the player has made them borrow.
func (p *Player) noteLoan(card *Card, mortgage bool) func() {
	id, cash, left, owed := card.ID, p.Cash, p.Finances.Cashflow, p.owedInAll()
	return func() {
		l := &p.chose.loan
		if l.card != id {
			*l = cardLoan{card: id}
		}
		got := p.Cash - cash
		l.cash += got
		if more := left - p.Finances.Cashflow; mortgage {
			l.mortgaged += more
		} else {
			l.lent, l.monthly = l.lent+got, l.monthly+more
		}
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
		for _, part := range []*int{&l.fee, &l.mortgaged, &l.lent, &l.monthly} {
			*part = *part * used / l.cash
		}
		l.cash = used
	}
	return l
}

// smallDeal reports whether a card is one of the small deals, in whichever words it is told, or the same thing offered as a first business.
func smallDeal(card *Card) bool {
	return !card.Sayso && slices.ContainsFunc(content().small, func(d deal) bool { return d.Kind == card.Kind && d.isCalled(card.Title) })
}

// worrying reports whether the words of a small deal would give a careful reader second thoughts, though its figures are sound.
func worrying(card *Card) bool {
	return slices.ContainsFunc(content().small, func(d deal) bool { return d.Worry && d.Kind == card.Kind && d.isCalled(card.Title) })
}

// pays is what a deal would bring its buyer each month, less any VAT in that.
func (c *Card) pays() int {
	if c.Trade == nil {
		return c.Cashflow
	}
	return c.Cashflow - c.Trade.Takes
}

// overTheLine reports whether a business would leave its buyer to register for VAT, as its card says. What that costs depends on what they
// would do about it, so nobody is judged on one.
func (p *Player) overTheLine(card *Card) bool {
	return card.Trade != nil && !p.till.registered && !p.till.unpaid() && card.Trade.Total > content().taxFacts.VATLine.Value
}

// wouldFree reports whether a deal would have its buyer out of The Grind on their next turn, which the parts on its card come to.
func (p *Player) wouldFree(card *Card) bool {
	return p.Ring == ringInner && !p.isFree() && p.Finances.Passive+card.pays() > p.Finances.Expenses
}

// betterRepaid reports whether the deposit would save more each month by paying off something they owe.
func (p *Player) betterRepaid(card *Card) bool {
	return slices.ContainsFunc(p.Loans, func(l Loan) bool {
		inParts := l.ID == bankLoanID || l.ID == dearLoanID
		return l.Balance > 0 && (inParts || l.Balance <= p.Cash) && l.Payment*card.Cost >= card.pays()*l.Balance
	})
}

// mayLeave reports whether somebody had a good reason to leave a deal with sound figures. One is that more people would count on them, as
// the card says. The first few do not matter, since nobody gets out without owning something.
func (g *Game) mayLeave(p *Player, card *Card) bool {
	return !g.canSpare(p, card.Cost) || card.Lifts != nil && card.Lifts.Size > 1 || worrying(card) || p.isFree() || p.betterRepaid(card)
}

// comesTo is the sum for buying a deal with cash and keeping it for so many paydays.
func (c *Card) comesTo(paydays int) float64 {
	return float64(c.pays()*paydays + c.Worth - c.Mortgage - c.Cost)
}

// sound reports whether a deal is worth its price however long it is kept.
func (c *Card) sound() bool { return c.comesTo(grindSoon) > 0 && c.comesTo(grindLate) > 0 }

// weighDeal judges taking or leaving a small deal at the price now on the card.
func (g *Game) weighDeal(p *Player, card *Card, yes bool) func() {
	const take, leave = 0, 1
	if p.Ring != ringInner || !smallDeal(card) || p.overTheLine(card) {
		return nil
	}
	loan, chosen, words := cardLoan{}, leave, chose("left")
	if yes {
		if loan, chosen, words = p.loanFor(card), take, chose("bought"); loan.cash > 0 {
			words = chose("borrowed", "{money}", pounds(loan.cash))
		}
	}
	switch {
	case yes:
	case p.Cash < card.Cost: // they never had the choice
		return nil
	case card.sound() && g.mayLeave(p, card), !card.sound() && p.wouldFree(card):
		return nil
	}
	var ends [][]float64
	spare := p.Finances.Cashflow + card.pays()
	for _, months := range []int{grindSoon, grindLate} {
		for _, back := range []int{0, spare} { // of the loan each month: nothing, or all they can
			with := card.comesTo(months)
			end := []float64{with - loan.costs(months, back), 0}
			if loan.cash > 0 && p.Cash-p.chose.loan.cash >= card.Cost+p.Finances.Expenses {
				end = append(end, with) // they had the money
			}
			ends = append(ends, end)
		}
	}
	stake, lost, ok := measure(p.payday(), mostStake, chosen, ends...)
	if !ok {
		return nil
	}
	j := judged{kind: choiceDeal, title: card.Title, chose: words, stake: stake, lost: lost, paid: !yes && !card.sound(), refused: !yes}
	if !yes {
		return func() { p.chose.add(g, j) }
	}
	paid, payday, wasFree := card.Cost+loan.fee, p.payday(), p.isFree()
	return func() {
		frees := p.isFree() && !wasFree
		if frees {
			j.lost = 0 // it has them out on their next turn
		}
		p.chose.add(g, j)
		p.chose.things = append(p.chose.things, thing{holdingID: p.Holdings[len(p.Holdings)-1].ID, judged: len(p.chose.judged) - 1, paid: paid, loan: loan, lending: loan.fee, payday: payday, frees: frees})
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

// monthOf takes a month of what each thing cost to borrow for off what it has brought, and any VAT in its takings that was never its
// owner's. A loan that has been paid back since costs nothing more.
func (c *choices) monthOf(p *Player) {
	paying := 0
	for _, l := range p.Loans {
		if l.ID == bankLoanID || l.ID == dearLoanID {
			paying += l.Payment
		}
	}
	for i := range c.things {
		t := &c.things[i]
		if t.gone {
			continue
		}
		lent := min(t.loan.monthly, paying)
		paying -= lent
		t.brought -= lent + t.loan.mortgaged
		t.lending += lent + t.loan.mortgaged
		if h := p.holding(t.holdingID); h != nil && h.trades() && p.till.unpaid() {
			t.brought -= max(0, h.beforeVAT()) * (&till{}).vatOn(customersOf(h.Class, h.Name)) / 100
		}
	}
}

// gotOut is somebody leaving The Grind. Whatever was bought to have them out has done what it was for, whatever it would fetch.
func (c *choices) gotOut() {
	c.try(func() {
		for i := range c.things {
			if t := &c.things[i]; t.frees && !t.gone {
				t.gone, c.judged[t.judged].paid = true, true
			}
		}
	})
}

// befell counts as luck the news about a business that its owner could do nothing about.
func (c *choices) befell(was Holding, card *Card) {
	c.try(func() {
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
	})
}

// settled says how something turned out in the end, with what it fetched or would have.
func (c *choices) settled(holdingID string, fetched int) {
	c.try(func() {
		for i := range c.things {
			if t := &c.things[i]; t.holdingID == holdingID && !t.gone {
				j, came := &c.judged[t.judged], t.brought+fetched-t.paid
				t.gone, j.paid = true, came >= 0
				j.byLoan = came < 0 && came+t.lending >= 0
			}
		}
	})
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
	if i < 0 || p.wouldFree(card) || p.Cash < card.Cost { // getting out matters more than the price, and some need a lower one to buy at all
		return nil
	}
	return g.weighAsking(p, card, i, func() bool {
		return card.Haggle.Answer == answerYes || card.Haggle.Answer == answerMeet
	})
}

// weighPrice judges paying the asking price without having made an offer.
func (g *Game) weighPrice(p *Player, card *Card, yes bool) func() {
	if !yes || len(card.Offers) == 0 {
		return nil
	}
	asked := card.Price
	return g.weighAsking(p, card, -1, func() bool { return card.Floor >= asked })
}

// mayHaggle is whether the clue to the seller is all there is to go by. On a deal that is not worth its price, or whose words or survey say
// that something is wrong, a low offer is a way of saying no, and sellers who come down further for this player do so by odds nobody is told.
func (p *Player) mayHaggle(card *Card) bool {
	doubted := card.Sayso && (snagInWords(card) || card.Approach.Check != nil && !card.Approach.Check.Clean)
	return card.sound() && !doubted && !p.overTheLine(card) && !p.called(nameTrusted) && !p.dreamHas(dreamTrusted) && !p.dreamHas(dreamSellers)
}

// snagInWords is what the words of a big deal in The Good Life say.
func snagInWords(card *Card) bool {
	return slices.ContainsFunc(content().goodDeals, func(d bigDeal) bool {
		return d.Title == card.Title && slices.ContainsFunc(d.Snag, func(s snag) bool { return s.Says == card.Body })
	})
}

// forgetHaggling drops what somebody made of the price, once buying has them out on their next turn.
func (p *Player) forgetHaggling(card *Card, yes bool) func() {
	if !yes || p.isFree() {
		return nil
	}
	return func() {
		if p.isFree() {
			p.chose.judged = slices.DeleteFunc(p.chose.judged, func(j judged) bool { return j.kind == choiceHaggle && j.card == card.ID })
		}
	}
}

// weighAsking does both. Offer is the place of theirs among those on the card, or below zero for none. An offer may lose the deal, which
// costs nothing at one end, as there will be others, and everything the deal would have brought at the other.
func (g *Game) weighAsking(p *Player, card *Card, offer int, paid func() bool) func() {
	const free, dear = 0, 1
	if !p.mayHaggle(card) {
		return nil
	}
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
	if !ok || offer < 0 && lost > goodShare && moodOf(card.Seller) != moodEager { // nobody is blamed for believing a seller who will not move
		return nil
	}
	j := judged{card: card.ID, kind: choiceHaggle, title: card.Title, chose: words, stake: stake, lost: lost, inWords: true} // those about the seller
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
