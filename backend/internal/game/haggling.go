package game

import (
	"fmt"
	"slices"
)

// Moods say how much a seller needs the sale. The card's clue points to one of them, and is right about three times in four.
const (
	moodEager    = "eager"
	moodOrdinary = "ordinary"
	moodFirm     = "firm"

	clueHonest = 75 // percent

	answerYes  = "yes"  // sold, at the price offered
	answerMeet = "meet" // a new price, part of the way down
	answerFirm = "firm" // the asking price still stands
	answerGone = "gone" // sold to somebody else

	// Each percent of the asking price that an offer falls below the seller's lowest adds this much to the chance of losing the deal.
	walkPerPercent = 5
	walkMost       = 90

	leastDepositPercent = 50 // how much of the deposit a discount leaves to pay
)

var moods = []string{moodEager, moodOrdinary, moodFirm}

// give is how far a seller will come down: a percentage of the price, and of anything they are asking above what similar ones fetch.
type give struct{ low, high, excess int }

var gives = map[string]give{
	moodEager:    {10, 16, 100},
	moodOrdinary: {4, 9, 50},
	moodFirm:     {-2, 3, 0}, // below nothing counts as nothing, so half will not move at all
}

// seller is what nobody at the table may see. The wire carries the clue, and the lowest price only once the deal is settled.
type seller struct {
	clue  string // the mood the card hints at, which bots go by, as a person would
	floor int    // the least they would take
}

type sellerClue struct {
	Mood string `json:"mood"`
	Deal string `json:"deal"` // the title of the one deal this belongs to, where its own words already give a hint
	Body string `json:"body"`
}

type hagglingContent struct {
	Clues   []sellerClue        `json:"clues"`
	Replies map[string][]string `json:"replies"`
}

type hagglingDecks struct {
	clues   map[string]*deck[sellerClue]
	replies map[string]*deck[string]
}

func (g *Game) shuffleSellers() {
	c := content().haggling
	g.haggling, g.seller = hagglingDecks{clues: map[string]*deck[sellerClue]{}, replies: map[string]*deck[string]{}}, nil
	for _, mood := range moods {
		only := slices.DeleteFunc(slices.Clone(c.Clues), func(s sellerClue) bool { return s.Mood != mood || s.Deal != "" })
		g.haggling.clues[mood] = newDeck(only, g.rng)
	}
	for _, answer := range []string{answerYes, answerMeet, answerFirm, answerGone} {
		g.haggling.replies[answer] = newDeck(c.Replies[answer], g.rng)
	}
}

// meetSeller puts somebody behind a property or business: a clue and some offers on the card, and their lowest price out of sight.
func (g *Game) meetSeller(card *Card) {
	g.seller = nil
	if card.Kind != kindProperty && card.Kind != kindBusiness {
		return
	}
	clue := g.clueFor(card.Title)
	mood := clue.Mood
	if !g.chance(clueHonest) {
		others := slices.DeleteFunc(slices.Clone(moods), func(m string) bool { return m == clue.Mood })
		mood = others[g.rng.IntN(len(others))]
	}
	g.seller = &seller{clue: clue.Mood, floor: g.lowest(card, mood)}
	card.Seller, card.Offers = clue.Body, offersFor(card)
}

func (g *Game) clueFor(title string) sellerClue {
	clues := content().haggling.Clues
	if i := slices.IndexFunc(clues, func(c sellerClue) bool { return c.Deal == title && title != "" }); i >= 0 {
		return clues[i]
	}
	return g.haggling.clues[moods[g.rng.IntN(len(moods))]].draw()
}

func (g *Game) lowest(card *Card, mood string) int {
	room := gives[mood]
	price := card.Price - max(0, card.Price-card.Worth)*room.excess/100
	percent := max(0, g.between(room.low, room.high))
	if percent == 0 {
		return price
	}
	return tens(price * (100 - percent) / 100)
}

// offersFor lists the prices a player may try, highest first. On something overpriced, one of them is what similar ones sell for.
func offersFor(card *Card) []int {
	less := func(percent int) int { return tens(card.Price * (100 - percent) / 100) }
	if card.Worth < less(15) {
		return []int{less(10), card.Worth}
	}
	return []int{less(5), less(10), less(15)}
}

// haggle makes the player's one offer. Whatever the answer, a price still on the card can be taken with "buy".
func (g *Game) haggle(p *Player, amount int) error {
	card := g.state.Card
	switch {
	case g.state.Phase != phaseCard || p.ID != g.state.TurnID:
		return refuse("there is nobody for you to haggle with")
	case len(card.Offers) == 0:
		return refuse("the seller is not taking another offer")
	case !slices.Contains(card.Offers, amount):
		return refuse("choose one of the offers on the card")
	}
	h := &Haggle{Asked: card.Price, Offered: amount, Answer: answerFirm}
	card.Haggle, card.Offers, p.Haggled = h, nil, true
	if !card.Sayso {
		p.deeds.checks++
	}
	switch floor := g.seller.floor; {
	case amount >= floor:
		h.Answer = answerYes
		card.reprice(amount)
		g.log(p.ID, fmt.Sprintf("%s agreed %s for %s, down from %s.", p.Name, pounds(amount), card.Title, pounds(h.Asked)))
	case g.chance(walkChance(card.Price, floor, amount)):
		h.Answer, card.Floor = answerGone, floor
		g.log(p.ID, fmt.Sprintf("%s offered %s for %s. The seller sold it to somebody else.", p.Name, pounds(amount), card.Title))
		g.tell(Happening{Kind: saysDealLost, PlayerID: p.ID, Result: card.Class})
	default:
		if meet := tens(floor + (card.Price-floor)*g.between(20, 60)/100); meet >= floor && meet < card.Price {
			h.Answer = answerMeet
			card.reprice(meet)
		}
	}
	h.Reply = g.haggling.replies[h.Answer].draw()
	return nil
}

func walkChance(asked, floor, offer int) int {
	return min(walkMost, (floor-offer)*100*walkPerPercent/asked)
}

// reprice takes a discount off the deposit first, down to half of it, and only the rest off the mortgage. What it pays each month
// does not change. frontend/src/ui/logic/haggling.ts mirrors this, to show the new deposit beside each offer.
func (c *Card) reprice(price int) {
	least := tens(c.Cost * leastDepositPercent / 100)
	c.Cost = min(price, max(least, c.Cost-(c.Price-price)))
	c.Price, c.Mortgage = price, price-c.Cost
}

func (c *Card) gone() bool { return c.Haggle != nil && c.Haggle.Answer == answerGone }

// revealFloor shows a buyer what the seller would have taken, whether or not they thought to ask.
func (g *Game) revealFloor(card *Card) {
	card.Offers = nil
	if g.seller != nil {
		card.Floor = g.seller.floor
	}
}

// walkAway tells a player who did not buy how low the seller would have gone, if they haggled, and what a big deal really was.
func (g *Game) walkAway(p *Player) {
	card := g.state.Card
	if p.ID != g.state.TurnID || card.Taken {
		return
	}
	news, did := "", "left"
	if card.gone() {
		did = "missed"
	} else if card.Haggle != nil {
		news = fmt.Sprintf(" The seller would have taken %s.", pounds(g.seller.floor))
	}
	if card.Sayso {
		news += " " + g.dealt.truly()
	}
	if news != "" {
		g.logPrivately(p, fmt.Sprintf("%s %s %s.%s", p.Name, did, card.Title, news), "")
	}
}
