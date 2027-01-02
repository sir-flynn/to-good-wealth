package game

import (
	"encoding/json"
	"math"
	"slices"
	"strings"
	"testing"
)

func approachLines() []string {
	c := content().approach
	var lines []string
	for _, v := range c.Ventures {
		lines = append(lines, v.Title, v.Body)
	}
	for _, clue := range c.Clues {
		lines = append(lines, clue.Plain...)
		for _, o := range clue.Odd {
			lines = append(lines, o.Text, o.Scam, o.Honest)
		}
	}
	for _, f := range c.Checks {
		lines = append(lines, f.Title, f.Body, f.Wrong)
	}
	for _, e := range c.Endings {
		lines = append(lines, e.Title, e.Body)
	}
	return lines
}

// offered puts a stranger's offer in front of the current player: 1,000 to put in and 60 for a check, whatever the truth.
func offered(t *testing.T, kind string, back int) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	card, truth := g.newApproach(p)
	card.Cost, card.Approach.Fee = 1_000, 60
	truth.kind, truth.back = kind, back
	g.truth = truth
	g.show(p, card)
	return g, p
}

func TestSayingYesToAStranger(t *testing.T) {
	for kind, back := range map[string]int{approachScam: 0, approachPaid: 1_500, approachFlop: 500} {
		g, p := offered(t, kind, back)
		refused(t, g.Apply(p.ID, Action{Type: "buy", Qty: 2}))
		do(t, g, p, Action{Type: "buy"})
		equal(t, "cash", p.Cash, 4_000+back)
		equal(t, "kind", g.state.Card.Approach.Reveal.Kind, kind)
		refused(t, g.Apply(p.ID, Action{Type: "buy"}))
		refused(t, g.Apply(p.ID, Action{Type: "check"}))
		do(t, g, p, Action{Type: "done"})
		equal(t, "next turn", g.state.TurnID != p.ID && g.state.Phase == phaseRoll, true)
	}
}

func TestTurningAStrangerDown(t *testing.T) {
	g, p := offered(t, approachPaid, 1_500)
	do(t, g, p, Action{Type: "done"})
	equal(t, "still theirs to read", g.state.TurnID, p.ID)
	equal(t, "back", g.state.Card.Approach.Reveal.Back, 1_500)
	refused(t, g.Apply(p.ID, Action{Type: "buy"}))
	equal(t, "cash", p.Cash, 5_000)
	do(t, g, p, Action{Type: "done"})
	equal(t, "next turn", g.state.TurnID != p.ID, true)
}

func TestHavingAnOfferChecked(t *testing.T) {
	g, p := offered(t, approachScam, 0)
	refused(t, g.Apply(after(g, p).ID, Action{Type: "check"}))
	p.Cash = 59
	refused(t, g.Apply(p.ID, Action{Type: "check"}))
	p.Cash = 5_000
	do(t, g, p, Action{Type: "check"})
	equal(t, "cash", p.Cash, 4_940)
	equal(t, "found something", g.state.Card.Approach.Check != nil && g.state.Card.Approach.Reveal == nil, true)
	refused(t, g.Apply(p.ID, Action{Type: "check"}))
	do(t, g, p, Action{Type: "done"})
	equal(t, "cash", p.Cash, 4_940)
}

func TestNothingToCheck(t *testing.T) {
	g := table(t, 2)
	refused(t, g.Apply(current(g).ID, Action{Type: "check"}))
	g.show(current(g), momentCard(kindPayday, "payday"))
	refused(t, g.Apply(current(g).ID, Action{Type: "check"}))
}

func TestStrangersOnlyReplaceABuyerNobodyCanSellTo(t *testing.T) {
	g := table(t, 2)
	p, buyer := current(g), Card{Kind: kindMarket, Class: "flat", Mult: 120}
	came := 0
	for range 1_000 {
		if g.approached(p, buyer) {
			came++
		}
	}
	if came < 550 || came > 650 {
		t.Errorf("a stranger came %d times in 1,000, want about 600", came)
	}
	after(g, p).Holdings = []Holding{{ID: "flat", Kind: kindProperty, Class: "flat", Qty: 1}}
	for range 100 {
		equal(t, "stranger", g.approached(p, buyer), false)
	}
}

func TestLeavingWithAnOfferOnTheTable(t *testing.T) {
	g, p := offered(t, approachScam, 0)
	g.RemovePlayer(p.ID)
	equal(t, "phase", g.state.Phase, phaseRoll)
	checkInvariants(t, g)
}

// The same offer must look the same on the wire whichever it is, apart from the clues a player is meant to weigh up.
func TestAScamLooksLikeAnythingElse(t *testing.T) {
	seen := []string{}
	for _, kind := range []string{approachScam, approachPaid, approachFlop} {
		g, p := offered(t, kind, 0)
		do(t, g, p, Action{Type: "borrow", Amount: 1_000})
		wire := snapshot(t, g)
		if strings.Contains(wire, "reveal") || strings.Contains(wire, "scam") {
			t.Fatal("clients can see what the offer is")
		}
		seen = append(seen, wire)
	}
	equal(t, "versions of the state", len(slices.Compact(seen)), 1)
}

// Neither the venture, the figures nor the words of any one clue may give the answer away.
func TestNothingGivesAScamAway(t *testing.T) {
	g := table(t, 2)
	const offers = 40_000
	type count struct{ scams, all int }
	by := map[string]*count{}
	tally := func(key string, scam bool) {
		if by[key] == nil {
			by[key] = &count{}
		}
		by[key].all++
		if scam {
			by[key].scams++
		}
	}
	var pays, stakes [2]float64
	for range offers {
		card, truth := g.newApproach(current(g))
		scam, i := truth.kind == approachScam, 0
		if scam {
			i = 1
		}
		stakes[i] += float64(card.Cost)
		tally("venture "+card.Title, scam)
		tally("stake "+pounds(card.Cost), scam)
		tally("fee "+pounds(card.Approach.Fee), scam)
		equal(t, "signs a bot can see", card.Approach.warnings(), len(truth.signs))
		if len(truth.signs) == 0 {
			pays[i] += float64(card.Approach.Pays) / float64(card.Cost) / offers
		}
		for _, clue := range card.Approach.Clues {
			tally("clue "+clue.Text, scam)
		}
	}
	for key, n := range by {
		rate := float64(n.scams) / float64(n.all)
		low, high := 0.45, 0.55
		if strings.HasPrefix(key, "clue ") {
			low, high = 0.3, 0.75 // clues lean, but none settles it
		}
		if n.all > 1_000 && (rate < low || rate > high) {
			t.Errorf("%s: %.0f%% of %d were scams", key, rate*100, n.all)
		}
	}
	if math.Abs(stakes[0]/stakes[1]-1) > 0.05 {
		t.Errorf("genuine offers asked for %.0f in all and scams for %.0f", stakes[0], stakes[1])
	}
}

// Reading the clues, and paying for a check when they are mixed, has to beat every rule of thumb without being certain.
func TestCheckingPays(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Cash = 1_000_000
	const offers = 60_000
	never := func(int) bool { return false }
	always := func(int) bool { return true }
	upTo := func(n int) func(int) bool { return func(signs int) bool { return signs <= n } }
	policies := []struct {
		name       string
		yes, check func(signs int) bool
	}{
		{"refuse everything", never, never},
		{"accept everything", always, never},
		{"check everything", never, always},
		{"read the clues, never check", upTo(1), never},
		{"read the clues and check when unsure", upTo(botTrustsSigns), upTo(botChecksSigns)},
	}
	gains, caught, cost := make([]float64, len(policies)), 0, 0.0
	polished, scams, oddButHonest, honest := 0, 0, 0, 0
	for range offers {
		card, truth := g.newApproach(p)
		signs, stake := len(truth.signs), float64(card.Cost)
		if truth.kind == approachScam {
			scams++
			if signs <= 1 {
				polished++
			}
		} else if honest++; signs >= 1 {
			oddButHonest++
		}
		found, _ := g.lookInto(truth)
		profit := (float64(truth.back) - stake) / stake
		for i, policy := range policies {
			accept := policy.yes(signs)
			if !accept && policy.check(signs) {
				gains[i] -= float64(card.Approach.Fee) / stake
				accept = found.Clean
			}
			if accept {
				gains[i] += profit
				if truth.kind == approachScam && i == len(policies)-1 {
					caught++
				}
			}
		}
		cost += stake
	}
	t.Logf("average stake %s of a 3,000 salary; %d%% of scams showed one sign or none, %d%% of genuine offers showed at least one",
		pounds(int(cost/offers)), polished*100/scams, oddButHonest*100/honest)
	for i, policy := range policies {
		gains[i] /= offers
		t.Logf("%-38s %+.1f%% of the stake per offer", policy.name, gains[i]*100)
	}
	t.Logf("the best policy was still caught by %d%% of scams", caught*100/scams)
	best := gains[len(gains)-1]
	for i, gain := range gains[:len(gains)-1] {
		if best < gain+0.02 {
			t.Errorf("%s returned %.3f, and judgement only %.3f", policies[i].name, gain, best)
		}
	}
	if gains[1] >= 0 || best > 0.3 || caught == 0 {
		t.Errorf("accepting everything returned %.3f, judgement %.3f, caught %d times", gains[1], best, caught)
	}
}

func TestApproachContentIsComplete(t *testing.T) {
	c := content().approach
	equal(t, "clues", len(c.Clues), 5)
	for _, clue := range c.Clues {
		if len(clue.Plain) < 2 || len(clue.Odd) < 2 {
			t.Errorf("%s needs more ways to say it", clue.Key)
		}
		for _, o := range clue.Odd {
			if o.Scam == "" || o.Honest == "" || slices.Contains(clue.Plain, o.Text) {
				t.Errorf("%q is incomplete", o.Text)
			}
		}
	}
	for _, kind := range []string{approachScam, approachPaid, approachFlop} {
		if !slices.ContainsFunc(c.Endings, func(e ending) bool { return e.Kind == kind }) {
			t.Errorf("no ending for %s", kind)
		}
	}
	raw, err := json.Marshal(Card{Kind: kindApproach, Approach: &Approach{Clues: []Clue{}}})
	must(t, err)
	if strings.Contains(string(raw), "null") {
		t.Error("an empty offer has a null in it")
	}
}

// An offer should be an occasional event in The Grind, not a habit.
func TestStrangersComeNowAndThen(t *testing.T) {
	t.Parallel()
	const games, players = 100, 4
	offers, turns := 0, 0
	for seed := range uint64(games) {
		g := newBotGame(t, seed, players)
		must(t, g.Start("p0"))
		last, turn := "", 0
		for g.inPlay() && g.state.TurnNo < players*simTurnsPerPlayer {
			if g.state.TurnNo != turn && current(g).Ring == ringInner {
				turns++
			}
			turn = g.state.TurnNo
			if card := g.state.Card; card != nil && card.ID != last && card.Kind == kindApproach {
				last = card.ID
				offers++
			}
			id := g.Pending()[0]
			must(t, g.Apply(id, g.BotAction(id)))
		}
	}
	t.Logf("%.1f offers a game of %d players, one for every %d turns in The Grind", float64(offers)/games, players, turns/offers)
	if every := turns / offers; every < 12 || every > 40 {
		t.Errorf("an offer comes once in %d turns", every)
	}
}
