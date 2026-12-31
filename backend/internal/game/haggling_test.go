package game

import (
	"encoding/json"
	"slices"
	"strings"
	"testing"
)

// sale puts a flat on the table with a seller whose lowest price is known. It asks 60,000: 6,000 down and a mortgage of 54,000.
func sale(t *testing.T, worth, floor int) (*Game, *Player, *Card) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	p.Cash = 10_000
	g.show(p, deal{Kind: kindProperty, Class: "flat", Title: "Flat", Price: 60_000, Worth: worth, Down: 6_000, Cashflow: 200}.card())
	g.seller.floor = floor
	return g, p, g.state.Card
}

func TestOffersOnTheCard(t *testing.T) {
	_, _, card := sale(t, 0, 50_000)
	if !slices.Equal(card.Offers, []int{57_000, 54_000, 51_000}) {
		t.Errorf("offers %v", card.Offers)
	}
	_, _, card = sale(t, 40_000, 50_000)
	if !slices.Equal(card.Offers, []int{54_000, 40_000}) {
		t.Errorf("offers on something overpriced: %v", card.Offers)
	}
}

func TestAnAcceptedOfferComesOffTheDepositFirst(t *testing.T) {
	g, p, card := sale(t, 0, 52_000)
	refused(t, g.Apply(after(g, p).ID, Action{Type: "haggle", Amount: 54_000}))
	for _, amount := range []int{0, -54_000, 53_999, 60_000, 1 << 62} {
		refused(t, g.Apply(p.ID, Action{Type: "haggle", Amount: amount}))
	}
	do(t, g, p, Action{Type: "haggle", Amount: 54_000})
	equal(t, "answer", card.Haggle.Answer, answerYes)
	equal(t, "price", card.Price, 54_000)
	equal(t, "deposit, which cannot fall below half", card.Cost, 3_000)
	equal(t, "the rest comes off the mortgage", card.Mortgage, 51_000)
	equal(t, "monthly", card.Cashflow, 200)
	equal(t, "nothing bought yet", p.Cash, 10_000)
	equal(t, "kept back", card.Floor, 0)
	refused(t, g.Apply(p.ID, Action{Type: "haggle", Amount: 51_000}))
	do(t, g, p, Action{Type: "buy"})
	equal(t, "cash", p.Cash, 7_000)
	equal(t, "holding", p.Holdings[0].Mortgage, 51_000)
	equal(t, "worth", p.Holdings[0].Worth, 60_000)
	equal(t, "what they would have taken", card.Floor, 52_000)
}

func TestWhereADiscountGoes(t *testing.T) {
	for _, c := range []struct{ asked, down, agreed, deposit, mortgage int }{
		{60_000, 6_000, 60_000, 6_000, 54_000},
		{60_000, 6_000, 58_000, 4_000, 54_000}, // all of it off the deposit
		{60_000, 6_000, 57_000, 3_000, 54_000}, // exactly half of the deposit
		{60_000, 6_000, 51_000, 3_000, 48_000},
		{14_000, 1_500, 12_600, 750, 11_850},
		{5_000, 3_500, 1_000, 1_000, 0}, // never a deposit above the price
	} {
		card := deal{Kind: kindBusiness, Price: c.asked, Down: c.down}.card()
		card.reprice(c.agreed)
		equal(t, "deposit", card.Cost, c.deposit)
		equal(t, "mortgage", card.Mortgage, c.mortgage)
	}
	for _, d := range slices.Concat(content().small, content().big) {
		if d.Kind == kindShares {
			continue
		}
		asked := d.card()
		for _, offer := range offersFor(&asked) {
			card := asked
			card.reprice(offer)
			if card.Cost <= 0 || card.Mortgage < 0 || card.Cost > asked.Cost || card.Mortgage > asked.Mortgage || card.Cost+card.Mortgage != offer {
				t.Errorf("%s at %d: %d down and %d owed", d.Title, offer, card.Cost, card.Mortgage)
			}
		}
	}
}

func TestBuyingAtTheAskingPriceIsOneMove(t *testing.T) {
	g, p, card := sale(t, 0, 52_000)
	do(t, g, p, Action{Type: "buy"})
	equal(t, "cash", p.Cash, 4_000)
	equal(t, "what they would have taken", card.Floor, 52_000)
	refused(t, g.Apply(p.ID, Action{Type: "haggle", Amount: 54_000}))
}

// An offer below the lowest may be met, refused or cost the player the deal, and only the last of those reveals the lowest.
func TestLowOffers(t *testing.T) {
	seen := map[string]int{}
	for i := range 200 {
		for _, floor := range []int{58_000, 60_000} {
			g, p, card := sale(t, 0, floor)
			for range i {
				g.rng.IntN(100)
			}
			do(t, g, p, Action{Type: "haggle", Amount: 54_000})
			seen[card.Haggle.Answer]++
			switch card.Haggle.Answer {
			case answerMeet:
				if card.Price < floor || card.Price >= 60_000 || card.Price != card.Cost+card.Mortgage {
					t.Fatalf("met at %d, %d down and %d owed", card.Price, card.Cost, card.Mortgage)
				}
			case answerFirm:
				equal(t, "price", card.Price, 60_000)
				equal(t, "deposit", card.Cost, 6_000)
			case answerGone:
				equal(t, "revealed", card.Floor, floor)
				refused(t, g.Apply(p.ID, Action{Type: "buy"}))
				equal(t, "bot moves on", g.BotAction(p.ID).Type, "done")
				do(t, g, p, Action{Type: "done"})
				continue
			}
			equal(t, "kept back", card.Floor, 0)
			do(t, g, p, Action{Type: "buy"})
			equal(t, "revealed", card.Floor, floor)
		}
	}
	if seen[answerYes] > 0 || seen[answerMeet] == 0 || seen[answerFirm] == 0 || seen[answerGone] == 0 {
		t.Errorf("answers: %v", seen)
	}
}

func TestLeavingAfterHagglingSaysWhatWouldHaveDone(t *testing.T) {
	g, p, _ := sale(t, 0, 52_000)
	do(t, g, p, Action{Type: "haggle", Amount: 54_000})
	do(t, g, p, Action{Type: "done"})
	if !slices.ContainsFunc(g.state.Log, func(l LogEntry) bool { return strings.Contains(l.Text, "would have taken £52,000") }) {
		t.Error("the player never learns what the seller would have taken")
	}
}

func TestTheLowestPriceStaysSecret(t *testing.T) {
	g, p, _ := sale(t, 0, 51_230)
	hidden := func() bool {
		raw, err := json.Marshal(g.State())
		must(t, err)
		return !strings.Contains(string(raw), "51230") && !strings.Contains(string(raw), `"floor"`)
	}
	equal(t, "hidden at first", hidden(), true)
	do(t, g, p, Action{Type: "haggle", Amount: 54_000})
	equal(t, "hidden until bought", hidden(), true)
}

func TestSellersMakeSense(t *testing.T) {
	c := content()
	all := slices.Concat(c.small, c.big)
	for _, clue := range c.haggling.Clues {
		if !slices.Contains(moods, clue.Mood) || clue.Body == "" {
			t.Errorf("bad clue: %+v", clue)
		}
		if clue.Deal != "" && !slices.ContainsFunc(all, func(d deal) bool {
			return slices.ContainsFunc(d.ways(), func(w moment) bool { return w.Title == clue.Deal })
		}) {
			t.Errorf("no deal is called %q", clue.Deal)
		}
	}
	for _, answer := range []string{answerYes, answerMeet, answerFirm, answerGone} {
		if len(c.haggling.Replies[answer]) == 0 {
			t.Errorf("nothing to say for %s", answer)
		}
	}
	g := table(t, 2)
	for _, d := range all {
		if d.Kind == kindShares {
			continue
		}
		for range 50 {
			card := d.card()
			g.meetSeller(&card)
			if g.seller.floor <= 0 || g.seller.floor > card.Price {
				t.Fatalf("%s at %d would sell for %d", d.Title, card.Price, g.seller.floor)
			}
			for i, offer := range card.Offers {
				if offer <= 0 || offer >= card.Price || (i > 0 && offer >= card.Offers[i-1]) {
					t.Fatalf("%s at %d has offers %v", d.Title, card.Price, card.Offers)
				}
			}
		}
	}
}

// Reading the seller has to beat paying what is asked and beat pushing everyone equally hard. A deal is valued as two years of income
// plus what similar ones sell for, less the price, and one not worth having can always be left.
func TestReadingTheSellerPays(t *testing.T) {
	t.Parallel()
	fixed := func(i int) func(*Card, string) (int, bool) {
		return func(c *Card, _ string) (int, bool) { return c.Offers[min(i, len(c.Offers)-1)], true }
	}
	const reading = "reading the clue"
	ways := []struct {
		name  string
		offer func(*Card, string) (int, bool)
	}{
		{"asking price", func(*Card, string) (int, bool) { return 0, false }},
		{"always 5%", fixed(0)}, {"always 10%", fixed(1)}, {"always lowest", fixed(2)}, {reading, botOffer},
	}
	deals := slices.DeleteFunc(slices.Concat(content().small, content().big), func(d deal) bool { return d.Kind == kindShares })
	const rounds = 2_000
	seen := float64(rounds * len(deals))
	results := map[string]float64{}
	for _, way := range ways {
		g := table(t, 2)
		p := current(g)
		answers, total, lost := map[string]int{}, 0.0, 0
		for range rounds {
			for _, d := range deals {
				g.show(p, d.card())
				card := g.state.Card
				if offer, ok := way.offer(card, g.seller.clue); ok {
					must(t, g.haggle(p, offer))
					answers[card.Haggle.Answer]++
				}
				if card.gone() {
					if d.Worth == 0 {
						lost++
					}
					continue
				}
				total += float64(max(0, card.Cashflow*botSaleMonths+card.Worth-card.Price)) * 100 / float64(d.Price)
			}
		}
		results[way.name] = total / seen
		t.Logf("%-16s a deal is worth %.2f%% of its asking price; good ones lost %.1f%%; answers %v",
			way.name, results[way.name], float64(lost)*100/seen, answers)
	}
	best := results[reading]
	for name, got := range results {
		if name != reading && got > best-0.5 {
			t.Errorf("%s is worth %.2f, reading the clue only %.2f", name, got, best)
		}
	}
	if best > results["asking price"]*1.5 {
		t.Errorf("haggling is worth too much: %.2f against %.2f", best, results["asking price"])
	}
}
