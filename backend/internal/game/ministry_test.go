package game

import (
	"slices"
	"strings"
	"testing"
	"time"
)

func taxLines() []string {
	c := content().tax
	lines := slices.Concat(returnAnswers, c.Sent, c.Time, c.Late, []string{c.Righted, c.InTime}, c.Receipts.Answers, c.Receipts.Results)
	for _, m := range append([]moment{c.First, c.Soon, c.Nothing, c.Itself, c.Return, c.Collected, content().approach.False.Ending}, c.Chased...) {
		lines = append(lines, m.Title, m.Body)
	}
	for _, l := range c.Letters {
		lines = append(lines, l.Title, l.Body+l.Owed)
	}
	for _, f := range content().approach.False.Checks {
		lines = append(lines, f.Title, f.Body+f.Wrong)
	}
	for _, s := range content().approach.False.Signs {
		lines = append(lines, s.Text+s.Note)
	}
	return append(lines, c.Receipts.Title, c.Receipts.Body, c.Question.Title, c.Question.Good, c.Question.Bad, content().approach.False.Title, content().approach.False.Body, strings.Join(content().approach.False.Answers, " "))
}

func checkTax(t *testing.T, p *Player) {
	t.Helper()
	if l := p.loan(taxLoanID); l != nil && (p.Ministry == nil || p.Ministry.share <= 0 || l.Payment < p.Ministry.share) {
		t.Fatalf("%s pays the Ministry nothing: %+v", p.ID, l)
	}
	m := p.Ministry
	if m == nil {
		return
	}
	if p.Ring != ringInner || m.Pot < 0 || m.ToCome != m.taxOn(m.Untaxed) || m.DueIn < 1 || m.DueIn > returnEvery || m.Due < 0 {
		t.Fatalf("%s has an impossible tax file: %+v", p.ID, m)
	}
	if l := m.Late; l != nil && (l.Tax <= 0 || l.Fines <= 0 || l.Next <= 0 || l.Left < 1 || l.Left > latePaydays) {
		t.Fatalf("%s has an impossible late return: %+v", p.ID, l)
	}
}

// letting is a player on their own turn with a flat that pays 1,000 a payday, whom the Ministry has just written to.
func letting(t *testing.T, g *Game, cash int) *Player {
	t.Helper()
	p := current(g)
	p.Profession, p.Cash, p.Loans = "Postie", cash, []Loan{}
	p.Holdings = []Holding{{ID: "h", Kind: kindProperty, Class: "flat", Name: "Flat", Price: 90_000, Mortgage: 80_000, Cashflow: 1_000, Qty: 1, Plot: p.freePlot()}}
	p.refresh()
	g.firstLetter(p)
	return p
}

// aYear brings a player's return round, without what their paydays would pay them.
func aYear(g *Game, p *Player) {
	for range returnEvery {
		g.monthOfTax(p, 0)
	}
}

func askedForReturn(t *testing.T, g *Game, p *Player) *Return {
	t.Helper()
	aYear(g, p)
	if !g.askForReturn(p) {
		t.Fatal("no return was asked for")
	}
	return g.state.Card.Return
}

func TestTheFirstLetterComesWithTheFirstIncome(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Holdings = []Holding{{ID: "s", Kind: kindShares, Class: "wob", Cashflow: 50, Qty: 10}}
	g.firstLetter(p)
	if p.Ministry != nil {
		t.Fatal("wrote about shares")
	}
	p = letting(t, g, 1_000)
	m := p.Ministry
	if m == nil || m.News == nil || !strings.Contains(m.News.Body, "5 October") || !strings.Contains(m.News.Body, "little window") {
		t.Fatalf("the file: %+v", m)
	}
	equal(t, "cash", p.Cash, 1_000)
	equal(t, "rate", m.Rate, 20)
	m.News = nil
	g.firstLetter(p)
	if m.News != nil {
		t.Fatal("it explained itself twice")
	}
	p.Ministry, p.Profession = nil, "GP"
	g.firstLetter(p)
	equal(t, "the rate for a GP", p.Ministry.Rate, 40)
}

func TestTaxAddsUpAndIsAnnounced(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 1_000)
	p.readPost()
	for i, want := range []int{0, 200, 400, 600, 800} {
		g.monthOfTax(p, 0)
		equal(t, "to come", p.Ministry.ToCome, want)
		equal(t, "paydays left", p.Ministry.DueIn, 5-i)
		equal(t, "announced", p.Ministry.News != nil, i == 4)
	}
	if !strings.Contains(p.Ministry.News.Body, "31 January") {
		t.Errorf("announced with %q", p.Ministry.News.Body)
	}
	g.monthOfTax(p, 0)
	equal(t, "due", p.Ministry.Due, 1_000)
	equal(t, "cash", p.Cash, 1_000)
}

// Five paydays of 190 are under the 1,000 that is free, and a sixth is not.
func TestAReturnIsAnnouncedOnWhatTheNextPaydayWillBring(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 1_000)
	p.Holdings[0].Cashflow = 190
	p.readPost()
	for range returnEvery - 1 {
		equal(t, "announced early", p.Ministry.News == nil, true)
		g.monthOfTax(p, 0)
	}
	equal(t, "to come", p.Ministry.ToCome, 0)
	if n := p.Ministry.News; n == nil || n.Title != content().tax.Soon.Title {
		t.Fatalf("announced with %+v", n)
	}
	g.monthOfTax(p, 0)
	equal(t, "due", p.Ministry.Due, 28)
}

func TestAReturnIsAnnouncedToSomebodyWhoBuysJustBeforeIt(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 1_000)
	p.Holdings[0].Cashflow = 10
	for range returnEvery - 1 {
		g.monthOfTax(p, 0)
	}
	p.readPost()
	seat := slices.Index(g.state.Players, p)
	g.beginTurn(seat)
	equal(t, "nothing expected, nothing said", p.Ministry.News == nil, true)
	p.Holdings[0].Cashflow = 2_000
	g.beginTurn(seat)
	if n := p.Ministry.News; n == nil || n.Title != content().tax.Soon.Title {
		t.Fatalf("announced with %+v", n)
	}
	p.readPost()
	g.beginTurn(seat)
	equal(t, "said once", p.Ministry.News == nil, true)
}

func TestTheReturnWaitsForTheCardOnTheTable(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 5_000)
	aYear(g, p)
	g.show(p, Card{Kind: kindPayday, Title: "Payday"})
	do(t, g, p, Action{Type: "done"})
	if c := g.state.Card; c == nil || c.Return == nil || g.state.TurnID != p.ID {
		t.Fatalf("card: %+v", c)
	}
	equal(t, "tax", g.state.Card.Return.Tax, 1_000)
	do(t, g, p, Action{Type: "answer", Option: returnPay})
	equal(t, "cash", p.Cash, 4_000)
	do(t, g, p, Action{Type: "done"})
	if g.state.TurnID == p.ID {
		t.Fatal("their turn did not end")
	}
}

func TestSettingAsideSendsTheReturnByItself(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 3_000)
	do(t, g, p, Action{Type: "setAside", Option: 1})
	for range returnEvery {
		g.monthOfTax(p, 500)
		equal(t, "pot", p.Ministry.Pot, p.Ministry.ToCome)
	}
	equal(t, "cash", p.Cash, 2_000)
	equal(t, "nothing asked", g.askForReturn(p), false)
	if !strings.Contains(p.Ministry.News.Body, "£1,000") {
		t.Errorf("news: %+v", p.Ministry.News)
	}
}

func TestSettingAsideNeverTakesMoreThanAPaydayLeft(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 3_000)
	p.Ministry.Saving = true
	p.Ministry.Untaxed = 10_000
	g.monthOfTax(p, 150)
	equal(t, "pot", p.Ministry.Pot, 150)
	g.monthOfTax(p, -400)
	equal(t, "pot after a bad payday", p.Ministry.Pot, 150)
	equal(t, "cash", p.Cash, 2_850)
}

func TestTimeToPayIsForThoseWhoCannot(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 5_000)
	askedForReturn(t, g, p)
	if g.Apply(p.ID, Action{Type: "answer", Option: returnTime}) == nil {
		t.Fatal("given time that they did not need")
	}
	p.Cash, p.Ministry.Pot = 300, 400
	do(t, g, p, Action{Type: "answer", Option: returnTime})
	l := p.loan(taxLoanID)
	equal(t, "owed", l.Balance, 600)
	equal(t, "pot", p.Ministry.Pot, 0)
	equal(t, "cash", p.Cash, 300)
	equal(t, "each payday", l.Payment, 103) // 600 at 8% a year, as it falls
	for range instalments - 1 {
		p.payInstalment()
	}
	equal(t, "one to go", p.loan(taxLoanID).Balance, 100)
	p.payInstalment()
	equal(t, "expenses once it is paid", p.Finances.Expenses, p.Tax+p.Living)
	equal(t, "loans", len(p.Loans), 0)
}

func TestALateReturnGetsDearerUntilItIsCollected(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 9_000)
	askedForReturn(t, g, p)
	do(t, g, p, Action{Type: "answer", Option: returnLater})
	p.Holdings = []Holding{}
	l := p.Ministry.Late
	equal(t, "at once", l.owed(), 1_100)
	equal(t, "cash", p.Cash, 9_000)
	for _, want := range []int{1_000 + 1_050 + 20, 1_000 + 1_400 + 40} {
		next := l.owed() + l.Next
		g.monthOfTax(p, 0)
		equal(t, "a payday later", l.owed(), want)
		equal(t, "as they were told", next, want)
	}
	g.monthOfTax(p, 0)
	if p.Ministry.Late != nil {
		t.Fatal("it was never collected")
	}
	equal(t, "cash once collected", p.Cash, 9_000-1_000-1_750-80)
	if !strings.Contains(p.Ministry.News.Body, "£1,750") {
		t.Errorf("news: %s", p.Ministry.News.Body)
	}
}

// Whatever is owed, and however long it is left, putting a return off costs more than sending it, and more again at every payday.
func TestPuttingAReturnOffNeverPays(t *testing.T) {
	g := table(t, 2)
	for _, base := range []int{lowestRate, topRate} {
		g.state.Rates.Base = base
		for _, tax := range []int{1, 150, 2_000, 40_000} {
			before := tax
			for gone := range latePaydays + 1 {
				l := g.laterStill(LateReturn{Tax: tax}, gone)
				if l.owed() <= before || gone == 0 && l.owed() != tax+100 {
					t.Errorf("tax of %d costs %d after %d paydays, and %d before that", tax, l.owed(), gone, before)
				}
				before = l.owed()
			}
		}
	}
}

func TestALateReturnCanBePutRight(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 9_000)
	askedForReturn(t, g, p)
	do(t, g, p, Action{Type: "answer", Option: returnLater})
	send := Action{Type: "sendReturn", Option: returnPay}
	if g.Apply(p.ID, send) == nil {
		t.Fatal("sent with a card on the table")
	}
	g.state.Phase, g.state.Card, g.state.Waiting = phaseRoll, nil, []string{}
	if g.Apply(p.ID, Action{Type: "sendReturn", Option: returnTime}) == nil {
		t.Fatal("given time that they did not need")
	}
	do(t, g, p, send)
	equal(t, "cash", p.Cash, 9_000-1_100)
	if p.Ministry.Late != nil || g.Apply(p.ID, send) == nil {
		t.Fatal("it is still late")
	}
}

func TestALateReturnPaidOverTimeIsNotCalledPaid(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 100)
	askedForReturn(t, g, p)
	do(t, g, p, Action{Type: "answer", Option: returnLater})
	g.state.Phase, g.state.Card, g.state.Waiting = phaseRoll, nil, []string{}
	do(t, g, p, Action{Type: "sendReturn", Option: returnTime})
	body := p.Ministry.News.Body
	if strings.Contains(body, "sent and paid") || !strings.Contains(body, "£100") || !strings.Contains(body, pounds(p.loan(taxLoanID).Payment)+" a payday") {
		t.Errorf("told %q", body)
	}
}

// Losing a job takes a month of expenses. It is no payday, so it takes nothing off a plan, and must not charge for one.
func TestRedundancyLeavesATaxPlanAlone(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 100)
	before := p.redundancyCost()
	g.payOverTime(p, 1_100)
	owed := p.loan(taxLoanID).Balance
	equal(t, "cost", p.redundancyCost(), before)
	p.Cash = 9_000
	g.landRedundancy(p)
	equal(t, "cash", p.Cash, 9_000-before)
	equal(t, "still owed", p.loan(taxLoanID).Balance, owed)
}

func TestAnAbsentPlayersReturnIsSentForThem(t *testing.T) {
	for _, cash := range []int{5_000, 200} {
		g := table(t, 2)
		p := letting(t, g, cash)
		g.SetConnected(p.ID, false)
		askedForReturn(t, g, p)
		must(t, g.PlayFor(p.ID))
		equal(t, "sent for them", p.Missed.Tax, 1_000)
		equal(t, "turned down for them", len(p.Missed.Offers), 0)
		if p.Ministry.Late != nil || (p.loan(taxLoanID) != nil) != (cash < 1_000) {
			t.Fatalf("with %d: %+v, %+v", cash, p.Ministry, p.Loans)
		}
	}
}

func TestALateReturnIsSentForSomebodyWhoHasGone(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 5_000)
	askedForReturn(t, g, p)
	do(t, g, p, Action{Type: "answer", Option: returnLater})
	g.state.Phase, g.state.Card, g.state.Waiting = phaseRoll, nil, []string{}
	equal(t, "for somebody who is only slow", g.IdleAction(p.ID).Type, "roll")
	g.SetConnected(p.ID, false)
	p.Missed.Turns = 1
	must(t, g.PlayFor(p.ID))
	equal(t, "sent for them", p.Missed.Tax, 1_100)
	equal(t, "cash", p.Cash, 3_900)
	equal(t, "then", g.IdleAction(p.ID).Type, "roll")
}

func TestAFreshStartWipesTheFile(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 100)
	p.Ministry.Saving, p.Ministry.Pot = true, 300
	askedForReturn(t, g, p)
	do(t, g, p, Action{Type: "answer", Option: returnTime})
	p.Ministry.Pot = 50
	g.charge(p, 60_000, "A very large bill")
	if p.loan(taxLoanID) != nil || p.Ministry.Pot != 0 || p.Ministry.ToCome != 0 || !p.Ministry.Saving {
		t.Fatalf("%+v, %+v", p.Loans, p.Ministry)
	}
}

func TestAFreshStartSaysWhatBecameOfTheTax(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 100)
	g.payOverTime(p, 1_100)
	m := p.Ministry
	m.Pot, m.Untaxed, m.ToCome = 2_000, 3_000, m.taxOn(3_000)
	m.Late = &LateReturn{Tax: 500, Fines: 100, Left: latePaydays}
	g.state.LastRoll = &Roll{PlayerID: p.ID}
	g.charge(p, 60_000, "A very large bill")
	fresh := g.state.LastRoll.FreshStart
	equal(t, "set aside", fresh.Pot, 2_000)
	equal(t, "written off", fresh.Tax, 1_100+400+600)
}

func TestTaxIsSettledAtTheCrossing(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 9_000)
	askedForReturn(t, g, p)
	do(t, g, p, Action{Type: "answer", Option: returnLater})
	g.monthOfTax(p, 0)
	g.monthOfTax(p, 0)
	p.Ministry.Pot = 500
	owed := p.Ministry.ToCome + p.Ministry.Late.owed()
	g.crossOver(p, 0)
	equal(t, "said on the way in", p.Carried.Tax, owed)
	equal(t, "cash", p.Cash, 9_000+p.Carried.Paid+500-owed)
	if p.Ministry != nil {
		t.Fatal("the file came too")
	}
}

func TestAPotThatIsNotNeededComesBack(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 1_000)
	p.Ministry.Pot = 700
	g.crossOver(p, 0)
	equal(t, "cash", p.Cash, 1_700+p.Carried.Paid)
	equal(t, "tax", p.Carried.Tax, 0)
}

func TestLettersComeOnceEachAndNotTooOften(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 100_000)
	if g.turnsSince(p.post.last) < letterRests && g.taxLetter(p) {
		t.Fatal("a letter came straight after the first")
	}
	seen := map[string]int{}
	for range 5 {
		g.state.TurnNo += 2 * letterRests
		before := p.Cash
		hear(t, func() bool { return g.taxLetter(p) })
		card := g.state.Card
		equal(t, card.Title, p.Cash-before, card.Gain-card.Cost)
		if card.Tax != nil {
			do(t, g, p, Action{Type: "answer", Option: receiptsKept})
		}
		seen[card.Title]++
	}
	equal(t, "different letters", len(seen), 5)
	g.state.TurnNo += 100
	for range 200 {
		if g.taxLetter(p) {
			t.Fatal("a letter came twice")
		}
	}
}

func TestKeepingReceiptsPays(t *testing.T) {
	costs := map[int]int{}
	for _, option := range []int{receiptsKept, receiptsLost} {
		g := table(t, 2)
		p := letting(t, g, 100_000)
		p.post.had = []string{"code", "refund", "arrears"}
		for range 2 {
			g.state.TurnNo += 2 * letterRests
			hear(t, func() bool { return g.taxLetter(p) })
			if g.state.Card.Tax != nil {
				do(t, g, p, Action{Type: "answer", Option: option})
			}
		}
		costs[option] = 100_000 - p.Cash
	}
	equal(t, "kept", costs[receiptsKept], 60)
	equal(t, "lost", costs[receiptsLost], 340)
}

func TestTheFalseLetterGivesItselfAwayOnlyByItsClues(t *testing.T) {
	g := table(t, 2)
	p := letting(t, g, 5_000)
	hear(t, func() bool { return g.falseLetterDue(p) })
	g.showFalseLetter(p)
	told := len(g.state.Happenings)
	if strings.Contains(snapshot(t, g), approachScam) {
		t.Fatal("the state says that it is a scam")
	}
	if n := len(content().approach.False.Signs); n < 3 {
		t.Errorf("only %d signs in its words", n)
	}
	do(t, g, p, Action{Type: "check"})
	equal(t, "cash after a check", p.Cash, 4_990)
	do(t, g, p, Action{Type: "answer", Option: receiptsKept})
	equal(t, "cash once it has gone", p.Cash, 4_900)
	equal(t, "ending", g.state.Card.Approach.Reveal.Title, content().approach.False.Ending.Title)
	equal(t, "every sign is named", len(g.state.Card.Approach.Reveal.Signs), len(content().approach.False.Signs))
	last := g.state.Happenings[len(g.state.Happenings)-1]
	if len(g.state.Happenings) != told+1 || last.Kind != saysTaxLetter || last.Result != letterFalse {
		t.Errorf("told %+v", last)
	}
	for range 200 {
		if g.falseLetterDue(p) {
			t.Fatal("it came twice")
		}
	}
}

func TestEveryFigureFromTheRealRulesHasItsPage(t *testing.T) {
	f := content().taxFacts
	for i, fact := range []taxFact{f.Allowance, f.BasicRate, f.HigherRate, f.LateReturn, f.DailyMost, f.LaterLeast, f.LaterPercent, f.UnpaidPercent, f.InterestOverBank, f.TellBy, f.SendBy, f.RecordYears, f.EstimateYears,
		f.VATLine, f.VATLeave, f.VATRate, f.VATTell, f.VATTold, f.VATKnew, f.VATHidden, f.VATGoods, f.VATServices,
		f.GainsFree, f.Gains, f.LowerGains, f.LowerGainsMost, f.SchemePenalty, f.Careless,
		f.Deliberate, f.DeliberateAsked, f.DeliberateTold, f.Concealed, f.ConcealedAsked, f.ConcealedTold, f.NamedOver, f.AbroadYears, f.AbroadDays, f.AbroadDaysFamily, f.ResidentDays} {
		_, err := time.Parse(time.DateOnly, fact.Checked)
		if fact.Value <= 0 || fact.What == "" || !strings.HasPrefix(fact.Page, "https://www.gov.uk/") && !strings.HasPrefix(fact.Page, "https://www.legislation.gov.uk/") || err != nil {
			t.Errorf("figure %d is not vouched for: %+v", i, fact)
		}
	}
	equal(t, "answers", len(returnAnswers), 3)
}

// No letter in the game may look like a real one, or say who really sends them.
func TestTheMinistryIsNobodyReal(t *testing.T) {
	for _, line := range slices.Concat(taxLines(), vatLines(), adviceLines()) {
		for _, name := range []string{"HMRC", "Revenue", "Customs", "GOV.UK", "http", "www"} {
			if strings.Contains(line, name) {
				t.Errorf("%q names %s", line, name)
			}
		}
	}
}
