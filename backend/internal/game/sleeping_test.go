package game

import (
	"reflect"
	"strings"
	"testing"
)

func sleepingLines() []string {
	c := content().sleeping
	lines := []string{c.Title, c.Body, c.Help, c.Home, c.Autumn, c.Room, c.Died, c.Asked, c.Afterwards}
	for _, m := range c.Mishaps {
		lines = append(lines, m.Text)
	}
	return append(append(append(lines, c.Answers...), c.Notes...), c.Results...)
}

// hardUp is a teacher with a car, a mortgage of 440 a month and hardly any money, whose turn it is.
func hardUp(t *testing.T) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	p.takeJob(content().profession("Primary school teacher"))
	p.Living += p.Finances.Cashflow - 100
	p.refresh()
	p.Cash = 300
	return g, p
}

func answeredAtHome(t *testing.T, option int) (*Game, *Player) {
	t.Helper()
	g, p := hardUp(t)
	equal(t, "asked", g.hardTimes(p), true)
	do(t, g, p, Action{Type: "answer", Option: option})
	g.state.Phase = phaseRoll
	return g, p
}

func TestOnlySomebodyWhoseSumsDoNotWorkIsAsked(t *testing.T) {
	for what, change := range map[string]func(*Game, *Player){
		"enough in the bank": func(_ *Game, p *Player) { p.Cash = p.Finances.Expenses },
		"enough left over":   func(_ *Game, p *Player) { p.Living -= 1_000; p.refresh() },
		"a child":            func(_ *Game, p *Player) { p.Children = 1 },
		"married":            func(_ *Game, p *Player) { p.Partner = &Partner{Status: partnerMarried} },
		"no car":             func(_ *Game, p *Player) { p.Profession = "Barista" },
		"asked already":      func(_ *Game, p *Player) { p.tight.asked = true },
		"the good life":      func(_ *Game, p *Player) { p.Ring = ringOuter },
	} {
		g, p := hardUp(t)
		change(g, p)
		equal(t, what, g.hardTimes(p), false)
	}
	g, p := hardUp(t)
	p.Living -= 1_000
	p.refresh()
	p.tight.redundant, g.state.TurnNo = 30, 34
	equal(t, "just made redundant", g.hardMonth(p), true)
	g.state.TurnNo = 60
	equal(t, "redundant long ago", g.hardMonth(p), false)
}

func TestNobodyElseIsTold(t *testing.T) {
	g, p := hardUp(t)
	p.Hobby = &Hobby{ID: "choir", Name: "Choir", Monthly: 15}
	p.refresh()
	g.hardTimes(p)
	secret := func(when string) {
		t.Helper()
		others := strings.ToLower(toOthers(t, g, p))
		for _, word := range []string{"sleep", "car outside", "envelope", "adviser", "Shelter", "homeless", "a kettle", "at your desk", "paid late", "a charge on it", "living costs", "has to wait", "sums", "£440", `"taken":true`, `"missed"`} {
			if strings.Contains(others, strings.ToLower(word)) {
				t.Errorf("%s, the table can read %q", when, word)
			}
		}
		equal(t, "the other player's own", g.Mine(after(g, p).ID) == nil, true)
	}
	secret("when asked")
	equal(t, "a sealed card and nothing else", reflect.DeepEqual(g.Public().Card, &Card{ID: g.state.Card.ID, Kind: kindSealed}), true)
	equal(t, "the words", strings.Contains(g.Mine(p.ID).Sleeping.Question.Body, "costs £440 a month"), true)
	lines := len(g.Public().Log)
	do(t, g, p, Action{Type: "answer", Option: homeCar})
	equal(t, "time to read what came of it", g.state.Card.Answered(), true)
	secret("once answered")
	equal(t, "still sealed", reflect.DeepEqual(g.Public().Card, &Card{ID: g.state.Card.ID, Kind: kindSealed}), true)
	log := g.Public().Log
	equal(t, "the words for any visitor", log[len(log)-1].Text, p.Name+" had a visitor.")
	for range sleepPaydays {
		p.CashMoves = []CashMove{}
		before := p.Cash
		g.innerPayday(p)
		secret("at a payday")
		equal(t, "one figure for it all", len(p.CashMoves), 1)
		equal(t, "which adds up", p.CashMoves[0].Change, p.Cash-before)
	}
	for _, l := range g.Public().Log[lines+1:] {
		if !strings.Contains(l.Text, "ayday") {
			t.Errorf("the log says %q", l.Text)
		}
	}
	equal(t, "stamps", len(p.Stamps), 0)
}

func TestTheCarBuysTimeAndLittleElse(t *testing.T) {
	g, p := answeredAtHome(t, homeCar)
	flow, cash := p.Finances.Cashflow, p.Cash
	for range sleepPaydays {
		equal(t, "in the car", p.tight.inCar, true)
		equal(t, "nothing in the figures", p.Finances.Cashflow, flow)
		g.innerPayday(p)
	}
	equal(t, "saved", p.tight.saved, 780)
	equal(t, "cash", p.Cash, cash+3*flow+780-p.tight.cost)
	equal(t, "over", p.tight.inCar, false)
	news := g.Mine(p.ID).Sleeping.News
	if !strings.Contains(news, "Your cousin has the boxes") || !strings.Contains(news, "It bought you three paydays.") {
		t.Errorf("it ended with %q", news)
	}
	do(t, g, p, Action{Type: "roll", Dice: 1})
	equal(t, "told once", g.Mine(p.ID) == nil || g.Mine(p.ID).Sleeping == nil || g.Mine(p.ID).Sleeping.News != news, true)
}

func TestNothingGoesWrongTwice(t *testing.T) {
	wrong := map[string]int{}
	for seed := range uint64(150) {
		g, p := answeredAtHome(t, homeCar)
		g.rng = freshDice(seed)
		for range sleepPaydays {
			g.innerPayday(p)
		}
		seen := map[string]bool{}
		for _, id := range p.tight.had {
			if seen[id] {
				t.Fatalf("%s happened twice", id)
			}
			seen[id] = true
			wrong[id]++
		}
		if p.Cash < 0 || p.loan(bankLoanID) != nil {
			t.Fatal("it should never need a loan")
		}
	}
	equal(t, "all three happen", len(wrong), 3)
}

func TestTheScoreCannotRiseInTheCar(t *testing.T) {
	g, p := answeredAtHome(t, homeCar)
	score := p.Credit.Score
	g.mark(p, markPaidOthers, paidOthersPoints)
	equal(t, "score", p.Credit.Score, score)
	g.mark(p, lateScore, -20)
	equal(t, "score after a charge", p.Credit.Score, score-20)
	p.indoors()
	g.mark(p, markPaidOthers, paidOthersPoints)
	equal(t, "score at home", p.Credit.Score, score-20+paidOthersPoints)
}

func TestHelpHalvesHomeForTwoPaydays(t *testing.T) {
	g, p := answeredAtHome(t, homeHelp)
	flow, cash := p.Finances.Cashflow, p.Cash
	paydays(g, p, 1)
	equal(t, "cash", p.Cash, cash+flow+220)
	equal(t, "she rang", strings.HasPrefix(g.Mine(p.ID).Sleeping.News, "She has heard it all"), true)
	paydays(g, p, 2)
	equal(t, "cash after three", p.Cash, cash+3*flow+440)
}

func TestStayingOrSayingNothingChangesNothing(t *testing.T) {
	g, p := answeredAtHome(t, homeStay)
	equal(t, "in the car", p.tight.inCar, false)
	equal(t, "asked again", g.hardTimes(p), false)
	g, p = hardUp(t)
	g.hardTimes(p)
	do(t, g, p, Action{Type: "done"})
	equal(t, "in the car after silence", p.tight.inCar || p.tight.help > 0, false)
}

func TestGoingHomeAndAskingForHelp(t *testing.T) {
	g, p := answeredAtHome(t, homeCar)
	p.Cash = 100
	do(t, g, p, Action{Type: "goHome"})
	equal(t, "never more than they have", p.Cash, 0)
	refused(t, g.Apply(p.ID, Action{Type: "goHome"}))

	g, p = answeredAtHome(t, homeCar)
	cash := p.Cash
	do(t, g, p, Action{Type: "goHome", Option: 1})
	equal(t, "help is free", p.Cash, cash)
	equal(t, "help to come", p.tight.help, helpPaydays)
}

func TestWhatElseEndsIt(t *testing.T) {
	for what, happen := range map[string]func(*Game, *Player){
		"a baby":    func(g *Game, p *Player) { g.landBaby(p) },
		"leaving":   func(g *Game, p *Player) { g.crossOver(p) },
		"a wedding": func(g *Game, p *Player) { p.Cash = 9_000; must(t, g.marry(p)) },
		"the car dying": func(g *Game, p *Player) {
			p.Car = &Car{Ticking: true}
			p.wheels = wheels{left: 1, dies: true}
			g.driveOn(p)
		},
		"a fresh start":    func(g *Game, p *Player) { p.Living += 5_000; p.refresh(); g.freshStartIfSunk(p) },
		"the third payday": func(g *Game, p *Player) { paydays(g, p, 3) },
	} {
		g, p := answeredAtHome(t, homeCar)
		p.Partner = &Partner{Name: "Sam", Status: partnerSeeing, Clues: make([]string, mostClues), character: character{is: map[string]bool{}}}
		happen(g, p)
		equal(t, what+" ends it", p.tight.inCar, false)
		equal(t, what+" is told", p.tight.news != "", true)
	}
}

func TestHobbiesWaitInTheCar(t *testing.T) {
	g, p := answeredAtHome(t, homeCar)
	p.Hobby = &Hobby{ID: "choir", Name: "Choir", Monthly: 15}
	p.refresh()
	paydays(g, p, 1)
	equal(t, "paydays", p.Hobby.Paydays, 0)
	equal(t, "nothing for the table to see", p.HobbyNews == "" && p.Hobby.Missed == 0, true)
	equal(t, "and they are told", strings.Contains(g.Mine(p.ID).Sleeping.News, "The choir will keep"), true)
	p.indoors()
	paydays(g, p, 1)
	equal(t, "paydays at home", p.Hobby.Paydays, 1)
}

func TestMoneyPutIntoSharesMakesNoMonthHard(t *testing.T) {
	g, p := hardUp(t)
	l := story(g, 20, 3)
	p.Cash = p.Finances.Expenses
	do(t, g, p, g.trading(p, "invest", l.ID, p.Cash/l.Price))
	equal(t, "hardly any cash", p.Cash < l.Price, true)
	equal(t, "asked", g.hardMonth(p), false)
}

func TestBotsAlwaysAskForHelp(t *testing.T) {
	g, p := hardUp(t)
	p.Bot = true
	g.hardTimes(p)
	do(t, g, p, g.BotAction(p.ID))
	equal(t, "help", p.tight.help, helpPaydays)
}
