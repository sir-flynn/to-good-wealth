package game

import (
	"encoding/json"
	"fmt"
	"math/rand/v2"
	"reflect"
	"slices"
	"strings"
	"testing"
)

func sent(t *testing.T, v any) string {
	t.Helper()
	raw, err := json.Marshal(v)
	must(t, err)
	return string(raw)
}

// toOthers is everything that whoever looks on gets, in every other seat or with none.
func toOthers(t *testing.T, g *Game, p *Player) string {
	t.Helper()
	all := sent(t, g.Public())
	for _, q := range g.state.Players {
		if q != p {
			all += "\n" + sent(t, g.Private(q.ID))
		}
	}
	return all
}

// marker fills everything that could be sent with a word or a figure of its own, so that each can be looked for.
type marker struct {
	figures int
	marks   map[string]string // by what to look for, where it was
}

func (m *marker) fill(v reflect.Value, at string) {
	switch v.Kind() {
	case reflect.Pointer:
		v.Set(reflect.New(v.Type().Elem()))
		m.fill(v.Elem(), at)
	case reflect.Slice:
		v.Set(reflect.MakeSlice(v.Type(), 1, 1))
		m.fill(v.Index(0), at)
	case reflect.Struct:
		for i := range v.NumField() {
			f := v.Type().Field(i)
			if name, _, _ := strings.Cut(f.Tag.Get("json"), ","); name != "" && name != "-" {
				m.fill(v.Field(i), strings.TrimPrefix(at+"."+name, "."))
			}
		}
	case reflect.String:
		v.SetString("KEPT(" + at + ")")
		m.marks[v.String()] = at
	case reflect.Int:
		m.figures++
		v.SetInt(int64(987_000_000 + m.figures))
		m.marks[fmt.Sprint(v.Int())] = at
	case reflect.Float64:
		v.SetFloat(1.5)
	case reflect.Bool:
		v.SetBool(true)
	}
}

// What the others get of a player, field by field. Somebody who adds to Player need do nothing here, unless the others are to see it.
var seenOfAPlayer = []string{
	"boostTurns", "car.lesson", "cash", "children", "colour", "comebacks.kind", "comebacks.mark", "comebacks.points",
	"craze.caption", "craze.ended", "craze.left", "craze.minutes", "craze.name", "craze.past.chose", "craze.past.title",
	"dreamId", "dreamTurn", "escapedTurn", "fame.name", "fame.reputation", "fame.style", "fame.why",
	"finances.cashflow", "finances.expenses", "finances.passive",
	"gifts.answered", "gifts.fromId", "gifts.id", "gifts.kind", "gifts.ornament",
	"gifts.place.category", "gifts.place.id", "gifts.place.michelin", "gifts.place.name", "gifts.place.note",
	"holdings.cashflow", "holdings.class", "holdings.garden", "holdings.id", "holdings.kind", "holdings.level", "holdings.name",
	"holdings.placeId", "holdings.plot", "holdings.quarter", "holdings.space", "holdings.stage", "holdings.works.level",
	"honour.title", "honour.turn", "id", "name", "outerIncome", "piece", "pos", "reserved", "ring", "skipTurns", "skipWhy",
	"stamps.category", "stamps.name", "stamps.placeId", "standing.name", "street",
}

func TestTheOthersGetOnlyWhatIsAllowedOfAPlayer(t *testing.T) {
	g := table(t, 3)
	p, m := current(g), marker{marks: map[string]string{}}
	m.fill(reflect.ValueOf(p).Elem(), "")
	if len(m.marks) < 300 {
		t.Fatalf("only %d marks", len(m.marks))
	}
	found := func(text string) (where []string) {
		for mark, at := range m.marks {
			if strings.Contains(text, mark) {
				where = append(where, at)
			}
		}
		slices.Sort(where)
		return slices.Compact(where)
	}
	g.state.TurnID = g.state.Players[1].ID // or the id itself would be found there
	if got := found(toOthers(t, g, p)); !slices.Equal(got, seenOfAPlayer) {
		t.Errorf("the others get\n%v\nin place of\n%v", got, seenOfAPlayer)
	}
	if got := found(sent(t, g.Private(p.ID))); len(got) < 300 {
		t.Errorf("they themselves get only %d of it", len(got))
	}
	shares := p.Holdings[0]
	shares.Kind = kindShares
	p.Holdings = []Holding{shares}
	equal(t, "what the others see of shares", len(p.seen().Holdings), 0)
}

func TestSomebodyPlayedForIsKnownByThatAlone(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Missed = &Missed{Offers: []string{"Nobody need know"}}
	others := toOthers(t, g, p)
	if !strings.Contains(others, `"playedFor":true`) || strings.Contains(others, "Nobody need know") {
		t.Errorf("they get %s", others)
	}
	for what, missed := range map[string]Missed{"a turn": {Turns: 1}, "a case": {Settled: []string{"Ada"}}, "a return": {Tax: 1}, "the register": {VAT: true}} {
		p.Missed = &missed
		equal(t, what, p.seen().PlayedFor, true)
	}
	p.Missed = &Missed{}
	equal(t, "before anything was done for them", p.seen().PlayedFor, false)
}

// letterCases each put a letter in front of a player, or a whole story of them, by every way there is.
var letterCases = map[string]func(t *testing.T, g *Game, p *Player){
	"a return, sent": func(t *testing.T, g *Game, p *Player) {
		askedForReturn(t, g, p)
		do(t, g, p, Action{Type: "answer", Option: returnPay})
	},
	"a return, put off and collected": func(t *testing.T, g *Game, p *Player) {
		askedForReturn(t, g, p)
		do(t, g, p, Action{Type: "answer", Option: returnLater})
		for range latePaydays {
			g.monthOfTax(p, 0)
		}
	},
	"a demand": func(_ *testing.T, g *Game, p *Player) { g.taxDemand(p, "A small oversight", "You owe £777.", 777) },
	"a refund": func(_ *testing.T, g *Game, p *Player) {
		g.openLetter(p, taxLetter{Title: "A surprise", Low: 770, High: 770, Owed: "Here is {cash}."})
	},
	"a real leaflet": func(t *testing.T, g *Game, p *Player) { realLeaflet(t, g, p) },
	"a false letter": func(t *testing.T, g *Game, p *Player) {
		g.showFalseLetter(p)
		do(t, g, p, Action{Type: "check"})
		do(t, g, p, Action{Type: "answer", Option: receiptsKept})
	},
	"a question about VAT, and a drawer": func(t *testing.T, g *Game, p *Player) {
		p.Holdings = append(p.Holdings, Holding{ID: "cafe", Kind: kindBusiness, Class: "cafe", Name: "Concept cafe", Price: 50_000, Cashflow: 1_500, Qty: 1})
		p.refresh()
		g.showVAT(p, askDue)
		do(t, g, p, Action{Type: "answer", Option: vatDrawer})
		for range latePaydays {
			g.monthOfVAT(p)
		}
	},
	"something hidden, found": func(_ *testing.T, g *Game, p *Player) {
		p.Ring, p.Ministry, p.Scale = ringOuter, nil, 100_000
		p.taxes().secrets, p.taxes().asking = []secret{{title: "Under the mattress", tax: 7_770}}, true
		g.monthHidden(p)
	},
	"something hidden, told": func(t *testing.T, g *Game, p *Player) {
		p.Ring, p.Ministry, p.Scale = ringOuter, nil, 100_000
		p.taxes().secrets = []secret{{title: "Under the mattress", tax: 7_770}}
		g.state.Phase, g.state.Card = phaseRoll, nil
		must(t, g.tellMinistry(p))
	},
	"a scheme that failed": func(_ *testing.T, g *Game, p *Player) {
		p.Ring, p.Ministry, p.Scale = ringOuter, nil, 100_000
		g.judgeScheme(p, taxScheme{title: "Under the mattress", tax: 7_770, fails: true})
	},
}

func TestOfALetterFromTheMinistryTheOthersLearnOnlyThatItCame(t *testing.T) {
	for name, comes := range letterCases {
		t.Run(name, func(t *testing.T) {
			g := table(t, 2)
			p := letting(t, g, 50_000)
			p.Fame = &Fame{Reputation: 50, Past: []Appearance{}}
			comes(t, g, p)
			others := toOthers(t, g, p)
			if len(lettersOf(g, p)) == 0 {
				t.Fatal("no letter came")
			}
			kept := []string{"Under the mattress", "clever arrangement", "had not told it", "tax return", "for VAT", `"result":"real"`, `"result":"asks"`, `"result":"false"`, `"result":"refund"`, saysTaxLate, saysTaxPaid, saysVATRegistered}
			for _, l := range lettersOf(g, p) {
				kept = append(kept, l.Title, l.Body)
				if f := l.Figures; f != nil {
					for _, sum := range []int{f.Tax, f.VAT, f.Total} {
						if sum > 500 { // smaller ones may be some other sum
							kept = append(kept, pounds(sum), fmt.Sprintf(`"amount":%d`, sum))
						}
					}
				}
			}
			for _, c := range p.CashMoves {
				if c.Why != "" {
					kept = append(kept, `"why":"`+c.Why)
				}
			}
			for _, words := range kept {
				if words != "" && strings.Contains(others, strings.Trim(sent(t, words), `"`)) {
					t.Errorf("the others get %q", words)
				}
			}
			if c := g.state.Card; c != nil && c.From == fromMinistry {
				if seen := *g.Public().Card; !reflect.DeepEqual(seen, Card{ID: c.ID, Kind: kindTax, From: fromMinistry}) {
					t.Errorf("the others get the card %+v", seen)
				}
				equal(t, "its reader has all of it", g.Private(p.ID).Card, c)
			}
		})
	}
}

// Somebody who looks on could tell a false letter from a real one before its reader does, if anything at all were different.
func TestTheOthersCannotTellAFalseLetterFromARealOne(t *testing.T) {
	seen := func(comes func(*Game, *Player)) string {
		g := table(t, 2)
		p := letting(t, g, 5_000)
		log, told := len(g.Public().Log), len(g.Public().Happenings)
		comes(g, p)
		now := g.Public()
		card, happened := *now.Card, slices.Clone(now.Happenings[told:])
		card.ID = ""
		for i := range happened {
			happened[i].Seq = 0
		}
		return sent(t, []any{card, now.Log[log:], happened, now.Waiting})
	}
	real := seen(func(g *Game, p *Player) { realLeaflet(t, g, p) })
	if false := seen(func(g *Game, p *Player) { g.showFalseLetter(p) }); real != false {
		t.Errorf("a real one is\n%s\nand a false one\n%s", real, false)
	}
}

func TestEverybodyReadsInTheLogThatALetterCameAndWhatItDidToAName(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.state.Log = []LogEntry{}
	g.logLetter(p, "The Ministry asked for £777.", "")
	g.logLetter(p, "It found what nobody had told it.", " Reputation -6.")
	g.logPrivately(p, "It took £50 off.", "")
	g.log(p.ID, "Somebody sneezed.")
	lines := func(log []LogEntry) (all []string) {
		for _, e := range log {
			all = append(all, e.Text)
		}
		return all
	}
	came := "A letter from the Ministry of Brown Envelopes came for " + p.Name + "."
	equal(t, "for all", fmt.Sprint(lines(g.Public().Log)), fmt.Sprint([]string{came + " Reputation -6.", "Somebody sneezed."}))
	equal(t, "for its reader", fmt.Sprint(lines(g.Private(p.ID).Log)), fmt.Sprint([]string{"The Ministry asked for £777.", "It found what nobody had told it. Reputation -6.", "It took £50 off."}))
	equal(t, "for the other", len(g.Private(g.state.Players[1-g.indexOf(p.ID)].ID).Log), 0)
}

func TestACardDoesNotSayHowItsPlayerStandsWithTheMinistry(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	card := &Card{ID: "c", Kind: kindBusiness, Title: "Concept cafe", Trade: &Trade{Turnover: 9_000, Customers: customersPublic, Total: 95_001, Takes: 771}, Sale: &SaleTax{Tax: 772}, Days: 773}
	g.state.Card = card
	others := toOthers(t, g, p)
	for _, sum := range []string{"95001", "771", "772", "773"} {
		if strings.Contains(others, sum) {
			t.Errorf("the others get %s", sum)
		}
	}
	if !strings.Contains(others, "Concept cafe") || !strings.Contains(others, "9000") {
		t.Error("they do not get what the card says to all")
	}
	equal(t, "its player has all of it", g.Private(p.ID).Card, card)
	equal(t, "and the card is as it was", card.Trade.Takes, 771)
}

// Bots play on, and nothing that is in anybody's letters is ever on its way to somebody else.
func TestNobodyIsSentSomebodyElsesLettersInWholeGames(t *testing.T) {
	for seed := range uint64(6) {
		t.Run(fmt.Sprint(seed), func(t *testing.T) {
			t.Parallel()
			g := New("ABCDE", rand.New(rand.NewPCG(seed, 27)))
			for i := range 4 {
				must(t, g.AddPlayer(fmt.Sprint("p", i), fmt.Sprint("Bot ", i), i > 0))
			}
			must(t, g.Start("p0"))
			came := 0
			for range 900 {
				if !g.inPlay() {
					break
				}
				id := g.Pending()[0]
				must(t, g.Apply(id, g.BotAction(id)))
				for _, p := range g.state.Players {
					letters := g.Letters(p.ID).Letters
					if len(letters) == 0 {
						continue
					}
					l := letters[0]
					came = max(came, l.No)
					all := sent(t, g.Public())
					for _, words := range []string{l.Title, l.Body} {
						if strings.Contains(all, strings.Trim(sent(t, words), `"`)) {
							t.Fatalf("the whole table gets %q", words)
						}
					}
				}
			}
			if came == 0 {
				t.Error("no letter came")
			}
		})
	}
}

// What people who count on somebody write is for the whole table to hear of, and so is what an adviser offers them: the rules have everybody see
// who says yes. Only the seal keeps a letter back.
func TestLettersFromPeopleAndAdvisersStayInTheOpen(t *testing.T) {
	outcome := &Outcome{Chosen: 1, Text: "You meant to reply.", Change: -3}
	for name, card := range map[string]Card{
		"people":     {ID: "l", Kind: kindLetter, Title: "The widow's list", Body: "Somebody writes.", Publicity: &Publicity{Answers: []string{"Put it right", "Leave it"}, Costs: []int{134_000, 0}, Outcome: outcome, Problem: &Problem{Group: "tenants"}}},
		"an adviser": {ID: "a", Kind: kindTax, Title: "A clever arrangement", Body: "It is approved.", Tax: &Mending{Answers: []string{"Send it round", "No"}, Costs: []int{40_000, 0}}},
	} {
		t.Run(name, func(t *testing.T) {
			g := table(t, 2)
			g.state.Card = &card
			if seen := g.Public().Card; !reflect.DeepEqual(seen, &card) {
				t.Errorf("the others get %+v", seen)
			}
		})
	}
}
