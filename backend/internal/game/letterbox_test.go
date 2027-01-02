package game

import (
	"encoding/json"
	"fmt"
	"strings"
	"testing"
)

func lettersOf(g *Game, p *Player) []Letter { return g.Letters(p.ID).Letters }

func realLeaflet(t *testing.T, g *Game, p *Player) {
	t.Helper()
	p.post.had = []string{"code", "refund", "arrears"}
	g.state.TurnNo += 2 * letterRests
	hear(t, func() bool { return g.taxLetter(p) })
	equal(t, "the leaflet", g.state.Card.Title, content().tax.Receipts.Title)
}

func TestEveryLetterIsKeptOnceAndNewestFirst(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 5_000)
	askedForReturn(t, g, p)
	all := lettersOf(g, p)
	equal(t, "letters", len(all), 3)
	equal(t, "the newest", all[0].Title, content().tax.Return.Title)
	equal(t, "with its figures", all[0].Return.Tax, 1_000)
	equal(t, "not stamped yet", all[0].Stamp, "")
	equal(t, "the oldest", all[2].Title, content().tax.First.Title)
	equal(t, "its round", all[2].Round, g.round+1)
	before := g.Mine(p.ID).Letters
	do(t, g, p, Action{Type: "answer", Option: returnPay})
	all = lettersOf(g, p)
	equal(t, "still one record of it", len(all), 3)
	equal(t, "stamped", all[0].Stamp, stampPaid)
	equal(t, "the card too", g.state.Card.Stamp, stampPaid)
	if g.Mine(p.ID).Letters <= before {
		t.Error("nothing says that a letter has changed")
	}
}

func TestALateReturnIsStampedAndItsFinesAreInFigures(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 5_000)
	askedForReturn(t, g, p)
	do(t, g, p, Action{Type: "answer", Option: returnLater})
	equal(t, "stamp", lettersOf(g, p)[0].Stamp, stampLate)
	g.monthOfTax(p, 0)
	l := lettersOf(g, p)[0]
	equal(t, "the reminder", l.Title, content().tax.Chased[0].Title)
	equal(t, "figures", *l.Figures, Figures{Tax: 1_000, Fines: p.Ministry.Late.Fines, Interest: p.Ministry.Late.Interest, Total: p.Ministry.Late.owed()})
	equal(t, "as the news has them", *p.Ministry.News.Figures, *l.Figures)
}

func TestLettersAreForTheirOwnerOnly(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 5_000)
	other := g.state.Players[(g.indexOf(p.ID)+1)%2]
	equal(t, "the other player's", len(lettersOf(g, other)), 0)
	if g.Mine(other.ID) != nil {
		t.Error("the other player was told something")
	}
	equal(t, "nobody's", len(g.Letters("nobody").Letters), 0)
	p.Ring, p.Taxes = ringOuter, nil
	p.taxes().secrets = []secret{{title: "Nobody need know", tax: 12_340}}
	g.askHidden(p)
	g.askHidden(p)
	l := lettersOf(g, p)[0]
	equal(t, "a private one", l.Title, content().advice.Asked.Title)
	equal(t, "once", len(lettersOf(g, p)), 2)
	if !strings.Contains(l.Body, "£12,340") {
		t.Errorf("it says %q", l.Body)
	}
	if state := snapshot(t, g); strings.Contains(state, l.Title) || strings.Contains(state, "12,340") {
		t.Error("the whole table can read it")
	}
}

func TestOnlyTheNewestLettersAreKept(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	for i := range mostLetters + 5 {
		g.file(p, Letter{Title: fmt.Sprint(i + 1)})
	}
	all := g.Letters(p.ID)
	equal(t, "kept", len(all.Letters), mostLetters)
	equal(t, "older", all.Older, 5)
	equal(t, "newest", all.Letters[0].No, mostLetters+5)
	equal(t, "oldest", all.Letters[mostLetters-1].No, 6)
}

func TestTwoLettersOnOneDayAreOneRecord(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Ring = ringOuter
	g.outerNews(p, moment{Title: "One", Body: "First."}, marks{"", &Figures{Tax: 1}})
	g.outerNews(p, moment{Title: "Two", Body: "Second."}, marks{"", &Figures{Tax: 2}})
	all := lettersOf(g, p)
	equal(t, "records", len(all), 1)
	equal(t, "words", all[0].Body, "First. Two. Second.")
	equal(t, "no figures that could be taken for all of it", all[0].Figures == nil, true)
	p.readPost()
	g.outerNews(p, moment{Title: "Three", Body: "Third."}, marks{})
	equal(t, "another day", len(lettersOf(g, p)), 2)
}

// The sheet, the messages and the list have to be the same for a real leaflet and a false one, in every field but the words.
func TestNothingButItsWordsTellsAFalseLetterFromARealOne(t *testing.T) {
	seen := func(borrowed, checked bool) string {
		g := table(t, 2)
		p := letting(t, g, 5_000)
		if borrowed {
			g.showFalseLetter(p)
		} else {
			realLeaflet(t, g, p)
		}
		if checked {
			do(t, g, p, Action{Type: "check"})
			g.state.Card.Approach.Check = &Finding{} // what it says is words too
		}
		card, letter := *g.state.Card, lettersOf(g, p)[0]
		last := g.state.Happenings[len(g.state.Happenings)-1]
		card.ID, card.Title, card.Body, letter.Title, letter.Body, last.Seq = "", "", "", "", "", 0
		equal(t, "answers", len(card.Tax.Answers), 2)
		card.Tax = &Mending{Costs: []int{min(1, card.Tax.Costs[0]), card.Tax.Costs[1]}}
		data, err := json.Marshal([]any{card, letter, last, g.Mine(p.ID)})
		if err != nil {
			t.Fatal(err)
		}
		return string(data)
	}
	for _, checked := range []bool{false, true} {
		if a, b := seen(false, checked), seen(true, checked); a != b {
			t.Errorf("a real one is\n%s\nand a false one\n%s", a, b)
		}
	}
}

func TestAFalseLetterIsMarkedOnceItIsFoundOut(t *testing.T) {
	for option, cash := range map[int]int{receiptsKept: 4_910, receiptsLost: 5_000} {
		g := table(t, 2)
		p := letting(t, g, 5_000)
		g.showFalseLetter(p)
		equal(t, "before", lettersOf(g, p)[0].False, false)
		do(t, g, p, Action{Type: "answer", Option: option})
		equal(t, "after", lettersOf(g, p)[0].False, true)
		equal(t, "cash", p.Cash, cash)
		equal(t, "it never has the red stamp", g.state.Card.Stamp, "")
		do(t, g, p, Action{Type: "done"})
		equal(t, "and the turn goes on", g.state.TurnID != p.ID, true)
	}
}

func TestSayingNothingToAFalseLetterCostsNothing(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 5_000)
	g.showFalseLetter(p)
	do(t, g, p, Action{Type: "done"})
	equal(t, "found out", g.state.Card.Approach.Reveal != nil, true)
	equal(t, "cash", p.Cash, 5_000)
}

// A leaflet that comes after a false letter is still a real one.
func TestARealLeafletMayBeCheckedAndIsAlwaysReal(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 5_000)
	g.showFalseLetter(p)
	do(t, g, p, Action{Type: "answer", Option: receiptsLost})
	realLeaflet(t, g, p)
	do(t, g, p, Action{Type: "check"})
	equal(t, "it is real", g.state.Card.Approach.Check.Clean, true)
	do(t, g, p, Action{Type: "answer", Option: receiptsKept})
	equal(t, "cash", p.Cash, 4_950)
	equal(t, "nothing to find out", g.state.Card.Approach.Reveal == nil, true)
	equal(t, "receipts kept", p.post.kept, true)
}

func TestBotsBinAFalseLetterAndKeepTheirReceipts(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 5_000)
	g.showFalseLetter(p)
	a, _ := g.botAsked(p, g.state.Card)
	equal(t, "false", a.Option, receiptsLost)
	do(t, g, p, a)
	realLeaflet(t, g, p)
	a, _ = g.botAsked(p, g.state.Card)
	equal(t, "real", a.Option, receiptsKept)
}

func TestOnlyTheMinistryHasTheSeal(t *testing.T) {
	c := content().advice
	for kind, offers := range map[string][]offer{advicePlan: c.Plans, adviceScheme: c.Schemes, adviceHide: c.Hides} {
		for _, o := range offers {
			g := table(t, 2)
			p := current(g)
			p.Ring, p.Scale = ringOuter, 100_000
			g.advise(p, kind, o)
			equal(t, o.ID, g.state.Card.From, "")
			equal(t, "kept", len(lettersOf(g, p)), 0)
		}
	}
	due := content().vat.Questions[askDue]
	if strings.Contains(due.Body, "friend") || !strings.Contains(due.Aside, "friend at a barbecue") {
		t.Error("what the friend says is in the letter")
	}
}

func TestARematchStartsWithNoLetters(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 5_000)
	equal(t, "before", len(lettersOf(g, p)), 1)
	g.openLobby()
	equal(t, "after", len(g.Letters(p.ID).Letters), 0)
	if g.Mine(p.ID) != nil {
		t.Error("something was left over")
	}
}

func TestTheSpaceDoesNotSayWhetherALetterIsFalse(t *testing.T) {
	places := map[string]func(*Game, *Player) bool{"the market": (*Game).letterAtMarket, "a bill": (*Game).letterAtBill}
	for place, comes := range places {
		came := map[string]int{}
		g := table(t, 2)
		p := letting(t, g, 5_000)
		for range 100 {
			p.post.had = nil
			g.state.TurnNo += 2 * letterRests
			hear(t, func() bool { return comes(g, p) })
			came[g.state.Card.Title]++
		}
		if came[content().tax.Receipts.Title] == 0 || came[content().approach.False.Title] == 0 {
			t.Errorf("at %s came %v", place, came)
		}
	}
}
