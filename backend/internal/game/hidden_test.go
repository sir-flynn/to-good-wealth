package game

import (
	"slices"
	"strings"
	"testing"
)

const crime = "tax evasion, and it is a crime."

// hiding is somebody who has just put 180,000 of tax out of sight. The first is only deliberate, and the second is covered up too.
func hiding(t *testing.T, which int) (*Game, *Player) {
	t.Helper()
	g, p := advised(t, adviceHide, content().advice.Hides[which:])
	do(t, g, p, Action{Type: "answer", Option: adviceYes})
	equal(t, "the money is really there", p.Cash, 1_180_000)
	if text := g.state.Card.Tax.Outcome.Text; !strings.Contains(text, crime) || !strings.Contains(text, "tell the Ministry") {
		t.Fatalf("%q does not say what it is, or what can still be done", text)
	}
	return g, p
}

// roll puts a player at the start of their turn, where most things are done.
func beforeRoll(g *Game) { g.state.Phase, g.state.Card, g.state.Waiting = phaseRoll, nil, []string{} }

func TestOwningUpCostsLeastBeforeAnybodyAsks(t *testing.T) {
	for _, tc := range []struct {
		which, penalty, late, found int
	}{{0, 36_000, 63_000, 126_000}, {1, 54_000, 90_000, 180_000}} {
		g, p := hiding(t, tc.which)
		h := g.Mine(p.ID).Hidden
		equal(t, "the tax", h.Tax, 180_000)
		equal(t, "unasked", h.Penalty, tc.penalty)
		equal(t, "if it were found", h.Later, 180_000+tc.found)
		equal(t, "and it would be in public", h.Named, true)
		equal(t, "at a price", h.LaterPoints, 12)
		equal(t, "which telling it now does not have", h.Points, 0)
		p.Taxes.asking = true
		equal(t, "once asked", g.Mine(p.ID).Hidden.Penalty, tc.late)
		equal(t, "and in points", g.Mine(p.ID).Hidden.Points, 4)

		name, cash := p.Fame.Reputation, p.Cash
		do(t, g, p, Action{Type: "tellMinistry"})
		equal(t, "paid", p.Cash, cash-180_000-tc.late)
		equal(t, "and a little of their name", p.Fame.Reputation, name+toldLatePoints)
		equal(t, "as they were told", strings.HasSuffix(p.Taxes.News.Body, "Your reputation goes down by 4."), true)
		equal(t, "and everybody else", strings.Contains(snapshot(t, g), "come and see. Reputation -4."), true)
		equal(t, "over", g.Mine(p.ID).Hidden == nil, true)
		refused(t, g.Apply(p.ID, Action{Type: "tellMinistry"}))
	}
	g, p := hiding(t, 0)
	beforeRoll(g)
	name := p.Fame.Reputation
	do(t, g, p, Action{Type: "tellMinistry"})
	equal(t, "in time", p.Cash, 1_000_000-36_000)
	equal(t, "nobody thinks less of them", p.Fame.Reputation, name)
	equal(t, "and nothing says so", strings.Contains(p.Taxes.News.Body, "reputation"), false)
}

func TestTheMinistryAsksBeforeItLooks(t *testing.T) {
	g, p := hiding(t, 1)
	paydays := 0
	for ; !p.Taxes.asking; paydays++ {
		g.monthHidden(p)
	}
	equal(t, "nothing taken yet", p.Cash, 1_180_000)
	name := p.Fame.Reputation
	g.monthHidden(p)
	equal(t, "all of the tax again", p.Cash, 1_180_000-360_000)
	equal(t, "and their name, in public", p.Fame.Reputation, name+namedPoints)
	equal(t, "everybody is told", latest(t, g).Kind, saysTaxNamed)
	equal(t, "nothing is left to tell", p.hides(), false)

	g, p = hiding(t, 0)
	p.Taxes.secrets[0].tax, p.Taxes.asking = 50_000, true
	name = p.Fame.Reputation
	g.monthHidden(p)
	equal(t, "a small sum stays off the list", p.Fame.Reputation, name+foundPoints)
	equal(t, "seven tenths more", p.Cash, 1_180_000-85_000)
}

func TestNobodyElseLearnsWhatIsHidden(t *testing.T) {
	g, p := hiding(t, 0)
	before := snapshot(t, g)
	p.Taxes.asking = true
	equal(t, "nothing in the state moves when the Ministry asks", snapshot(t, g), before)
	other := after(g, p)
	equal(t, "nor is anybody else told", g.Mine(other.ID) == nil, true)
	refused(t, g.Apply(other.ID, Action{Type: "tellMinistry"}))
}

// The engine knows which schemes will fail and which answers will come out, so the list has to be the same whichever it is.
func TestWhatMayComeOutIsListedForItsOwnerWithoutAHint(t *testing.T) {
	g, p := hiding(t, 0)
	list := func(fails, comesOut bool) []Secret {
		p.Taxes.schemes = []taxScheme{{title: "Your own film", tax: 1, left: 3, fails: fails}}
		p.Fame.due, p.quiet = nil, []string{"Nine claims"}
		if comesOut {
			p.Fame.due = []owed{{-10, "Nine claims", "It came out."}}
		}
		return g.Mine(p.ID).Secrets
	}
	sound := list(false, false)
	equal(t, "the tax, the scheme and the answer", len(sound), 3)
	equal(t, "by their cards", sound[1], Secret{adviceScheme, "Your own film"})
	equal(t, "whatever will come of them", slices.Equal(sound, list(true, true)), true)
	equal(t, "nobody else has a list", g.Mine(after(g, p).ID) == nil, true)
	g.state.Closing = &Closing{Left: 1, Total: lapRounds, Why: closingCalled}
	g.finish()
	equal(t, "and there is nothing left once it is over", g.secretsOf(p) == nil, true)
}

func TestAnAnswerThatMayComeOutIsKeptOnTheList(t *testing.T) {
	g, p := hiding(t, 0)
	p.Taxes = nil
	for _, s := range content().publicity.Situations {
		for _, v := range s.Versions {
			for i, r := range v.Results {
				g.handTurn(p)
				p.quiet = nil
				g.question(p, s, v, nil)
				g.respond(p, i, mannerSorry, r, "")
				equal(t, s.Title, len(g.secretsOf(p)) == 1, r.Later != nil)
			}
		}
	}
}

func TestWhatIsStillHiddenComesOutAtTheEnd(t *testing.T) {
	g, p := hiding(t, 0)
	name := p.Fame.Reputation
	loose := g.tellSecrets(g.standings())
	equal(t, "one loose end", len(loose), 1)
	equal(t, "about it", loose[0].About, content().advice.Hides[0].Title)
	equal(t, "their name", p.Fame.Reputation, name+namedPoints)
	equal(t, "the money", p.Cash, 1_180_000-306_000)
	equal(t, "and no more to come", p.hides(), false)
}

func TestARematchForgetsWhatWasHidden(t *testing.T) {
	_, p := hiding(t, 0)
	again := freshPlayer(*p)
	equal(t, "no file", again.Taxes == nil, true)
	equal(t, "nothing to wait for", again.taxWait, 0)
}

func TestSomebodyWhoIsAwayOwnsUp(t *testing.T) {
	g, p := hiding(t, 0)
	beforeRoll(g)
	p.Connected, p.Missed = false, &Missed{Offers: []string{}, Turns: 1}
	equal(t, "not until they are asked", g.IdleAction(p.ID).Type, "roll")
	p.Taxes.asking = true
	must(t, g.PlayFor(p.ID))
	equal(t, "it is settled", p.hides(), false)
	equal(t, "and they are told", p.Missed.Tax, 180_000+63_000)
	equal(t, "then the dice", g.IdleAction(p.ID).Type, "roll")
}

func TestAnEnquiryMayFindMoreThanItCameFor(t *testing.T) {
	g, p := hiding(t, 0)
	p.post.kept = true
	g.enquire(p)
	equal(t, "it asks about the rest", g.Mine(p.ID).Hidden.Asking, true)
}

func TestABotSeldomEvades(t *testing.T) {
	t.Parallel()
	yes := map[string]int{}
	const tries = 600
	for try := range uint64(tries) {
		for _, style := range []string{styleProvocateur, styleBuilder} {
			g, p := advised(t, adviceHide, content().advice.Hides)
			g.rng = freshDice(try)
			p.Style = style
			if g.BotAction(p.ID).Option == adviceYes {
				yes[style]++
			}
		}
	}
	equal(t, "nobody else", yes[styleBuilder], 0)
	if percent := yes[styleProvocateur] * 100 / tries; percent < botCrooked-6 || percent > botCrooked+6 {
		t.Errorf("a provocateur evades %d%% of the time", percent)
	}
}

// Everything that somebody did on purpose says what it was, in one plain sentence.
func TestEvasionIsCalledWhatItIs(t *testing.T) {
	c := content().advice
	for _, line := range []string{c.Found.Body, c.Named, c.HiddenOpen} {
		if !strings.Contains(line, "tax evasion, which is a crime") {
			t.Errorf("%q does not say so", line)
		}
	}
	for _, o := range slices.Concat(c.Plans, c.Schemes, c.Hides) {
		for _, word := range []string{"evasion", "avoidance", "illegal", "crime"} {
			if strings.Contains(o.Body, word) {
				t.Errorf("%q gives itself away", o.Title)
			}
		}
	}
}
