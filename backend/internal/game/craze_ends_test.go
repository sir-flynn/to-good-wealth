package game

import "testing"

func TestFifteenMinutesThatNeverLasted(t *testing.T) {
	g := table(t, 2)
	p := famous(t, g, 2, 0, 2) // the energy company, which a refusal does not suit
	out := reply(t, g, 2)
	equal(t, "ended", p.Craze.Ended, crazeFaded)
	equal(t, "last word", out.Ending, p.Craze.story.Faded)
	comeRound(t, g, p)
	do(t, g, p, Action{Type: "roll", Dice: 1})
	if c := g.state.Card; c != nil && c.Kind == kindCraze {
		t.Fatal("there is no fourth card for something that faded")
	}
}

// lastLogged is the lasting record, for anybody who was away.
func lastLogged(g *Game) string { return g.state.Log[len(g.state.Log)-1].Text }

func TestTheLastCard(t *testing.T) {
	for rung := 1; rung <= 3; rung++ {
		today := content().craze.Ladder[rung]
		answers := 2
		if rung == 3 {
			answers = 3
		}
		for option := range answers {
			g := table(t, 2)
			p := famous(t, g, 3, rung, 0)
			equal(t, "answers", len(g.state.Card.Craze.Answers), answers)
			reply(t, g, option)
			switch option {
			case 0:
				equal(t, "ended", p.Craze.Ended, crazeKept)
				equal(t, "log", lastLogged(g), p.Name+" kept the Plain Bill.")
				h := p.Holdings[0]
				if h.Kind != kindBusiness || h.Name != "The Plain Bill" || h.Cashflow != today.Kept || h.Price != 40*today.Kept || h.Worth != h.Price || h.Mortgage != 0 || h.Stage != stageStartUp {
					t.Fatalf("kept: %+v", h)
				}
				equal(t, "cash", p.Cash, 5_000)
				equal(t, "passive", p.Finances.Passive, today.Kept)
				g.landCompany(p)
				equal(t, "the next company card is about it", g.state.Card.HoldingID, h.ID)
			case 1:
				equal(t, "ended", p.Craze.Ended, crazeSold)
				equal(t, "log", lastLogged(g), p.Name+" sold the Plain Bill for "+pounds(today.Sold)+".")
				equal(t, "cash", p.Cash, 5_000+today.Sold)
			case 2:
				equal(t, "ended", p.Craze.Ended, crazeGiven)
				equal(t, "log", lastLogged(g), p.Name+" gave the Plain Bill to everybody. Bills are halved from now on, and so is putting a letter right.")
				equal(t, "grant", p.Cash, 5_000+content().craze.Grant)
				if l := g.state.Legacy; l == nil || l.Worth != today.Sold || l.ByID != p.ID || l.By != p.Name || l.Name != "The Plain Bill" || !p.hasStamp(l.Name) {
					t.Fatalf("legacy: %+v", l)
				}
			}
		}
	}
}

func TestAfterABadOffer(t *testing.T) {
	quiet := func(t *testing.T) (*Game, *Player) {
		g := table(t, 2)
		p := famous(t, g, 2, 0, 0)
		reply(t, g, crazeSign)
		equal(t, "not faded", p.Craze.Ended, "")
		famous(t, g, 3, 0, 0)
		equal(t, "card", g.state.Card.Title, "The room has gone quiet")
		return g, p
	}
	g, p := quiet(t)
	was := p.Cash
	reply(t, g, 0)
	equal(t, "ended", p.Craze.Ended, crazeRight)
	equal(t, "log", lastLogged(g), p.Name+" put it right.")
	equal(t, "cash", p.Cash, was-2_000)
	if !p.hasStamp(stampAmends) || p.Craze.Mark != 0 {
		t.Fatalf("put right: %+v", p.Craze)
	}
	sendOut(p, 0)
	winDream(g, p)
	equal(t, "reputation", p.Fame.Reputation, startReputation)

	g, p = quiet(t)
	was = p.Cash
	reply(t, g, 1)
	equal(t, "ended", p.Craze.Ended, crazeSilent)
	equal(t, "log", lastLogged(g), p.Name+" is saying nothing.")
	equal(t, "cash", p.Cash, was)
	sendOut(p, 0)
	winDream(g, p)
	equal(t, "reputation", p.Fame.Reputation, startReputation-10)

	g, p = quiet(t)
	p.Cash = 1_999
	refused(t, g.Apply(p.ID, Action{Type: "answer", Option: 0}))
}

func TestSilenceStopsItAndNeverSpends(t *testing.T) {
	soldAt := func(rung int) string {
		return " sold the Plain Bill for " + pounds(content().craze.Ladder[rung].Sold) + "."
	}
	for _, c := range []struct {
		name                string
		step, rung, version int
		spoiled             bool
		ended               string
		paid                int
		logged              string
	}{
		{"on the first card", 0, 0, 0, false, crazeHome, 0, ""},
		{"at fifteen minutes on the last turn", 2, 0, 0, false, crazeHome, 0, ""},
		{"at thirty", 1, 1, 0, false, crazeSold, content().craze.Ladder[1].Sold, soldAt(1)},
		{"on the last card", 3, 3, 0, false, crazeSold, content().craze.Ladder[3].Sold, soldAt(3)},
		{"after a bad offer", 3, 1, 0, true, crazeSilent, 0, " is saying nothing."},
	} {
		t.Run(c.name, func(t *testing.T) {
			g := table(t, 2)
			p := current(g)
			g.becomeFamous(p)
			p.Craze.Spoiled = c.spoiled
			famous(t, g, c.step, c.rung, c.version)
			g.SetConnected(p.ID, false)
			must(t, g.PlayFor(p.ID))
			out := g.state.Card.Craze.Outcome
			if out == nil || out.Chosen != -1 || out.Text == "" {
				t.Fatalf("outcome: %+v", out)
			}
			equal(t, "ended", p.Craze.Ended, c.ended)
			if c.logged != "" {
				equal(t, "log", lastLogged(g), p.Name+c.logged)
			}
			equal(t, "cash", p.Cash, 5_000+c.paid)
			equal(t, "offers missed", len(p.Missed.Offers), 1)
			must(t, g.PlayFor(p.ID))
			if current(g) == p {
				t.Fatal("still waiting")
			}
		})
	}
}

func TestMissedTurnsAndAFreshStartPauseIt(t *testing.T) {
	g := table(t, 2)
	p := famous(t, g, 0, 0, 0)
	reply(t, g, 0)
	p.SkipTurns = turnsMissed
	comeRound(t, g, p)
	equal(t, "turns left", p.Craze.Left, 2)

	// A payday on the way that ruins them comes first.
	p.Pos, p.Cash, p.Tax = 7, 0, 50_000
	p.refresh()
	p.Holdings = []Holding{}
	do(t, g, p, Action{Type: "roll", Dice: 1})
	if g.state.LastRoll.FreshStart == nil || g.state.Card != nil && g.state.Card.Kind == kindCraze {
		t.Fatal("want a fresh start, and an ordinary landing")
	}
	equal(t, "turns left after it", p.Craze.Left, 2)
	p.Tax, p.SkipTurns = 0, 0
	p.refresh()
	g.beginTurn(g.indexOf(p.ID))
	do(t, g, p, Action{Type: "roll", Dice: 1})
	equal(t, "and then it goes on", g.state.Card.Kind, kindCraze)
}

func TestFameGoesOnInTheGoodLife(t *testing.T) {
	g := table(t, 2)
	p := famous(t, g, 0, 0, 0)
	reply(t, g, 0)
	sendOut(p, 10_000)
	comeRound(t, g, p)
	do(t, g, p, Action{Type: "roll", Dice: 2})
	equal(t, "card", g.state.Card.Craze.Step, 2)
	famous(t, g, 3, 1, 0)
	more := content().craze.Ladder[1].Kept * outerIncomeMultiple
	equal(t, "detail", g.state.Card.Craze.Answers[0].Detail, "Every payday brings "+pounds(more)+" more")
	reply(t, g, 0)
	equal(t, "payday", p.Finances.Cashflow, 100_000+more)
	h := p.Holdings[0]
	equal(t, "a business like any other", h.Kind, kindBusiness)
	equal(t, "worth five paydays", h.Worth, 5*more)
}

func TestADreamInReachComesBeforeFame(t *testing.T) {
	for _, c := range []struct {
		rung       int
		spoiled    bool
		ended      string
		paid       int
		reputation int
	}{
		{0, false, crazeHome, 0, 40}, {2, false, crazeSold, content().craze.Ladder[2].Sold, 40}, {1, true, crazeSilent, 0, 30},
	} {
		g := table(t, 2)
		p := current(g)
		g.becomeFamous(p)
		p.Craze.reach(c.rung)
		p.Craze.Spoiled = c.spoiled
		d := g.dream(p.DreamID)
		sendOut(p, d.Price)
		fillPassport(p, d.Stamps)
		p.Pos = (g.plotOf(p.DreamID) + outerSize - 1) % outerSize
		do(t, g, p, Action{Type: "roll", Dice: 2})
		equal(t, "card", g.state.Card.Kind, kindDream)
		equal(t, "still famous", p.Craze.Ended, "")
		do(t, g, p, Action{Type: "buy"})
		equal(t, "ended", p.Craze.Ended, c.ended)
		equal(t, "cash", p.Cash, c.paid)
		equal(t, "reputation", p.Fame.Reputation, c.reputation)
	}
}

func TestFameLeavesWithItsOwner(t *testing.T) {
	g := table(t, 3)
	p := current(g)
	g.craze.used, g.craze.struck = true, p.ID
	g.RemovePlayer(p.ID)
	for range 30 {
		must(t, g.PlayFor(g.Pending()[0]))
	}
	for _, other := range g.state.Players {
		if other.Craze != nil {
			t.Fatal("it moved to somebody else")
		}
	}

	g = table(t, 3)
	p = famous(t, g, 1, 1, 0)
	g.RemovePlayer(p.ID)
	if g.state.Card != nil || current(g) == p {
		t.Fatal("their card is still on the table")
	}
	checkInvariants(t, g)
}

func TestBotsPlayFameByTheWords(t *testing.T) {
	option := func(g *Game, p *Player) int { return g.BotAction(p.ID).Option }

	g := table(t, 2)
	p := famous(t, g, 0, 0, 0)
	p.Cash = crazeCash + botReserve(p)/2
	equal(t, "sets it up", option(g, p), 0)
	p.Cash--
	equal(t, "keeps its reserve", option(g, p), 1)

	famous(t, g, 1, 1, 0)
	right := 0
	for range 4_000 {
		switch option(g, p) {
		case 1:
			right++
		case 2:
			t.Fatal("a mistake should be the best paid of the rest")
		}
	}
	if right < 2_850 || right > 3_150 {
		t.Errorf("right %d times in 4,000, want about 3,000", right)
	}

	famous(t, g, 3, 3, 0)
	p.Cash = 0
	given := 0
	for range 3_000 {
		switch option(g, p) {
		case 2:
			given++
		case 0:
			t.Fatal("keeping it would not cover their expenses")
		}
	}
	if given < 880 || given > 1_120 {
		t.Errorf("given away %d times in 3,000, want about 1,000", given)
	}
	famous(t, g, 3, 1, 0)
	equal(t, "sells", option(g, p), 1)
	p.Cash = botBigDealCash
	equal(t, "keeps it with cash to spare", option(g, p), 0)

	p.Craze.Spoiled = true
	famous(t, g, 3, 1, 0)
	p.Cash = 2_000 + botReserve(p)
	equal(t, "puts it right", option(g, p), 0)
	p.Cash--
	equal(t, "cannot spare it", option(g, p), 1)
}
