package game

// botOffer is what the clue on the card suggests trying: nothing on a seller who sounds firm, unless the price is plainly too high.
func botOffer(card *Card, clue string) (int, bool) {
	switch {
	case len(card.Offers) == 0:
		return 0, false
	case card.Worth < card.Price:
		return card.Offers[len(card.Offers)-1], true
	case clue == moodEager:
		return card.Offers[1], true
	case clue == moodOrdinary:
		return card.Offers[0], true
	}
	return 0, false
}

// botDeal makes one offer on anything it would buy at the lower price, then takes or leaves whatever the answer is.
func (g *Game) botDeal(p *Player, card *Card) Action {
	if card.gone() {
		return Action{Type: "done"}
	}
	if offer, ok := botOffer(card, g.seller.clue); ok {
		cheaper := *card
		cheaper.reprice(offer)
		if g.botAsset(p, &cheaper).Type != "done" {
			return Action{Type: "haggle", Amount: offer}
		}
	}
	return g.botAsset(p, card)
}
