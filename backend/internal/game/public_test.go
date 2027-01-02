package game

import (
	"encoding/json"
	"fmt"
	"maps"
	"math/rand/v2"
	"reflect"
	"regexp"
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
			switch name, _, _ := strings.Cut(f.Tag.Get("json"), ","); {
			case name != "" && name != "-":
				m.fill(v.Field(i), strings.TrimPrefix(at+"."+name, "."))
			case f.Anonymous && f.IsExported():
				m.fill(v.Field(i), at)
			}
		}
	case reflect.String:
		v.SetString("KEPT(" + at + ")")
		m.marks[v.String()] = at
	case reflect.Int, reflect.Int64:
		m.figures++
		v.SetInt(int64(987_000_000 + m.figures))
		m.marks[fmt.Sprint(v.Int())] = at
	case reflect.Uint32:
		m.figures++
		v.SetUint(uint64(987_000_000 + m.figures))
		m.marks[fmt.Sprint(v.Uint())] = at
	case reflect.Float64:
		v.SetFloat(1.5)
	case reflect.Bool:
		v.SetBool(true)
	default:
		panic("nothing to mark " + at + " with")
	}
}

// found is where whatever is in a text came from.
func (m *marker) found(text string) (where []string) {
	for mark, at := range m.marks {
		if strings.Contains(text, mark) {
			where = append(where, at)
		}
	}
	slices.Sort(where)
	return slices.Compact(where)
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
	g.state.TurnID = g.state.Players[1].ID // or the id itself would be found there
	if got := m.found(toOthers(t, g, p)); !slices.Equal(got, seenOfAPlayer) {
		t.Errorf("the others get\n%v\nin place of\n%v", got, seenOfAPlayer)
	}
	if got := m.found(sent(t, g.Private(p.ID))); len(got) < 300 {
		t.Errorf("they themselves get only %d of it", len(got))
	}
	shares := p.Holdings[0]
	shares.Kind = kindShares
	p.Holdings = []Holding{shares}
	equal(t, "what the others see of shares", len(p.seen().Holdings), 0)
}

// What the others get of the table, field by field and into every type there is in it, but for the players and the card, which have lists of their
// own. Whatever is added to any of them fails here until somebody has said that it is for everybody.
var seenOfTheTable = strings.Fields(`
	call.byId call.waiting call.yes callIn closing.aloneId closing.firstId closing.left closing.total closing.why code companies.about
	companies.id companies.name companies.price companies.reports.body companies.reports.bosses companies.reports.price companies.reports.runway
	companies.reports.sales companies.reports.title deadline dreams.blurb dreams.brings dreams.day dreams.id dreams.location dreams.name
	dreams.now dreams.price dreams.stamps dreams.value encore.postcard encore.rounds endings.body endings.id endings.kind endings.name
	endings.price endings.stakes.extra endings.stakes.kept endings.stakes.paid endings.stakes.playerId endings.stakes.sold endings.stakes.takings
	endings.title endings.turn happenings.amount happenings.class happenings.holdingId happenings.kind happenings.level happenings.otherId
	happenings.placeId happenings.playerId happenings.plot happenings.ref happenings.result happenings.seq happenings.shot happenings.space
	hostId house inner.dreamId inner.income inner.kind inner.label inner.ownerId inner.place.category inner.place.id inner.place.michelin
	inner.place.name inner.place.note inner.price landmarks.does landmarks.done landmarks.id landmarks.name landmarks.of landmarks.parts.colour
	landmarks.parts.name landmarks.parts.playerId lastRoll.dice lastRoll.freshStart.cash lastRoll.freshStart.job lastRoll.freshStart.sold
	lastRoll.from lastRoll.playerId lastRoll.ring lastRoll.seq lastRoll.to legacy.by legacy.byId legacy.colour legacy.line legacy.name
	legacy.saved legacy.turn legacy.worth log.playerId log.seq log.text outer.dreamId outer.income outer.kind outer.label outer.ownerId
	outer.place.category outer.place.id outer.place.michelin outer.place.name outer.place.note outer.price passed.left passed.playerId passed.why
	pause.agreed pause.byId pause.until phase quarters.id quarters.name quarters.runnerId quarters.strengths.money quarters.strengths.pays
	quarters.strengths.playerId race.choices.flag race.choices.length race.choices.minutes race.choices.rounds race.choices.walks race.flag
	race.length race.minutes race.planted race.round race.rounds race.walks race.worth.freedom race.worth.honourFrom race.worth.moneyPer
	race.worth.name race.worth.nameFrom race.worth.nameStep race.worth.part race.worth.quarter race.worth.rung race.worth.rungs rates.base
	rates.dealsIn rates.decisionIn rates.fix rates.forecast.body rates.forecast.jobs rates.forecast.prices rates.forecast.title
	rates.forecast.tone rates.last.body rates.last.from rates.last.id rates.last.title rates.last.to result.before result.carryOn.byId
	result.carryOn.waiting result.carryOn.yes result.decided result.epilogues.holdingId result.epilogues.lines result.epilogues.name
	result.epilogues.playerId result.loose.about result.loose.change result.loose.kind result.loose.order result.loose.playerId
	result.loose.points result.loose.ref result.loose.text result.places.by result.places.moments.amount result.places.moments.from
	result.places.moments.kind result.places.moments.round result.places.moments.what result.places.place result.places.playerId
	result.quarters.id result.quarters.order result.quarters.runnerId result.quarters.strengths.money result.quarters.strengths.pays
	result.quarters.strengths.playerId result.quarters.wasId result.scores.comebacks result.scores.coming result.scores.dream
	result.scores.dreamTurn result.scores.dreamWorth result.scores.freedom result.scores.inHand result.scores.kept result.scores.lasting
	result.scores.name result.scores.pays result.scores.playerId result.scores.quarters result.scores.reputation result.scores.style
	result.scores.total result.shown.playerId result.shown.score result.watching result.winnerIds row.body row.here row.id row.left
	row.lines.answer row.lines.cost row.lines.playerId row.lines.text row.other row.phase row.story row.title scores.comebacks scores.coming
	scores.dream scores.dreamTurn scores.dreamWorth scores.freedom scores.inHand scores.kept scores.lasting scores.name scores.pays
	scores.playerId scores.quarters scores.reputation scores.style scores.total streets suits.costs suits.fee suits.fromId suits.harm suits.id
	suits.kind suits.outcome.chance suits.outcome.changes.change suits.outcome.changes.playerId suits.outcome.facts.helps
	suits.outcome.facts.keptBy suits.outcome.facts.text suits.outcome.line suits.outcome.paid suits.outcome.result suits.phase suits.seen
	suits.settle suits.sorry suits.toId suits.what tickers.class tickers.name tickers.price townSeed turnId turnNo waiting winner.dreamId
	winner.name winner.points winner.stamps.category winner.stamps.name winner.stamps.placeId winnerId world.body world.dreamOff world.id
	world.left world.lines.cost world.lines.playerId world.lines.why world.phase world.title
`)

func TestTheOthersGetOnlyWhatIsAllowedOfTheTable(t *testing.T) {
	g := table(t, 2)
	m := marker{marks: map[string]string{}}
	m.fill(reflect.ValueOf(&g.state).Elem(), "")
	g.state.Players, g.state.Card, g.state.Log[0].Part = []*Player{}, nil, 0
	if got := m.found(sent(t, g.Public())); !slices.Equal(got, seenOfTheTable) {
		t.Errorf("the others get\n%v\nin place of\n%v", strings.Join(got, " "), seenOfTheTable)
	}
}

// What the others get of a card, by its kind, besides its id and its kind.
var seenOfACard = map[string]string{
	kindPayday:     "cashflow title",
	kindMarket:     "class title",
	kindSplurge:    "cost ownerId place.category place.id place.michelin place.name place.note title",
	kindBill:       "cost saved title",
	kindGiving:     "cost title",
	kindBaby:       "cost saved title",
	kindRedundancy: "cost saved title",
	kindCompany:    "class cost effect title",
	kindVenture:    "cost ownerId place.category place.id place.michelin place.name place.note title",
	kindVisit:      "cost ownerId place.category place.id place.michelin place.name place.note title",
	kindDream:      "title",
	kindProperty:   "class cost haggle.answer haggle.asked haggle.offered price title",
	kindBusiness:   "class cost haggle.answer haggle.asked haggle.offered price title",
	kindShares:     "body cashflow class high low price title",
	kindApproach:   "cost title",
	kindResidency:  "cost ownerId place.category place.id place.michelin place.name place.note title",
	kindMeeting:    "",
	kindPublicity:  "publicity.answers publicity.outcome.change publicity.problem.group publicity.problem.why title",
	kindLetter:     "publicity.answers publicity.outcome.change publicity.problem.group publicity.problem.why title",
	kindProblem:    "publicity.answers publicity.outcome.change publicity.problem.group publicity.problem.why title",
	kindCraze:      "craze.outcome.minutes title",
	kindRepair:     "repair.answers repair.outcome.paid title",
	kindCasino:     "casino.last.ball casino.last.kind casino.last.on casino.last.stake casino.last.won title",
	kindCar:        "car.answers car.outcome.paid title",
	kindHobby:      "hobby.answers hobby.id hobby.outcome.paid title",
	kindFavour:     "favour.answers favour.outcome.paid title",
	kindRow:        "row.answers.label row.rowId row.step title",
	kindTax:        "tax.answers tax.outcome.paid title",
	kindLast:       "title",
	kindBacking:    "body title",
}

func TestTheOthersGetOnlyWhatIsAllowedOfACard(t *testing.T) {
	kinds := slices.Sorted(maps.Keys(seenOfACard))
	for _, kind := range append(kinds, "one that nobody has thought of") {
		if bare := (&Card{Kind: kind}).seen(); bare == nil { // news of something may come with nothing to answer
			t.Errorf("nothing of a bare %s", kind)
		}
		g := table(t, 2)
		p, m := current(g), marker{marks: map[string]string{}}
		card := &Card{}
		m.fill(reflect.ValueOf(card).Elem(), "")
		card.Kind, card.From, card.VAT = kind, "", ""
		for _, chosen := range []*int{&card.Repair.Outcome.Chosen, &card.Car.Outcome.Chosen, &card.Hobby.Outcome.Chosen, &card.Favour.Outcome.Chosen, &card.Tax.Outcome.Chosen, &card.Publicity.Outcome.Chosen, &card.Row.Outcome.Chosen, &card.Craze.Outcome.Chosen} {
			*chosen = 0
		}
		g.state.Card = card
		if got, want := m.found(toOthers(t, g, p)), append(strings.Fields(seenOfACard[kind]), "id"); !slices.Equal(got, slices.Sorted(slices.Values(want))) {
			t.Errorf("of a %s the others get %q, in place of %q", kind, got, want)
		}
		if kind != kindBacking { // which is everybody's
			equal(t, "its player has all of it", len(m.found(sent(t, g.Private(p.ID)))) > 150, true)
		}
	}
	for _, c := range []Card{{From: fromMinistry, Kind: kindTax}, {VAT: squeeze, Kind: kindRepair}, {Kind: kindCaller}, {Kind: kindBill, home: &Mending{}}} {
		m, from := marker{marks: map[string]string{}}, c.From
		sealed := Card{}
		m.fill(reflect.ValueOf(&sealed).Elem(), "")
		sealed.Kind, sealed.From, sealed.VAT, sealed.home = c.Kind, c.From, c.VAT, c.home
		if seen := sealed.seen(); !reflect.DeepEqual(seen, &Card{ID: sealed.ID, Kind: kindSealed, From: from}) {
			t.Errorf("of a sealed one they get %+v", seen)
		}
	}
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
			kept := []string{"Under the mattress", "clever arrangement", "had not told it", "tax return", "for VAT", `"result":"real"`, `"result":"asks"`, `"result":"false"`, `"result":"refund"`}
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
				if seen := *g.Public().Card; !reflect.DeepEqual(seen, Card{ID: c.ID, Kind: kindSealed, From: fromMinistry}) {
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
	g.tellOfLetter(p, 0)
	g.tellOfLetter(p, -6)
	g.logPrivately(p, "It found what nobody had told it.", "")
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
	equal(t, "for its reader", fmt.Sprint(lines(g.Private(p.ID).Log)), fmt.Sprint([]string{"It found what nobody had told it.", "It took £50 off."}))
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
	if !strings.Contains(others, "Concept cafe") {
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

// A letter from people who count on somebody, and an adviser's offer, have no seal: the rules have everybody see who says yes. What they are called
// and what was answered are for all, and what they say, and what each answer would cost, are not.
func TestOfLettersFromPeopleAndAdvisersTheOthersLearnTheTitleAndTheAnswer(t *testing.T) {
	answers, costs := []string{"Put it right", "Leave it"}, []int{134_000, 0}
	for name, card := range map[string]Card{
		"people":     {ID: "l", Kind: kindLetter, Title: "The widow's list", Body: "Somebody writes.", Publicity: &Publicity{Answers: answers, Costs: costs, Outcome: &Outcome{Text: "You meant to reply.", Change: -3}, Problem: &Problem{Group: "tenants", Why: "you own two flats"}}},
		"an adviser": {ID: "a", Kind: kindTax, Title: "The widow's list", Body: "It is approved.", Tax: &Mending{Answers: answers, Costs: costs, Outcome: &MendingOutcome{Text: "You meant to reply.", Paid: 134_001}}},
	} {
		t.Run(name, func(t *testing.T) {
			g := table(t, 2)
			g.state.Card = &card
			others := toOthers(t, g, current(g))
			for _, words := range []string{"The widow's list", "Put it right"} {
				if !strings.Contains(others, words) {
					t.Errorf("the others do not get %q", words)
				}
			}
			for _, words := range []string{"Somebody writes", "It is approved", "Leave it", "You meant to reply", "134000"} {
				if strings.Contains(others, words) {
					t.Errorf("the others get %q", words)
				}
			}
		})
	}
}

// toldToOthers is what the others get of everything that is told, and of the next number there is.
func toldToOthers(t *testing.T, g *Game) string {
	t.Helper()
	now := g.Public()
	return sent(t, []any{now.Card, now.Log, now.Happenings, now.Legacy, now.Suits, g.lastID})
}

// Whatever is done about a letter with the seal, the others see the same card, the same log and the same board as before, and no number is missing.
func TestNothingIsToldOfWhatIsDoneAboutALetter(t *testing.T) {
	trading := func(t *testing.T, g *Game, p *Player) {
		p.Holdings = append(p.Holdings, Holding{ID: "cafe", Kind: kindBusiness, Class: "cafe", Name: "Concept cafe", Price: 50_000, Cashflow: 1_500, Qty: 1})
		p.refresh()
	}
	asks := func(ask string) func(*testing.T, *Game, *Player) {
		return func(t *testing.T, g *Game, p *Player) {
			trading(t, g, p)
			g.showVAT(p, ask)
		}
	}
	for name, comes := range map[string]func(*testing.T, *Game, *Player){
		"a return":   func(t *testing.T, g *Game, p *Player) { askedForReturn(t, g, p) },
		"a real one": realLeaflet,
		"a false one": func(_ *testing.T, g *Game, p *Player) {
			g.showFalseLetter(p)
		},
		"VAT, early": asks(askEarly), "VAT, near": asks(askNear), "VAT, due": asks(askDue),
	} {
		for option := range 4 { // the last is to say nothing
			for _, checked := range []bool{false, true} {
				g := table(t, 2)
				p := letting(t, g, 50_000)
				g.state.Legacy = &Legacy{Name: "The Plain Bill", Saved: 100}
				comes(t, g, p)
				card := g.state.Card
				if option < 3 && option >= len(card.Tax.Answers) || checked && !card.doubtful() {
					continue
				}
				before := toldToOthers(t, g)
				if checked {
					do(t, g, p, Action{Type: "check"})
				}
				if card.Return != nil && option == returnTime {
					p.Cash = 0 // or there is no time to ask for
				}
				if option == 3 {
					do(t, g, p, Action{Type: "done"})
				} else {
					do(t, g, p, Action{Type: "answer", Option: option})
				}
				if after := toldToOthers(t, g); after != before {
					t.Errorf("%s, answer %d: the others had\n%s\nand now\n%s", name, option, before, after)
				}
				equal(t, "and its player sees what came of it", g.Private(p.ID).Card.Tax.Outcome != nil, true)
			}
		}
	}
}

// What the legacy takes off a letter would say that it asked for money, and how much.
func TestWhatIsSavedOnALetterIsNotCountedForTheTable(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 50_000)
	g.state.Legacy = &Legacy{Name: "The Plain Bill", Saved: 100}
	g.taxDemand(p, "An oversight", "You owe it.", 800)
	equal(t, "for the table", g.Public().Legacy.Saved, 100)
	equal(t, "its reader is told", strings.Contains(sent(t, g.Private(p.ID).Log), "took £400 off"), true)
}

func TestEveryLetterIsOneLineForTheOthers(t *testing.T) {
	late := func(asking bool) func(*testing.T, *Game, *Player) {
		return func(t *testing.T, g *Game, p *Player) {
			p.Ring, p.Ministry, p.Scale = ringOuter, nil, 100_000
			p.taxes().secrets, p.taxes().asking = []secret{{title: "Under the mattress", tax: 7_770}}, asking
			g.state.Phase, g.state.Card = phaseRoll, nil
			do(t, g, p, Action{Type: "tellMinistry"})
		}
	}
	cases := maps.Clone(letterCases)
	for name := range cases { // these are more than one letter, or have one answered
		if strings.Contains(name, "return") || strings.Contains(name, "VAT") || strings.Contains(name, "told") {
			delete(cases, name)
		}
	}
	cases["owned up"], cases["owned up once asked"] = late(false), late(true)
	for name, comes := range cases {
		g := table(t, 2)
		p := letting(t, g, 50_000)
		p.Fame = &Fame{Reputation: 50, Past: []Appearance{}}
		g.told.newMove()
		lines, told := len(g.Public().Log), len(g.Public().Happenings)
		comes(t, g, p)
		now := g.Public()
		if came := now.Log[lines:]; len(came) != 1 || !strings.HasPrefix(came[0].Text, "A letter from the Ministry of Brown Envelopes came for "+p.Name+".") {
			t.Errorf("%s: the others read %+v", name, came)
		}
		equal(t, name+": told to the board", len(now.Happenings)-told, 1)
		if change := p.Fame.Reputation - 50; change != 0 && !strings.HasSuffix(now.Log[lines].Text, fmt.Sprintf(" Reputation %+d.", change)) {
			t.Errorf("%s: a name changed by %d, and the others read %q", name, change, now.Log[lines].Text)
		}
	}
}

// The man with a price for an honour, and a business that has spent its VAT, come without a seal. They stay as private as a letter, and what
// was answered with them.
func TestWhoeverComesInPrivateStaysPrivate(t *testing.T) {
	squeezed := func(t *testing.T) (*Game, *Player) {
		g, p := reputed(t, 2, 55)
		p.Cash, p.Holdings = 900_000, []Holding{{ID: "h", Kind: kindBusiness, Class: "cafe", Name: "Concept cafe", Price: 900_000, Cashflow: 60_000, Qty: 1}}
		p.refresh()
		for p.till.squeezed = false; !g.squeezeTill(p) || !g.mending.deep; p.till.squeezed = false {
		}
		return g, p
	}
	for name, comes := range map[string]func(*testing.T) (*Game, *Player){"a caller": func(t *testing.T) (*Game, *Player) { return calledOn(t, 55) }, "a squeeze": squeezed} {
		lines := map[string]bool{}
		for option := range 4 {
			g, p := comes(t)
			card := g.state.Card
			answers := []string{}
			if card.Repair != nil {
				answers = card.Repair.Answers
			} else {
				answers = card.Publicity.Answers
			}
			if option < 3 && option >= len(answers) {
				continue
			}
			check := func(when string) {
				if seen := g.Public().Card; !reflect.DeepEqual(seen, &Card{ID: card.ID, Kind: kindSealed}) || !strings.HasPrefix(seen.ID, "card-") {
					t.Errorf("%s, %s: the others get %+v", name, when, seen)
				}
				others := toOthers(t, g, p)
				for _, words := range append([]string{card.Title, card.Body, "committee", "to the door", "put right, for", "each payday until", saysMended}, answers...) {
					if strings.Contains(others, strings.Trim(sent(t, words), `"`)) {
						t.Errorf("%s, %s: the others get %q", name, when, words)
					}
				}
			}
			check("as it comes")
			before := len(g.Public().Log)
			if option == 3 {
				do(t, g, p, Action{Type: "done"})
			} else {
				do(t, g, p, Action{Type: "answer", Option: option})
			}
			check(fmt.Sprint("answer ", option))
			said := ""
			for _, e := range g.Public().Log[before:] {
				said += e.Text
			}
			lines[said] = true
			equal(t, name+": its player has it in full", g.Private(p.ID).Card, card)
		}
		equal(t, name+": what the log says, whatever was answered", len(lines), 1)
	}
}

func TestWhatAStrangerSaysIsForWhoeverTheyCameTo(t *testing.T) {
	for _, accepted := range []bool{false, true} {
		g := table(t, 2)
		p := current(g)
		p.Cash = 50_000
		card, truth := g.newApproach(p)
		g.truth = truth
		g.show(p, card)
		do(t, g, p, Action{Type: "check"})
		kept := []string{"checked", g.state.Card.Body, g.state.Card.Approach.Check.Title, g.state.Card.Approach.Check.Body}
		for _, c := range card.Approach.Clues {
			kept = append(kept, c.Text)
		}
		others := toOthers(t, g, p)
		if accepted {
			do(t, g, p, Action{Type: "buy"})
		} else {
			do(t, g, p, Action{Type: "done"})
		}
		others += toOthers(t, g, p)
		kept = append(kept, g.state.Card.Approach.Reveal.Title, g.state.Card.Approach.Reveal.Body, "It was a scam", "It was genuine")
		for _, words := range kept {
			if strings.Contains(others, strings.Trim(sent(t, words), `"`)) {
				t.Errorf("the others get %q", words)
			}
		}
		if !strings.Contains(others, g.state.Card.Title) {
			t.Error("they do not hear what it was called")
		}
		equal(t, "that it is settled", g.Public().Card.Approach.Reveal != nil, true)
	}
}

func TestWhatASellerSaidIsForTheBuyer(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.state.Phase, g.state.Waiting = phaseCard, []string{p.ID}
	g.state.Card = &Card{ID: "c", Kind: kindBusiness, Title: "Concept cafe", Seller: "I am moving to Spain.", Price: 60_000, Cost: 9_000, Haggle: &Haggle{Asked: 65_000, Offered: 55_000, Answer: answerMeet, Reply: "Go on, then."}, Floor: 51_234}
	g.seller = &seller{floor: 51_234}
	g.walkAway(p)
	others := toOthers(t, g, p)
	for _, words := range []string{"Spain", "Go on", "51234", "51,234"} {
		if strings.Contains(others, words) {
			t.Errorf("the others get %q", words)
		}
	}
	equal(t, "they hear what was offered", g.Public().Card.Haggle.Offered, 55_000)
	equal(t, "the buyer reads the rest", strings.Contains(sent(t, g.Private(p.ID).Log), "£51,234"), true)
}

func TestSomebodyNewIsNotNamedToTheOthers(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Cash = 50_000
	x := &Partner{Name: "Ottoline", Job: "lion tamer", Status: partnerSeeing, Clues: []string{"Ottoline is never late."}}
	g.show(p, Card{Kind: kindMeeting, Title: "Ottoline, a lion tamer", Body: "You meet over a broken lift.", Partner: x})
	others := toOthers(t, g, p)
	g.startSeeing(p, g.state.Card)
	others += toOthers(t, g, p)
	g.state.Phase = phaseRoll
	must(t, g.part(p))
	others += toOthers(t, g, p)
	for _, words := range []string{"Ottoline", "lion tamer", "broken lift"} {
		if strings.Contains(others, words) {
			t.Errorf("the others get %q", words)
		}
	}
	equal(t, "they hear that there is somebody", strings.Contains(others, p.Name+" is seeing somebody."), true)
}

// Each of these is done by one player, and is in the log for them alone.
func TestTheLogKeepsWhatTheBankKnowsToItsPlayer(t *testing.T) {
	for name, does := range map[string]func(t *testing.T, g *Game, p *Player){
		"borrowed":      func(t *testing.T, g *Game, p *Player) { do(t, g, p, Action{Type: "borrow", Amount: 1_000}) },
		"had to borrow": func(_ *testing.T, g *Game, p *Player) { g.charge(p, p.Cash+900, "A bill") },
		"paid £1,000 off": func(t *testing.T, g *Game, p *Player) {
			p.addBankLoan(1_000)
			do(t, g, p, Action{Type: "repay", LoanID: bankLoanID, Amount: 1_000})
		},
		"fixed their rate": func(t *testing.T, g *Game, p *Player) {
			g.state.Rates.Offer, g.state.Rates.Fix, p.Fixed = true, 40, false
			do(t, g, p, Action{Type: "fix"})
		},
		"remortgaged": func(t *testing.T, g *Game, p *Player) {
			p.refresh()
			m := p.Remortgages[0]
			do(t, g, p, Action{Type: "remortgage", HoldingID: m.ID, Owed: m.Quotes[0].Owed})
		},
		"into a pension": func(t *testing.T, g *Game, p *Player) { do(t, g, p, Action{Type: "pension", Amount: pensionRates[1]}) },
		"stopped paying into a": func(t *testing.T, g *Game, p *Player) {
			p.Pension.Rate = pensionRates[1]
			p.refresh()
			do(t, g, p, Action{Type: "pension"})
		},
		"pension now pays": func(_ *testing.T, g *Game, p *Player) { p.Pension.Pot = 9_000; g.endPension(p) },
		"took out": func(t *testing.T, g *Game, p *Player) {
			p.Insurance.Quote = &Quote{Plan: content().insurance[0].ID, Name: "Brolly", Premium: 10}
			do(t, g, p, Action{Type: "insure"})
		},
		"has ended": func(_ *testing.T, g *Game, p *Player) {
			g.remember(p, Policy{Plan: content().insurance[0].ID, Name: "Brolly", Paid: 90}, true)
		},
		"of loans out of": func(_ *testing.T, g *Game, p *Player) { p.addBankLoan(2_000); g.settleLoans(p, 1_000) },
		"credit score": func(_ *testing.T, g *Game, p *Player) {
			p.Credit.Score, p.habits.forced = 600, true
			g.reviewCredit(p)
		},
	} {
		t.Run(name, func(t *testing.T) {
			g := table(t, 2)
			p := current(g)
			p.Cash, p.Home, p.Loans = 20_000, 200_000, []Loan{{ID: homeLoanID, Name: "Mortgage", Balance: 40_000}}
			p.refresh()
			before, next := sent(t, g.Public().Log), g.lastID
			does(t, g, p)
			equal(t, "what the others read", sent(t, g.Public().Log), before)
			equal(t, "no number is missing", g.lastID, next)
			equal(t, "its player reads it", strings.Contains(sent(t, g.Private(p.ID).Log), name), true)
		})
	}
}

func TestTheTaxOnASaleIsForWhoeverSold(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.logSale(p, p.Name+" sold a flat for £9", 3)
	equal(t, "to all", g.Public().Log[len(g.Public().Log)-1].Text, p.Name+" sold a flat for £9.")
	own := g.Private(p.ID).Log
	equal(t, "to its seller", own[len(own)-1].Text, p.Name+" sold a flat for £9, and paid £3 of it in tax.")
	equal(t, "in the same place", own[len(own)-1].Seq, g.Public().Log[len(g.Public().Log)-1].Seq)
}

// Neither kind of line pushes out the other, and a player cannot tell from their own how many somebody else has.
func TestPrivateLinesLeaveNoTrace(t *testing.T) {
	g := table(t, 2)
	p, q := current(g), after(g, current(g))
	g.state.Log = []LogEntry{}
	for i := range maxLogEntries {
		g.log(p.ID, fmt.Sprint("Line ", i))
	}
	before := sent(t, g.Public().Log)
	for range 2 * maxLogEntries {
		g.logPrivately(p, "Mine.", "")
	}
	g.logPrivately(q, "Theirs.", "")
	equal(t, "what everybody reads", sent(t, g.Public().Log), before)
	equal(t, "the most that one has", len(g.Private(p.ID).Log), maxLogEntries)
	equal(t, "the first of another's", g.Private(q.ID).Log[0].Part, 1)
}

func TestOfAFreshStartTheOthersLearnWhatWasSold(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.state.LastRoll = &Roll{Seq: 9, PlayerID: p.ID, Dice: []int{3}, Borrowed: 7_771, FreshStart: &FreshStart{Sold: []string{"Concept cafe"}, Cleared: 7_772, Dear: 7_773, Cash: 2_000, Pot: 7_774, Tax: 7_775}}
	others := toOthers(t, g, p)
	if strings.Contains(others, "777") || !strings.Contains(others, "Concept cafe") {
		t.Errorf("the others get %s", sent(t, g.Public().LastRoll))
	}
	equal(t, "its player has all of it", g.Private(p.ID).Roll, g.state.LastRoll)
}

func TestOfACaseTheOthersLearnNothingOfAnyCover(t *testing.T) {
	g := table(t, 2)
	a, b := current(g), after(g, current(g))
	for _, p := range g.state.Players {
		p.Ring, p.Scale, p.Cash, p.Fame = ringOuter, 100_000, 900_000, &Fame{Reputation: 50, Past: []Appearance{}}
	}
	a.Cover = true
	s := sued(t, g, a, b)
	id := s.ID
	full := g.Public().Suits[0].Lose
	equal(t, "what the others read is before it", full > s.Lose, true)
	equal(t, "whoever is sued knows what it takes off", g.Private(a.ID).Suits[0].Lose, s.Lose)
	equal(t, "and whoever sues does not", len(g.Private(b.ID).Suits), 0)
	settleFacts(g, id, true)
	for lastSuit(g).Outcome == nil || lastSuit(g).Outcome.Result != endWon {
		g.hear(s)
	}
	if line := g.Public().Suits[0].Outcome.Line; strings.Contains(line, "cover") || line == "" {
		t.Errorf("the others read %q", line)
	}
	if line := g.Private(a.ID).Suits[0].Outcome.Line; !strings.Contains(line, "The cover that") {
		t.Errorf("whoever had it reads %q", line)
	}
}

func TestWhyTheWorldCostSomebodyHalfIsForThemAlone(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.state.World = &World{Lines: []WorldLine{{PlayerID: p.ID, Cost: 50, Why: "it is shut", Ready: "you kept the number"}}}
	if others := toOthers(t, g, p); strings.Contains(others, "kept the number") || !strings.Contains(others, "it is shut") {
		t.Errorf("the others get %s", sent(t, g.Public().World))
	}
	equal(t, "they know", g.Private(p.ID).Ready, "you kept the number")
}

// Whole games, for whatever the cases above have not thought of.
func TestTheLogOfWholeGamesIsFitForAll(t *testing.T) {
	never := regexp.MustCompile(`credit score|borrowed|had to borrow| off: |fixed their rate|remortgaged|into a pension|pension now pays|in premiums|in claims|took out [A-Z£]|finish the premiums|of it in tax|scam|genuine|to have an? [a-z]+ checked|for a survey|would have taken|showed him|committee|, a[n]? [a-z ]+\.$|VAT|tax return`)
	for seed := range uint64(6) {
		t.Run(fmt.Sprint(seed), func(t *testing.T) {
			t.Parallel()
			g := New("ABCDE", rand.New(rand.NewPCG(seed, 31)))
			for i := range 4 {
				must(t, g.AddPlayer(fmt.Sprint("p", i), fmt.Sprint("Bot ", i), i > 0))
			}
			must(t, g.Start("p0"))
			for range 1_500 {
				if !g.inPlay() {
					break
				}
				id := g.Pending()[0]
				must(t, g.Apply(id, g.BotAction(id)))
				for _, e := range g.Public().Log {
					if never.MatchString(e.Text) && !strings.Contains(e.Text, "starts out as") {
						t.Fatalf("everybody reads %q", e.Text)
					}
				}
			}
		})
	}
}

// An answer that was on its way while another card came must not be taken for the answer to that one.
func TestAnAnswerIsForItsOwnCard(t *testing.T) {
	for _, late := range []string{"card-0", "card-999"} {
		g := table(t, 2)
		p := letting(t, g, 5_000)
		realLeaflet(t, g, p)
		refused(t, g.Apply(p.ID, Action{Type: "answer", Option: receiptsKept, Card: late}))
		equal(t, "it still waits", g.state.Card.Tax.waits(), true)
		do(t, g, p, Action{Type: "answer", Option: receiptsKept, Card: g.state.Card.ID})
		equal(t, "the right one is taken", g.state.Card.Tax.waits(), false)
	}
	g := table(t, 2)
	p := letting(t, g, 5_000)
	realLeaflet(t, g, p)
	do(t, g, p, Action{Type: "answer", Option: receiptsKept})
	equal(t, "and a page that does not say so still works", g.state.Card.Tax.waits(), false)
	g.state.Phase, g.state.Card = phaseRoll, nil
	refused(t, g.Apply(p.ID, Action{Type: "answer", Card: "card-1"}))
}
