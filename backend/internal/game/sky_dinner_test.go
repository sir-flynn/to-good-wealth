package game

import (
	"fmt"
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

func dinnerLines() []string {
	c := content().dinner
	lines := append([]string{c.Declined, c.Lapsed, c.Missed}, c.Answers...)
	for _, t := range c.Tellings {
		lines = append(lines, t.Title, t.Body, t.Table.Title, t.Table.Body)
		for _, s := range t.Seats {
			lines = append(lines, s.Label, s.Text)
			if s.Kind == seatTalk {
				lines = append(lines, s.Otherwise)
			}
		}
	}
	return lines
}

// thriving is a table at which everybody may be asked to dinner, if the dice say so, from their second turn in The Good Life on.
func thriving(t *testing.T, players int) (*Game, *Player) {
	t.Helper()
	g := table(t, players)
	for _, p := range g.state.Players {
		sendOut(p, 1_000_000)
		p.Holdings = []Holding{{ID: "b-" + p.ID, Kind: kindBusiness, Class: "cafe", Name: "Cafes", Price: 5_000_000, Cashflow: 300_000, Qty: 1, Plot: at(0), Quarter: 1}}
		p.refresh()
		g.becomeKnown(p)
		p.Fame.Reputation = dinnerName
		g.nameThem(p)
	}
	g.GiveDinners(alwaysYes)
	g.dinners.tellings = 0
	return g, current(g)
}

// invited has an invitation waiting for whoever has the turn.
func invited(t *testing.T, players int) (*Game, *Player) {
	t.Helper()
	g, p := thriving(t, players)
	turnOf(g, p)
	turnOf(g, p)
	if p.dinner.invitation == nil {
		t.Fatal("there should be an invitation")
	}
	return g, p
}

// seated has accepted, and the table is open.
func seated(t *testing.T, players int) (*Game, *Player) {
	t.Helper()
	g, p := invited(t, players)
	do(t, g, p, Action{Type: "answerInvitation", Option: dinnerYes})
	return g, p
}

// seatOf is where the seat of this kind is at the table that is open.
func seatOf(p *Player, kind string) int {
	return slices.IndexFunc(content().dinner.Tellings[p.dinner.telling].Seats, func(s dinnerSeat) bool { return s.Kind == kind })
}

func TestTheWordsOfTheDinner(t *testing.T) {
	c := content().dinner
	equal(t, "answers", len(c.Answers), 2)
	equal(t, "tellings", len(c.Tellings), 4)
	orders := map[string]bool{}
	for _, telling := range c.Tellings {
		order := ""
		for _, kind := range []string{seatPay, seatTalk, seatListen} {
			if !slices.ContainsFunc(telling.Seats, func(s dinnerSeat) bool { return s.Kind == kind && (s.Otherwise != "") == (kind == seatTalk) }) {
				t.Errorf("%s has no seat to %s, or it says too much or too little", telling.Title, kind)
			}
		}
		for _, s := range telling.Seats {
			order += s.Kind
			for _, text := range []string{s.Text, s.Otherwise} {
				if n := len(strings.Fields(text)); n > 40 {
					t.Errorf("%d words are too many: %s", n, text)
				}
			}
		}
		orders[order] = true
		equal(t, "seats of "+telling.Title, len(telling.Seats), 3)
		for _, body := range []string{telling.Body, telling.Table.Body} {
			if n := len(strings.Fields(body)); n > 60 {
				t.Errorf("%d words are too many: %s", n, body)
			}
		}
	}
	equal(t, "each has an order of its own", len(orders), len(c.Tellings))
	for _, line := range dinnerLines() {
		if line == "" || strings.ContainsAny(line, "£%{0123456789") {
			t.Errorf("figures belong in fields: %q", line)
		}
	}
}

func TestSomebodyDoingWellIsAskedToDinner(t *testing.T) {
	g, p := thriving(t, 3)
	turnOf(g, p)
	equal(t, "on the first turn out there", p.dinner.invitation == nil, true)
	turnOf(g, p)
	twin, q := thriving(t, 3)
	twin.dinners = dinners{}
	turnOf(twin, q)
	turnOf(twin, q)
	news := g.Mine(p.ID).Dinner
	equal(t, "on the second", news != nil && news.Invitation != nil && news.Table == nil && news.Reply == nil, true)
	equal(t, "its id", news.Invitation.ID, fmt.Sprintf("dinner-%d", g.state.TurnNo))
	equal(t, "the table is as it would have been", snapshot(t, g), snapshot(t, twin))
	equal(t, "and no number is taken", g.lastID, twin.lastID)
	for range 3 {
		for _, other := range g.state.Players {
			turnOf(g, other)
			equal(t, "nobody else ever is", other == p || other.dinner.invitation == nil, true)
		}
	}
	news.Invitation.Answers[0] = "Mine now"
	equal(t, "what is sent is a copy", p.dinner.invitation.Answers[0], content().dinner.Answers[0])
}

func TestWhoIsNotAskedToDinner(t *testing.T) {
	for name, set := range map[string]func(*Game, *Player){
		"a bot":             func(_ *Game, p *Player) { p.Bot = true },
		"not well known":    func(_ *Game, p *Player) { p.Fame.Reputation = dinnerName - 1 },
		"not running much":  func(_ *Game, p *Player) { p.Holdings[0].Cashflow = dinnerPays - 1 },
		"in The Grind":      func(_ *Game, p *Player) { p.Ring = ringInner },
		"away":              func(g *Game, p *Player) { g.SetConnected(p.ID, false) },
		"in bed":            func(g *Game, p *Player) { must(t, g.GoToBed(p.ID)) },
		"played for":        func(g *Game, p *Player) { g.SetStill(p.ID, true) },
		"resting":           func(_ *Game, p *Player) { p.Resting = true },
		"on the last lap":   func(g *Game, _ *Player) { g.startClosing(closingCalled, "") },
		"playing on":        func(g *Game, _ *Player) { g.state.Encore = &Encore{} },
		"at a quiet table":  func(g *Game, _ *Player) { g.GiveDinners(alwaysNo) },
		"without any dice":  func(g *Game, _ *Player) { g.dinners = dinners{} },
		"after another did": func(g *Game, _ *Player) { g.dinners.over = true },
	} {
		g, p := thriving(t, 3)
		set(g, p)
		for range 4 {
			g.askToDinner(p)
		}
		if p.dinner.invitation != nil {
			t.Errorf("somebody was asked %s", name)
		}
	}
	g, p := thriving(t, 3)
	p.Fame.Reputation, p.Holdings[0].Cashflow = dinnerName, dinnerPays
	turnOf(g, p)
	turnOf(g, p)
	equal(t, "just well enough", p.dinner.invitation != nil, true)
}

func TestWhetherThereIsADinnerIsDrawnOnce(t *testing.T) {
	for _, people := range []int{1, 2} {
		for length, percent := range map[string]int{raceShort: 12, raceNormal: 28, raceLong: 20} {
			had, tries := 0, 3_000
			if percent == 28 {
				percent = []int{37, 27}[people-1]
			}
			rng := rand.New(rand.NewPCG(5, uint64(people)))
			g, p := thriving(t, 2)
			after(g, p).Bot = people == 1
			g.state.Race.Length = length
			for range tries {
				g.GiveDinners(rng)
				p.dinner = dinner{turns: dinnerTurns}
				for range 20 {
					g.askToDinner(p)
				}
				if p.dinner.invitation != nil {
					had++
				}
			}
			if got := had * 100 / tries; got < percent-4 || got > percent+4 {
				t.Errorf("%s, %d people: %d%% of games have one, want %d%%", length, people, got, percent)
			}
		}
	}
}

func TestDecliningDinnerIsNobodyElsesBusiness(t *testing.T) {
	g, p := invited(t, 3)
	before, last := snapshot(t, g), g.lastID
	refused(t, g.Apply(after(g, p).ID, Action{Type: "answerInvitation"}))
	for _, option := range []int{-1, 2} {
		refused(t, g.Apply(p.ID, Action{Type: "answerInvitation", Option: option}))
	}
	refused(t, g.Apply(p.ID, Action{Type: "answerDinner"}))
	do(t, g, p, Action{Type: "answerInvitation", Option: dinnerNo})
	equal(t, "nothing has changed", snapshot(t, g), before)
	equal(t, "no number is taken", g.lastID, last)
	equal(t, "they know that it was heard", *g.Mine(p.ID).Dinner.Reply, DinnerReply{ID: fmt.Sprintf("dinner-%d", g.state.TurnNo), Kind: replyDeclined, Text: content().dinner.Declined})
	for _, word := range []string{"dinner", "balcony", "regrets"} {
		if strings.Contains(toOthers(t, g, p), word) {
			t.Errorf("the others can read %q", word)
		}
	}
	refused(t, g.Apply(p.ID, Action{Type: "answerInvitation"}))
	turnOf(g, p)
	equal(t, "the reply goes", p.dinnerNews() == nil, true)
}

func TestAcceptingDinner(t *testing.T) {
	g, p := invited(t, 3)
	id, cash, lines := p.dinner.invitation.ID, p.Cash, len(g.state.Log)
	g.beginTurn(g.indexOf(after(g, p).ID)) // it takes no turn
	do(t, g, p, Action{Type: "answerInvitation", Option: dinnerYes})
	news := g.Mine(p.ID).Dinner
	equal(t, "a table and nothing else", news.Invitation == nil && news.Reply == nil && len(news.Table.Seats) == 3, true)
	equal(t, "the same evening", news.Table.ID, id)
	equal(t, "it costs nothing", p.Cash, cash)
	equal(t, "one line for all", len(g.state.Log), lines+1)
	equal(t, "which says", g.state.Log[lines].Text, p.Name+" has gone to dinner on the side of a skyscraper.")
	for i, s := range news.Table.Seats {
		equal(t, "what "+s.Label+" costs", s.Cost, map[bool]int{true: 8_000, false: 0}[i == seatOf(p, seatPay)])
	}
	refused(t, g.Apply(p.ID, Action{Type: "answerInvitation"})) // a second press takes no seat
	for _, other := range g.state.Players {
		if mine := g.Mine(other.ID); other != p && mine != nil && mine.Dinner != nil {
			t.Errorf("%s knows something: %+v", other.ID, mine.Dinner)
		}
	}
	if sent := toOthers(t, g, p); strings.Contains(sent, news.Table.Title) || strings.Contains(sent, news.Table.Seats[0].Label) {
		t.Error("the others can read what is asked at the table")
	}
}

func TestTheSeatsAtDinner(t *testing.T) {
	for name, tc := range map[string]struct {
		kind       string
		dice       *rand.Rand
		cash, name int
		said       string
	}{
		"the bill":         {seatPay, alwaysYes, -8_000, 1, " paid for dinner for ten, and it has got about. Reputation +1."},
		"a good idea":      {seatTalk, alwaysYes, 16_000, 0, ""},
		"a bore":           {seatTalk, alwaysNo, 0, -1, " talked business all through dinner, and it has got about. Reputation -1."},
		"somebody to hear": {seatListen, alwaysNo, 4_000, 0, ""},
	} {
		g, p := seated(t, 3)
		g.dinners.rng = tc.dice
		cash, lines, title := p.Cash, len(g.Public().Log), p.dinner.table.Title
		do(t, g, p, Action{Type: "answerDinner", Option: seatOf(p, tc.kind)})
		reply := g.Mine(p.ID).Dinner.Reply
		equal(t, name+": kind", reply.Kind, replyDined)
		equal(t, name+": cash", p.Cash-cash, tc.cash)
		equal(t, name+": name", p.repute()-dinnerName, tc.name)
		equal(t, name+": told of both", reply.Cash == tc.cash && reply.Name == tc.name && reply.Text != "", true)
		equal(t, name+": the table is gone", g.Mine(p.ID).Dinner.Table == nil, true)
		log := g.Public().Log
		if tc.said == "" {
			equal(t, name+": the others read nothing", len(log), lines)
			equal(t, name+": and they have a line", len(g.Private(p.ID).Log) > 0, true)
			equal(t, name+": nothing was said", len(p.Fame.Past), 0)
		} else {
			equal(t, name+": the others read", log[len(log)-1].Text, p.Name+tc.said)
			equal(t, name+": what was said", p.Fame.Past[0], Appearance{Turn: g.state.TurnNo, Title: title, Change: tc.name})
		}
		if tc.cash != 0 {
			equal(t, name+": why", p.CashMoves[len(p.CashMoves)-1].Why, title)
		}
		refused(t, g.Apply(p.ID, Action{Type: "answerDinner", Option: 0}))
		checkInvariants(t, g)
	}
}

func TestANameThatCannotGrowIsNotToldOf(t *testing.T) {
	g, p := seated(t, 2)
	p.Fame.Reputation = topReputation
	g.nameThem(p)
	lines := len(g.Public().Log)
	do(t, g, p, Action{Type: "answerDinner", Option: seatOf(p, seatPay)})
	equal(t, "nothing gained", p.dinner.reply.Name, 0)
	equal(t, "nothing said", len(g.Public().Log) == lines && len(p.Fame.Past) == 0, true)
}

func TestSmallPaydaysHaveSmallSums(t *testing.T) {
	d := dinner{scale: 40_000}
	equal(t, "never under a thousand", d.part(dinnerGain), 1_000)
	d.scale = 449_000
	equal(t, "rounded", d.part(dinnerGain), 4_000)
}

func TestTheBillTakesCash(t *testing.T) {
	g, p := seated(t, 2)
	pay := seatOf(p, seatPay)
	cost := p.dinner.table.Seats[pay].Cost
	p.Cash = cost - 1
	before := snapshot(t, g)
	refused(t, g.Apply(p.ID, Action{Type: "answerDinner", Option: pay}))
	for _, option := range []int{-1, 3} {
		refused(t, g.Apply(p.ID, Action{Type: "answerDinner", Option: option}))
	}
	equal(t, "nothing has changed", snapshot(t, g), before)
	for range 50 {
		a, ok := g.botDinner(p)
		equal(t, "nor does anybody playing for them try", ok && a.Option != pay, true)
	}
	p.Cash = cost
	do(t, g, p, Action{Type: "answerDinner", Option: pay})
	equal(t, "to the last pound", p.Cash, 0)
}

// Either question is there for the whole of the turn it came up on, and until they set off on a later one.
func TestDinnerDoesNotWaitForEver(t *testing.T) {
	c := content().dinner
	for kind, comes := range map[string]func(*testing.T, int) (*Game, *Player){replyLapsed: invited, replyMissed: seated} {
		for how, leave := range map[string]func(*Game, *Player){
			"rolling":    func(g *Game, p *Player) { do(t, g, p, Action{Type: "roll", Dice: 2}) },
			"played for": func(g *Game, p *Player) { must(t, g.PlayFor(p.ID)) },
			"flying": func(g *Game, p *Player) {
				p.Learnt = []Learnt{{Kind: learntWings}}
				do(t, g, p, Action{Type: "fly", Option: spaceOf(g.state.Outer, kindVisit)})
			},
		} {
			g, p := comes(t, 3)
			what := kind + ", " + how
			open := func() bool { return p.dinner.invitation != nil || p.dinner.table != nil }
			leave(g, p)
			equal(t, what+": still there on the same turn", open(), true)
			turnOf(g, after(g, p))
			equal(t, what+": and on the next player's", open(), true)
			turnOf(g, p)
			equal(t, what+": and as theirs begins", open() && p.dinner.reply == nil, true)
			lines := len(g.state.Log)
			g.missDinner(p)
			equal(t, what+": nothing is logged", len(g.state.Log), lines)
			g, p = comes(t, 3)
			turnOf(g, p)
			leave(g, p)
			equal(t, what+": gone on a later one", open(), false)
			reply := *p.dinner.reply
			equal(t, what+": kindly, and for nothing", reply, DinnerReply{ID: reply.ID, Kind: kind, Text: map[string]string{replyLapsed: c.Lapsed, replyMissed: c.Missed}[kind]})
			refused(t, g.Apply(p.ID, Action{Type: "answerInvitation"}))
			refused(t, g.Apply(p.ID, Action{Type: "answerDinner"}))
		}
	}
}

func TestDinnerOnTheLastLap(t *testing.T) {
	g, p := invited(t, 3)
	g.startClosing(closingCalled, "")
	do(t, g, p, Action{Type: "answerInvitation"})
	do(t, g, p, Action{Type: "answerDinner", Option: seatOf(p, seatListen)})
	equal(t, "there is still time for it", p.dinner.reply.Kind, replyDined)
}

func TestTheLastQuestionClosesTheTable(t *testing.T) {
	g, players := asked(t, func(g *Game, players []*Player) {
		players[0].dinner.invitation = &DinnerInvitation{ID: "dinner-1"}
		players[1].dinner.table = &DinnerTable{ID: "dinner-1", Seats: make([]DinnerSeat, 3)}
	}, 1_000_000, 1_000_000)
	for i, kind := range []string{replyLapsed, replyMissed} {
		p := players[i]
		equal(t, "closed", p.dinner.invitation == nil && p.dinner.table == nil && p.dinner.reply.Kind == kind, true)
		refused(t, g.Apply(p.ID, Action{Type: "answerInvitation"}))
		refused(t, g.Apply(p.ID, Action{Type: "answerDinner"}))
	}
	nobodySays(t, g)
	refused(t, g.Apply(players[0].ID, Action{Type: "answerInvitation"}))
}

func TestLeavingDinner(t *testing.T) {
	for _, comes := range []func(*testing.T, int) (*Game, *Player){invited, seated} {
		g, p := comes(t, 3)
		g.RemovePlayer(p.ID)
		checkInvariants(t, g)
		for range 3 {
			for _, other := range g.state.Players {
				turnOf(g, other)
				equal(t, "it passes to nobody else", other.dinnerNews() == nil, true)
			}
		}
	}
}

func TestARematchMayHaveADinnerOfItsOwn(t *testing.T) {
	g, p := invited(t, 2)
	told := g.dinners.tellings
	g.openLobby()
	equal(t, "nothing left over", g.Mine(p.ID) == nil, true)
	everybodyReady(t, g)
	must(t, g.Start(g.state.HostID))
	equal(t, "drawn afresh", g.dinners.drawn || g.dinners.over, false)
	equal(t, "and in other words", g.dinners.tellings, told)
}

func TestBotsPlayTheEveningForPeople(t *testing.T) {
	g, p := invited(t, 2)
	g.GiveDinners(dinnerDice(1))
	declined, seats := 0, map[int]int{}
	for range 2_000 {
		a, ok := g.botDinner(p)
		equal(t, "an answer", ok && a.Type == "answerInvitation", true)
		declined += a.Option
	}
	do(t, g, p, Action{Type: "answerInvitation"})
	for range 3_000 {
		a, _ := g.botDinner(p)
		seats[a.Option]++
	}
	if declined < 140 || declined > 260 || min(seats[0], seats[1], seats[2]) < 900 {
		t.Errorf("%d declined, and they sat at %v", declined, seats)
	}
}

// Played with the evening and everybody declining, a whole game is the same as without it, card by card, roll by roll and number by number.
func TestDecliningChangesNoOtherCardOrRoll(t *testing.T) {
	invitations := 0
	for seed := range uint64(40) {
		play := func(with bool) (states []string) {
			g := newBotGame(t, seed, 4)
			g.dinners = dinners{}
			if with {
				g.GiveDinners(alwaysYes)
			}
			must(t, g.Start("p0"))
			for g.inPlay() && g.state.TurnNo < 4*simTurnsPerPlayer {
				for _, p := range g.state.Players {
					if p.dinner.invitation != nil {
						invitations++
						do(t, g, p, Action{Type: "answerInvitation", Option: dinnerNo})
					}
				}
				id := g.Pending()[0]
				must(t, g.Apply(id, g.BotAction(id)))
				line := fmt.Sprintf("%d %s %s %d", g.state.TurnNo, g.state.Phase, g.state.TurnID, g.lastID)
				if c := g.state.Card; c != nil {
					line += fmt.Sprintf(" %s %s %s %s %d", c.ID, c.Kind, c.Title, c.Body, c.Cost)
				}
				if r := g.state.LastRoll; r != nil {
					line += fmt.Sprint(r.Dice, r.To)
				}
				for _, p := range g.state.Players {
					line += fmt.Sprintf(" %s %d/%d", p.Name, p.Cash, p.repute())
				}
				states = append(states, line)
			}
			return append(states, snapshot(t, g))
		}
		with, without := play(true), play(false)
		if at := firstApart(with, without); at >= 0 {
			t.Fatalf("seed %d: move %d is\n%s\nand would have been\n%s", seed, at, with[at], without[at])
		}
	}
	if invitations < 10 {
		t.Fatalf("%d invitations are too few to tell", invitations)
	}
}

// In whole games the others are sent nothing of an evening but its lines in the log.
func TestTheOthersReadOnlyTheLinesOfADinner(t *testing.T) {
	evenings := 0
	for seed := range uint64(30) {
		playBotsWith(t, seed, 3, func(g *Game) {
			if g.state.TurnNo == 1 && !g.dinners.drawn {
				g.dinners.rng, g.dinners.drawn = dinnerDice(seed), true // so that every game has one
			}
			for _, p := range g.state.Players {
				news := p.dinnerNews()
				if news == nil {
					continue
				}
				evenings++
				sent := toOthers(t, g, p)
				for _, line := range dinnerLines() {
					if len(line) > len("Decline") && strings.Contains(sent, line) {
						t.Fatalf("seed %d: the others can read %q", seed, line)
					}
				}
				if strings.Contains(sent, "\"dinner") {
					t.Fatalf("seed %d: the others are sent the evening itself", seed)
				}
			}
		})
	}
	if evenings == 0 {
		t.Fatal("nobody was ever asked")
	}
}

// checkDinner is part of checkInvariants.
func checkDinner(t *testing.T, p *Player) {
	t.Helper()
	d := p.dinner
	if d.invitation != nil && (d.table != nil || d.reply != nil) || d.table != nil && (d.reply != nil || len(d.table.Seats) != 3) {
		t.Fatalf("%s is at two dinners at once: %+v", p.Name, d)
	}
	if p.Bot && p.dinnerNews() != nil {
		t.Fatalf("%s is a bot, and was asked to dinner", p.Name)
	}
}
