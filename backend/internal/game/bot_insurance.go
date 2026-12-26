package game

const (
	// The most a bot pays for each 100 it expects back: less than that if it could stand the loss, more if it could not.
	botFairCover   = 90
	botNeededCover = 110
	// Past this share of the way out, another monthly cost does more harm than the cover does good.
	botCoverUntil = 75
)

// back is what a quote's own figures say cover returns on average over its whole length.
func (q *Quote) back() int { return q.Typical * q.Claims / q.Customers }

// botCover takes a fair price, or a dearer one while the loss would mean borrowing. It pays premiums off early only to leave The Grind.
func botCover(p *Player) (Action, bool) {
	if p.Ring != ringInner {
		return Action{}, false
	}
	f, due := p.Finances, 0
	for _, c := range p.Insurance.Policies {
		due += c.Premium * c.Left
	}
	if due > 0 && due <= p.Cash && f.Passive > f.Expenses-p.premiums() {
		for _, c := range p.Insurance.Policies {
			if c.Left > 0 {
				return Action{Type: "settle", PolicyID: c.ID}, true
			}
		}
	}
	q := p.Insurance.Quote
	if q == nil || f.Cashflow < q.Premium || f.Passive*100 >= f.Expenses*botCoverUntil {
		return Action{}, false
	}
	limit := botFairCover
	if p.Cash < q.Loss {
		limit = botNeededCover
	}
	return Action{Type: "insure"}, q.Premium*q.Months*100 <= q.back()*limit
}
