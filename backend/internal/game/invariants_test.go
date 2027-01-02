package game

import (
	"cmp"
	"encoding/json"
	"fmt"
	"math/rand/v2"
	"slices"
	"strings"
	"sync"
	"testing"
)

func checkInvariants(t *testing.T, g *Game) {
	t.Helper()
	s := g.state
	if s.Players == nil || s.Waiting == nil || s.Log == nil || s.Dreams == nil || s.Companies == nil || s.Endings == nil || s.Scores == nil || s.Happenings == nil || s.Suits == nil || len(g.Public().Log) > maxLogEntries {
		t.Fatal("state has a nil or overlong list")
	}
	for _, p := range s.Players {
		own := slices.DeleteFunc(slices.Clone(g.Private(p.ID).Log), func(e LogEntry) bool { return e.Part == 0 })
		if len(own) > maxLogEntries {
			t.Fatalf("%s has %d lines that nobody else gets", p.Name, len(own))
		}
	}
	colours := map[string]bool{}
	checkRates(t, g)
	for _, p := range s.Players {
		checkPlayer(t, p)
		checkGoodLife(t, g, p)
		checkWorks(t, g, p)
		checkGifts(t, g, p)
		if colours[p.Colour] {
			t.Fatalf("two players share %s", p.Colour)
		}
		colours[p.Colour] = true
	}
	for _, space := range s.Outer {
		if owner := g.player(space.OwnerID); space.OwnerID != "" && (owner == nil || owner.Ring != ringOuter) {
			t.Fatalf("%s is owned by a ghost", space.Label)
		}
	}
	checkBoard(t, g)
	checkLegacy(t, g)
	checkCounting(t, g)
	checkCasino(t, g)
	checkEnding(t, g)
	checkRows(t, g)
	checkQuarters(t, g)
	checkLandmarks(t, g)
	checkBacking(t, g)
	if (s.Phase == phaseCard) != (len(s.Waiting) > 0) || (s.Phase == phaseCard && s.Card == nil) {
		t.Fatalf("phase %s with card %v and waiting %v", s.Phase, s.Card, s.Waiting)
	}
	for _, id := range g.Pending() {
		if g.player(id) == nil {
			t.Fatalf("waiting for %q, who is not here", id)
		}
	}
	if g.inPlay() && len(g.Pending()) == 0 {
		t.Fatal("nobody can move")
	}
}

// checkBoard makes sure six different dreams stand on the board, everyone's among them, and nothing is there twice.
func checkBoard(t *testing.T, g *Game) {
	t.Helper()
	seen, dreams := map[string]bool{}, 0
	for i, space := range g.state.Outer {
		id := space.DreamID
		switch space.Kind {
		case kindDream:
			dreams++
			if d := g.dream(id); d == nil || space.Label != d.Name || space.Price != cmp.Or(d.Now, d.Price) {
				t.Fatalf("space %d does not match its dream: %+v", i, space)
			}
		case kindVenture, kindVisit:
			id = space.Place.ID
			if (space.Place.Category == categoryHotel) != (space.Kind == kindVenture) || space.Label != space.Place.Name {
				t.Fatalf("space %d has the wrong place: %+v", i, space)
			}
		default:
			continue
		}
		if seen[id] {
			t.Fatalf("%q is on the board twice", id)
		}
		seen[id] = true
	}
	equal(t, "dreams on the board", dreams, maxPlayers)
	for _, p := range g.state.Players {
		if g.plotOf(p.DreamID) < 0 {
			t.Fatalf("%s is saving for %q, which is not on the board", p.ID, p.DreamID)
		}
	}
	want := len(content().dreams)
	if g.state.Phase != phaseLobby {
		want = maxPlayers
	}
	equal(t, "dreams sent", len(g.state.Dreams), want)
}

func checkPlayer(t *testing.T, p *Player) {
	t.Helper()
	if p.Loans == nil || p.Holdings == nil || p.Stamps == nil || p.CashMoves == nil || len(p.CashMoves) > maxCashMoves || p.Credit.Marks == nil {
		t.Fatalf("%s has a nil list", p.ID)
	}
	if p.Asleep && p.Connected {
		t.Fatalf("%s is in bed and at the table", p.ID)
	}
	if p.Cash < 0 || p.SkipTurns < 0 || p.BoostTurns < 0 || p.Children > maxChildren {
		t.Fatalf("impossible player: %+v", p)
	}
	if c := p.Credit; c.Score < minScore || c.Score > maxScore || c.Cooling < 0 || len(c.Marks) > maxMarks {
		t.Fatalf("%s has an impossible credit file: %+v", p.ID, c)
	}
	checkMortgages(t, p)
	before := p.Finances
	p.refresh()
	if before != p.Finances {
		t.Fatalf("%s has stale finances: %+v, want %+v", p.ID, before, p.Finances)
	}
	if pot := p.Pension; pot.Pot < 0 || pot.Pot > pensionFull || pot.Rate < 0 || pot.Rate > pensionMaxRate || (p.Finances.Pension > 0 && p.Finances.Cashflow < 0) {
		t.Fatalf("bad pension: %+v", pot)
	}
	for _, l := range p.Loans {
		if l.ID == dearLoanID && (l.Balance%loanStep != 0 || l.Balance > p.dearLimit() || l.Payment != l.Balance*dearPrice/loanStep) {
			t.Fatalf("bad dear loan: %+v", l)
		}
		if l.Balance <= 0 || (l.ID == bankLoanID && (l.Balance%loanStep != 0 || l.Payment != bankPayment(p, l.Balance, p.Rate))) {
			t.Fatalf("bad loan: %+v", l)
		}
	}
	for _, h := range p.Holdings {
		if h.Qty <= 0 || h.Mortgage < 0 {
			t.Fatalf("bad holding: %+v", h)
		}
	}
	checkPlots(t, p)
	checkDear(t, p)
	checkCover(t, p)
	checkCraze(t, p)
	checkTax(t, p)
	checkVAT(t, p)
	checkLetters(t, p)
	checkHonour(t, p)
	checkDinner(t, p)
	if f := p.Fame; f != nil && (f.Reputation < 0 || f.Reputation > topReputation || f.Past == nil || len(f.Past) > maxAppearances || p.Ring != ringOuter) {
		t.Fatalf("impossible public life: %+v", f)
	}
	if r := p.Residency; r != nil && (r.Months == nil || len(r.Months) >= residencyMonths || r.Spent != r.Cost*max(1, len(r.Months)) || r.Ended != "" || r.Lesson != "") {
		t.Fatalf("bad residency: %+v", r)
	}
	names := map[string]bool{}
	for _, stamp := range p.Stamps {
		if names[stamp.Name] {
			t.Fatalf("%s has two stamps for %s", p.ID, stamp.Name)
		}
		names[stamp.Name] = true
	}
}

func checkLetters(t *testing.T, p *Player) {
	t.Helper()
	b := p.letterbox
	if len(b.letters) > mostLetters || len(b.letters)+b.older != b.came {
		t.Fatalf("%s has %d letters and %d older ones, of %d", p.ID, len(b.letters), b.older, b.came)
	}
	for i, l := range b.letters {
		if l.No != b.older+i+1 || l.Round < 1 || l.Title == "" || l.Body == "" || strings.Contains(l.Body, "{") {
			t.Fatalf("%s has a bad letter: %+v", p.ID, l)
		}
	}
}

// randomAction mixes legal moves with nonsense: wrong types, wild numbers and other people's things.
func randomAction(rng *rand.Rand, g *Game, id string) Action {
	pick := func(options ...string) string { return options[rng.IntN(len(options))] }
	numbers := []int{0, 1, 2, 3, 5, 10, 1_000, 2_000, 10_000, -1, -1_000, 1<<63 - 1, -1 << 63}
	number := func() int { return numbers[rng.IntN(len(numbers))] }
	a := Action{
		Type: pick("roll", "choose", "buy", "sell", "borrow", "repay", "invest", "divest", "insure", "settle", "haggle", "check", "fix", "remortgage", "pension", "checkout", "giveUp", "goHome", "fly", "fly", "marry", "part", "answer", "done", "steal", "improve", "quickSale", "plead", "sue", "sue", "forgive", "gift", "quickSale", "vote", "carryOn", "bet", "lastChoice", "stopHere", "watched", "buyDream", "setAside", "sendReturn", "registerVat", "tellMinistry", "comeHome", "buildPart", "buildPart", "backQuarter", "answerHonour", "answerHonour", "answerInvitation", "answerDinner"),
		Dice: rng.IntN(5), Size: pick(sizeSmall, sizeBig, ""), Qty: number(), Amount: number(), Owed: number(),
		Option: rng.IntN(6) - 1, LoanID: pick(bankLoanID, dearLoanID, taxLoanID, "car", "card", "yacht"),
	}
	if a.Type == "gift" || a.Type == "receive" {
		a.ToID = g.state.Players[rng.IntN(len(g.state.Players))].ID
		a.Ref = pick("swan", "a yacht", "")
		if rng.IntN(3) == 0 {
			a.Option = slices.Index(giftKinds, giftSeat)
		}
		if gifts := g.player(id).Gifts; len(gifts) > 0 && rng.IntN(2) == 0 {
			a.Type, a.Ref = "receive", gifts[len(gifts)-1].ID
		}
		if to := g.player(a.ToID); a.Option == 0 && a.Type == "gift" && len(weekendsFor(g.player(id), to)) > 0 {
			a.Ref = weekendsFor(g.player(id), to)[0].ID
		}
	}
	if grounds := g.player(id).Grounds; len(grounds) > 0 && (a.Type == "sue" || a.Type == "forgive") {
		a.Ref = grounds[rng.IntN(len(grounds))].ID
	}
	if rng.IntN(400) == 0 { // or most games would end early
		a.Type = "callTime"
	}
	if a.Type == "buildPart" {
		a.Ref = pick(landmarkFerry, landmarkTram, landmarkLookout, landmarkWorkshop, "castle")
	}
	if g.lastQuestion() && rng.IntN(2) == 0 {
		a.Type = pick("backQuarter", "done")
	}
	if a.Type == "fly" {
		a.Option = rng.IntN(outerSize+4) - 2
	}
	if a.Type == "stopHere" && rng.IntN(20) > 0 {
		a.Type = "done"
	}
	if s := g.caseToAnswer(g.player(id)); s != nil && rng.IntN(2) == 0 {
		a.Type, a.Ref = "plead", s.ID
	}
	if a.Type == "borrow" && rng.IntN(2) == 0 {
		a = g.player(id).borrowing((1 + rng.IntN(12)) * loanStep)
	}
	if len(g.state.Companies) > 0 {
		l := g.state.Companies[rng.IntN(len(g.state.Companies))]
		a.CompanyID, a.Price, a.Held = l.ID, number(), number()
		if rng.IntN(4) > 0 { // as somebody would who had looked
			a.Price, a.Held = l.Price, g.player(id).sharesIn(l.ID)
		}
	}
	if c := g.state.Card; c != nil && c.asks() && rng.IntN(2) == 0 { // or most questions would never be answered
		a.Type = "answer"
	}
	if r := g.state.Row; r != nil && rng.IntN(4) > 0 {
		a.Ref = cmp.Or(a.Ref, r.ID)
	}
	if c := g.state.Card; c != nil && len(c.Offers) > 0 && rng.IntN(3) > 0 {
		a.Amount = c.Offers[rng.IntN(len(c.Offers))]
	}
	if c := g.state.Card; c != nil && c.Casino != nil && rng.IntN(3) > 0 {
		stakes := append([]int{c.Casino.Table}, c.Casino.Stakes...)
		a = Action{Type: pick("bet", "bet", "done"), Option: rng.IntN(5) - 1, Qty: rng.IntN(40) - 1, Amount: stakes[rng.IntN(len(stakes))]}
	}
	owner := g.state.Players[rng.IntN(len(g.state.Players))]
	if cover := owner.Insurance.Policies; len(cover) > 0 {
		a.PolicyID = cover[0].ID
	}
	if len(owner.Holdings) > 0 {
		a.HoldingID = owner.Holdings[rng.IntN(len(owner.Holdings))].ID
	}
	if offers := g.player(id).Remortgages; a.Type == "remortgage" && len(offers) > 0 {
		r := offers[rng.IntN(len(offers))]
		a.HoldingID = r.ID
		if len(r.Quotes) > 0 && rng.IntN(3) > 0 {
			a.Owed = r.Quotes[rng.IntN(len(r.Quotes))].Owed
		}
	}
	return a
}

func snapshot(t *testing.T, g *Game) string {
	t.Helper()
	raw, err := json.Marshal(g.state)
	must(t, err)
	return string(raw)
}

func TestRandomPlayKeepsTheRules(t *testing.T) {
	endings := sync.Map{}
	t.Cleanup(func() { // once every game is over
		for _, how := range []string{crazeHome, crazeFaded, crazeKept, crazeSold, crazeGiven, crazeRight, crazeSilent} {
			if _, seen := endings.Load(how); !seen && !t.Failed() {
				t.Errorf("no game ended somebody's fame with %q", how)
			}
		}
	})
	t.Cleanup(func() {
		for _, what := range []string{"grounds", "suits", "votes", "playing on", "row that came to anything"} {
			if _, seen := endings.Load(what); !seen && !t.Failed() {
				t.Errorf("no game had any %s", what)
			}
		}
	})
	for seed := range uint64(24) {
		t.Run(fmt.Sprintf("seed %d", seed), func(t *testing.T) {
			t.Parallel()
			rng := rand.New(rand.NewPCG(seed, 99))
			g := newBotGame(t, seed, 2+int(seed%5))
			must(t, g.Start("p0"))
			if seed%3 == 0 { // with people, who may call time and play on
				for _, p := range g.state.Players {
					p.Bot = false
				}
			}
			if seed%2 == 0 { // or most games would end with hardly anybody in The Good Life long enough to meet there
				for _, p := range g.state.Players {
					wellOff(p)
					g.crossOver(p)
					for i := range p.Holdings {
						p.Holdings[i].ID += "-" + p.ID
					}
				}
				g.takeStock(g.state.TurnID)
			}
			accepted, rejected := 0, 0
			for range 2_500 {
				if !g.inPlay() && !playsOn(g) {
					break
				}
				if seed%3 == 0 && rng.IntN(150) == 0 {
					p := g.state.Players[rng.IntN(len(g.state.Players))]
					if rng.IntN(4) > 0 || g.GoToBed(p.ID) != nil {
						g.SetConnected(p.ID, !p.Connected)
					}
				}
				strikeAgain(rng, g, &endings)
				id := g.state.Players[rng.IntN(len(g.state.Players))].ID
				if rng.IntN(4) > 0 {
					id = g.Pending()[0]
				}
				if rng.IntN(5) == 0 {
					id = g.Pending()[0]
					must(t, g.Apply(id, g.BotAction(id)))
					checkInvariants(t, g)
					continue
				}
				before := snapshot(t, g)
				if g.Apply(id, randomAction(rng, g, id)) == nil {
					accepted++
				} else if rejected++; snapshot(t, g) != before {
					t.Fatal("a refused move changed the game")
				}
				checkInvariants(t, g)
				checkCourt(t, g)
				if g.court.last > 0 {
					endings.Store("grounds", true)
				}
				if len(g.state.Suits) > 0 {
					endings.Store("suits", true)
				}
				if r := g.state.Row; r != nil && r.Came != nil {
					endings.Store("row that came to anything", true)
				}
				if g.state.Encore != nil {
					endings.Store("playing on", true)
				}
				if g.state.Call != nil {
					endings.Store("votes", true)
				}
				if len(g.state.Players) > 1 && rng.IntN(800) == 0 {
					g.RemovePlayer(g.state.Players[rng.IntN(len(g.state.Players))].ID)
					checkInvariants(t, g)
				}
			}
			if accepted == 0 || rejected == 0 {
				t.Fatalf("%d accepted and %d refused: not a useful mix", accepted, rejected)
			}
		})
	}
}

func TestIdlePlayersNeverBlockOrSpend(t *testing.T) {
	g := newBotGame(t, 5, 3)
	must(t, g.Start("p0"))
	g.craze.struck = "p0"
	began := map[string]bool{}
	for _, h := range g.player("p0").Holdings {
		began[h.ID] = true
	}
	for range 3_000 {
		if !g.inPlay() {
			return
		}
		id := g.Pending()[0]
		p := g.player(id)
		if p.Bot {
			must(t, g.Apply(id, g.BotAction(id)))
			continue
		}
		must(t, g.Apply(id, g.IdleAction(id)))
		if slices.ContainsFunc(p.Holdings, func(h Holding) bool { return !began[h.ID] }) || slices.ContainsFunc(p.Stamps, func(s Stamp) bool { return s.PlaceID == "" && s.Name != stampFamous }) {
			t.Fatal("an absent player spent by choice")
		}
	}
	t.Fatal("the bots never finished")
}

func TestSameSeedSameGame(t *testing.T) {
	a, b := playBots(t, 11, 4), playBots(t, 11, 4)
	equal(t, "turns", a.turnsPerPlayer, b.turnsPerPlayer)
	equal(t, "winner", a.winningTerms, b.winningTerms)
}
