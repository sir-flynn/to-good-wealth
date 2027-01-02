package game

import (
	"strings"
	"testing"
)

func hobbyLines() []string {
	var lines []string
	for _, h := range content().hobbies {
		lines = append(append(lines, h.Name, h.Called, h.At, h.Body, h.Gives, h.Stamp, h.KitLine, h.Later), h.Story...)
		if h.Gain != nil {
			lines = append(lines, h.Gain.Text)
		}
	}
	return append(lines, hobbyAnswers...)
}

// joined is somebody in The Grind on their own turn, who has just taken something up.
func joined(t *testing.T, id string, option int) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	p.takeJob(content().profession("Vet"))
	p.Cash = 20_000
	g.show(p, content().hobby(id).card())
	do(t, g, p, Action{Type: "answer", Option: option})
	g.state.Phase = phaseRoll
	return g, p
}

func paydays(g *Game, p *Player, n int) {
	for range n {
		g.innerPayday(p)
	}
}

func finished(t *testing.T, id string) (*Game, *Player) {
	t.Helper()
	g, p := joined(t, id, hobbyJoin)
	paydays(g, p, hobbyPaydays)
	return g, p
}

func TestEveryHobbyIsWhole(t *testing.T) {
	equal(t, "hobbies", len(content().hobbies), 10)
	for _, h := range content().hobbies {
		equal(t, h.ID+" has three parts to its story", len(h.Story), 3)
		if h.Join <= 0 || h.Monthly <= 0 || h.Kit <= 0 || !strings.Contains(h.Later, "{name}") && h.ID != "motorbike" {
			t.Errorf("%s is missing something", h.ID)
		}
		if h.Goodwill+h.Boost+h.Cash+h.Saves+h.Brings+h.Sells == 0 && h.Gain == nil {
			t.Errorf("%s gives nothing", h.ID)
		}
	}
}

func TestJoiningCostsWhatItSays(t *testing.T) {
	g, p := joined(t, "pottery", hobbyJoin)
	equal(t, "cash", p.Cash, 20_000-170)
	equal(t, "five paydays in all", g.state.Card.Hobby.All, 1_020)
	before := p.Finances.Expenses - 170
	equal(t, "expenses", p.Finances.Expenses, before+p.Hobby.Monthly)
	equal(t, "redundancy leaves it out", p.redundancyCost(), before)
	paydays(g, p, hobbyPaydays)
	equal(t, "spent", p.Hobby.Spent, 1_020)
}

func TestBuyingTheKitBuysOnlyTheKit(t *testing.T) {
	g, p := joined(t, "flying", hobbyKit)
	equal(t, "cash", p.Cash, 20_000-165-850)
	paydays(g, p, 3)
	if !strings.HasSuffix(p.HobbyNews, "The aeroplane had a headset.") {
		t.Errorf("the third payday should mention the kit, not %q", p.HobbyNews)
	}
	paydays(g, p, 2)
	equal(t, "learnt", len(p.Learnt), 1)
	cash := p.Cash
	do(t, g, p, Action{Type: "giveUp"})
	equal(t, "for the kit", p.Cash-cash, 850/3)
	equal(t, "in all", p.HobbyNews, "Flying lessons: £4,015 over 5 paydays. £850 of that was kit you could have borrowed until you knew. It sold for £283.")
}

func TestSayingNoOrNothingCostsNothing(t *testing.T) {
	g, p := joined(t, "choir", hobbyNo)
	equal(t, "cash", p.Cash, 20_000)
	equal(t, "hobby", p.Hobby == nil, true)
	g.show(p, content().hobby("bees").card())
	do(t, g, p, Action{Type: "done"})
	equal(t, "outcome", g.state.Card.Hobby.Outcome.Chosen, -1)
	equal(t, "hobby after silence", p.Hobby == nil, true)
}

func TestTheStoryComesAtTheFirstThirdAndFifthPaydays(t *testing.T) {
	g, p := joined(t, "choir", hobbyJoin)
	for i, want := range []string{"Maureen, who", "", "Maureen is away", "", "The concert"} {
		p.HobbyNews = ""
		paydays(g, p, 1)
		if (want == "") != (p.HobbyNews == "") || !strings.Contains(p.HobbyNews, want) {
			t.Errorf("payday %d said %q", i+1, p.HobbyNews)
		}
	}
	equal(t, "stamp", p.hasStamp("Sang in the choir"), true)
	equal(t, "done", p.Hobby.Done, true)
	do(t, g, p, Action{Type: "roll", Dice: 1})
	if strings.Contains(p.HobbyNews, "The concert") {
		t.Error("it should be told once")
	}
}

func TestAHobbyIsMissedBeforeAnythingIsBorrowed(t *testing.T) {
	g, p := joined(t, "flying", hobbyJoin)
	p.Living += p.Finances.Cashflow + 100 // so that there is less than nothing left
	p.refresh()
	p.Cash = 50
	paydays(g, p, 1)
	equal(t, "missed", p.Hobby.Missed, 1)
	equal(t, "paydays", p.Hobby.Paydays, 0)
	equal(t, "bank loan", p.loan(bankLoanID) == nil, true)
	equal(t, "turns to miss", p.SkipTurns, 0)
	equal(t, "still costs", p.hobbyBill(), 600)
}

func TestAFreshStartEndsAHobby(t *testing.T) {
	g, p := joined(t, "choir", hobbyKit)
	p.Living += 9_000
	p.refresh()
	p.Cash = 0
	g.freshStartIfSunk(p)
	equal(t, "hobby", p.Hobby == nil, true)
	equal(t, "in all", p.HobbyNews, "The choir: £100, and not one payday of it. £85 of that was kit you could have borrowed until you knew.")
}

func TestAHobbyCanHoldSomebodyBack(t *testing.T) {
	g, p := joined(t, "flying", hobbyJoin)
	p.Holdings = []Holding{{ID: "h", Kind: kindBusiness, Name: "A van", Qty: 1, Cashflow: p.Finances.Expenses - 100}}
	p.refresh()
	g.escapeIfFree(p)
	equal(t, "ring", p.Ring, ringInner)
	do(t, g, p, Action{Type: "giveUp"})
	g.escapeIfFree(p)
	equal(t, "ring without it", p.Ring, ringOuter)
}

func TestOnlyAFinishedHobbyComesToo(t *testing.T) {
	for _, c := range []struct {
		paydays int
		kept    bool
	}{{4, false}, {5, true}} {
		g, p := joined(t, "pottery", hobbyJoin)
		paydays(g, p, c.paydays)
		g.crossOver(p)
		equal(t, "kept", p.Hobby != nil, c.kept)
		equal(t, "a pot", p.knows(learntPot), c.kept)
		if c.kept {
			equal(t, "monthly", p.Hobby.Monthly, 0)
			equal(t, "in the finale", g.tales(p)[0].about, tellsHobby)
			refused(t, g.Apply(p.ID, Action{Type: "giveUp"}))
		}
	}
}

func TestFriendsHalveARedundancyOnce(t *testing.T) {
	g, p := finished(t, "choir")
	g.landRedundancy(p)
	equal(t, "turns", p.SkipTurns, 1)
	p.shaken = 0 // long after
	g.landRedundancy(p)
	equal(t, "turns the next time", p.SkipTurns, turnsMissed)

	g, p = finished(t, "choir")
	p.shaken = 1
	g.landRedundancy(p)
	equal(t, "soon after the last", p.SkipTurns, turnsMissedAgain)
	equal(t, "friends keep for another time", p.knows(learntFriends), true)
}

func TestWhatHobbiesGive(t *testing.T) {
	_, p := finished(t, "dramatics")
	equal(t, "goodwill", p.Goodwill, 1)
	_, p = finished(t, "swimming")
	equal(t, "dice to choose", p.BoostTurns, 1)

	g, p := joined(t, "allotment", hobbyJoin)
	paydays(g, p, 4)
	costs := p.Finances.Expenses
	paydays(g, p, 1)
	equal(t, "food", costs-p.Finances.Expenses, 30)

	g, p = joined(t, "bees", hobbyJoin)
	paydays(g, p, 4)
	before := p.Finances
	paydays(g, p, 1)
	equal(t, "honey", p.Finances.Income-before.Income, 45)
	equal(t, "honey opens no gate", p.Finances.Passive, before.Passive)
	p.Cash, p.Living = 0, p.Living+9_000
	p.refresh()
	g.monthOfHobby(p)
	equal(t, "bees that pay for themselves are not missed", p.Hobby.waits, false)
}

func TestGivingLeavesTheDiceSomebodyAlreadyHad(t *testing.T) {
	g, p := finished(t, "swimming")
	g.give(p)
	equal(t, "dice to choose", p.BoostTurns, 2)
}

func TestSalsaBringsSomebody(t *testing.T) {
	g, p := finished(t, "salsa")
	p.Partner = nil
	equal(t, "somebody comes", g.meet(p, 100), true)
	equal(t, "clues", len(g.state.Card.Partner.Clues), 6)
	equal(t, "once", p.knows(learntMeeting), false)

	g, p = joined(t, "salsa", hobbyJoin)
	p.Partner = &Partner{Name: "Sam", Status: partnerMarried, character: character{is: map[string]bool{}}}
	paydays(g, p, hobbyPaydays)
	equal(t, "for somebody married, dice to choose", p.BoostTurns, 1)
}

func TestAMotorbikeHalvesTheGarageOrSells(t *testing.T) {
	g, p := finished(t, "motorbike")
	due, _, _ := g.garageBill(p, 401)
	equal(t, "bill", due, 201)
	cash := p.Cash
	do(t, g, p, Action{Type: "giveUp"})
	equal(t, "sold", p.Cash-cash, 1_300)
	due, _, _ = g.garageBill(p, 401)
	equal(t, "bill afterwards", due, 401)
}

func TestAPractisedEyeMakesTheFirstSurveyFree(t *testing.T) {
	g, p := finished(t, "detecting")
	g.crossOver(p)
	g.offerBigDeal(p)
	cash := p.Cash
	do(t, g, p, Action{Type: "check"})
	equal(t, "cash", p.Cash, cash)
	g.offerBigDeal(p)
	equal(t, "the next one costs", g.state.Card.Approach.Fee > 0, true)
}

func TestAPotIsAPresentForNothing(t *testing.T) {
	g, p := finished(t, "pottery")
	g.crossOver(p)
	other := after(g, p)
	sendOut(other, 1_000_000)
	ownHotels(other, 1)
	price := func() int {
		for _, o := range g.giftOffers(p) {
			if o.Kind == giftGarden {
				return o.Cost
			}
		}
		t.Fatal("nothing for the garden")
		return 0
	}
	equal(t, "cost", price(), 0)
	cash := p.Cash
	do(t, g, p, Action{Type: "gift", ToID: other.ID, Option: 2, Ref: content().gifts.Ornaments[0].ID})
	equal(t, "cash", p.Cash, cash)
	p.kindness.again = 0
	equal(t, "the next", price(), gardenCost)
}

func TestWingsGoStraightToAVisitOnce(t *testing.T) {
	g, p := finished(t, "flying")
	refused(t, g.Apply(p.ID, Action{Type: "fly", Option: spaceOf(g.state.Outer, kindVisit)}))
	g.crossOver(p)
	refused(t, g.Apply(p.ID, Action{Type: "fly", Option: spaceOf(g.state.Outer, kindPayday)}))
	refused(t, g.Apply(p.ID, Action{Type: "fly", Option: outerSize}))
	last := 0
	for i, s := range g.state.Outer {
		if s.Kind == kindVisit {
			last = i
		}
	}
	cash := p.Cash
	do(t, g, p, Action{Type: "fly", Option: last})
	equal(t, "where", p.Pos, last)
	equal(t, "card", g.state.Card.Kind, kindVisit)
	equal(t, "no payday on the way", p.Cash, cash)
	g.state.Phase = phaseRoll
	refused(t, g.Apply(p.ID, Action{Type: "fly", Option: last}))
}

func TestNobodyFliesPastAProblem(t *testing.T) {
	g, p := dreamOwner(t, 2, "lake-cabin")
	visit := spaceOf(g.state.Outer, kindVisit)
	for i := range problemEvery {
		want := map[int]string{publicEvery - 1: kindPublicity, problemEvery - 1: kindProblem}[i]
		if want == "" {
			want = kindVisit
		}
		ready(g, p)
		p.Learnt = []Learnt{{Kind: learntWings}}
		do(t, g, p, Action{Type: "fly", Option: visit})
		equal(t, "landings", p.landings, i+1)
		equal(t, "card", g.state.Card.Kind, want)
	}
}

func TestHobbiesAreOfferedToThoseTheySuit(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	offers := 0
	for _, job := range []string{"Airline pilot", "Barista"} {
		p.takeJob(content().profession(job))
		p.Cash = 5_000
		for range 400 {
			p.hobbiesMet = nil
			if g.offerHobby(p) {
				offers++
				if id := g.state.Card.Hobby.ID; job == "Airline pilot" && id == "flying" || job == "Barista" && id == "motorbike" {
					t.Fatalf("%s was offered %s", job, id)
				}
			}
		}
	}
	if offers < 200 || offers > 440 {
		t.Errorf("%d of 800 were asked along", offers)
	}
	p.hobbiesMet = nil
	for range 400 {
		g.offerHobby(p)
	}
	equal(t, "most in a game", len(p.hobbiesMet), mostHobbies)
	equal(t, "never the same twice", p.hobbiesMet[0] != p.hobbiesMet[1], true)
	p.hobbiesMet, p.Cash = nil, 10
	for range 100 {
		equal(t, "nobody is asked to what they cannot join", g.offerHobby(p), false)
	}
}

func TestBotsKeepOnlyWhatPaysForItself(t *testing.T) {
	g, p := finished(t, "pottery")
	a, ok := g.botHobby(p)
	equal(t, "gives up", ok && a.Type == "giveUp", true)
	g, p = finished(t, "bees")
	_, ok = g.botHobby(p)
	equal(t, "gives up the bees", ok, false)
	equal(t, "joins the choir", botHobbyAnswer(p, content().hobby("choir").card().Hobby), hobbyJoin)
	p.Cash = 0
	equal(t, "with nothing in reserve", botHobbyAnswer(p, content().hobby("choir").card().Hobby), hobbyNo)

	g, p = finished(t, "flying")
	g.crossOver(p)
	p.Cash = 1_000_000
	a, ok = g.botHobby(p)
	equal(t, "flies", ok && a.Type == "fly", true)
	do(t, g, p, a)
}
