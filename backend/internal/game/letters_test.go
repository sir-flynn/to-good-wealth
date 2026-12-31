package game

import (
	"slices"
	"strings"
	"testing"
)

func TestLettersMakeSense(t *testing.T) {
	var from []string
	titles := map[string]bool{}
	for _, l := range content().letters.Letters {
		if from = append(from, l.Group); titles[l.Title] {
			t.Errorf("%s comes twice", l.Title)
		}
		titles[l.Title] = true
		for _, v := range []letterVersion{l.Real, l.Empty} {
			if l.Title == "" || v.Body == "" || v.Right == "" || v.Leave == "" {
				t.Errorf("the letter from %s is incomplete", l.Group)
			}
			if n := len(strings.Fields(v.Body)); n > 40 {
				t.Errorf("%d words is too long: %s", n, v.Body)
			}
		}
	}
	// Two from each, so that the second player to hear from a group is not told what the first was.
	if want := []string{groupTenants, groupTenants, groupStaff, groupStaff, groupSavers, groupSavers, groupMoney, groupMoney, groupFamily, groupFamily}; !slices.Equal(from, want) {
		t.Errorf("letters from %v", from)
	}
}

func TestWhatBecomesOfALetter(t *testing.T) {
	for _, tc := range []struct {
		name           string
		real           bool
		option         int
		paid, sizeThen int
		left, settled  bool
		because        string
	}{
		{"true, put right", true, answerRight, 70_000, 0, false, true, "That is settled for good. After your dream it would have cost £350,000."},
		{"true, left", true, answerLeave, 0, 3, true, false, "It will be first in line after your dream, and one size bigger."},
		{"empty, paid", false, answerRight, 70_000, 0, false, true, "There was nothing in it. A second look would have saved you £70,000."},
		{"empty, left", false, answerLeave, 0, 0, false, true, "There was nothing in it, and it is closed."},
	} {
		t.Run(tc.name, func(t *testing.T) {
			g := table(t, 2)
			p := current(g)
			writeFrom(t, g, p, groupTenants, tc.real)
			equal(t, "a fifth of the price", g.state.Card.Publicity.Costs[answerRight], 70_000)
			do(t, g, p, Action{Type: "answer", Option: tc.option})
			out := g.state.Card.Publicity.Outcome
			equal(t, "paid", out.Paid, tc.paid)
			equal(t, "cash", p.Cash, 1_000_000-tc.paid)
			equal(t, "because", out.Because, tc.because)
			r := find(p.Relying, groupTenants)
			equal(t, "size", r.Size, tc.sizeThen)
			equal(t, "left", r.Left, tc.left)
			equal(t, "settled", r.Settled, tc.settled)
			equal(t, "first in line", p.Next.Group == groupTenants, tc.left)
			refused(t, g.Apply(p.ID, Action{Type: "answer", Option: answerRight}))
			do(t, g, p, Action{Type: "done"})
			equal(t, "turn passes", g.state.TurnID != p.ID, true)
		})
	}
}

func TestALetterFromTheBiggestSize(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	writeFrom(t, g, p, groupTenants, true)
	p.deeds.homes = 5
	for g.letter.from.Size != biggestSize || !g.letter.real {
		delete(p.letters, groupTenants)
		g.post(p)
	}
	do(t, g, p, Action{Type: "answer", Option: answerLeave})
	equal(t, "it cannot grow", g.state.Card.Publicity.Outcome.Because, "It will be first in line after your dream.")
	equal(t, "size", find(p.Relying, groupTenants).Size, biggestSize)
}

func TestALetterNobodyAnswersIsLeft(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	writeFrom(t, g, p, groupStaff, true)
	do(t, g, p, g.IdleAction(p.ID))
	equal(t, "left", p.letters[groupStaff], letterLeft)
	equal(t, "nothing spent", p.Cash, 1_000_000)
	equal(t, "still theirs to read", g.state.TurnID, p.ID)
	do(t, g, p, g.IdleAction(p.ID))
	equal(t, "turn passes", g.state.TurnID != p.ID, true)
}

func TestALetterThatCannotBePaidFor(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	writeFrom(t, g, p, groupStaff, true)
	p.Cash = 69_999
	refused(t, g.Apply(p.ID, Action{Type: "answer", Option: answerRight}))
	refused(t, g.Apply(p.ID, Action{Type: "answer", Option: 2}))
	do(t, g, p, Action{Type: "answer", Option: answerLeave})
}

func TestWhoWritesFirst(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	sendOut(p, 1_000_000)
	answerable(p)
	p.deeds.bells, p.deeds.homes = 2, 1
	want := []string{groupSavers, groupStaff, groupMoney, groupFamily, groupTenants}
	for _, group := range want {
		p.Pos = spaceOf(g.state.Outer, kindSetback)
		g.landOuter(p, 0)
		equal(t, "a letter", g.state.Card.Kind, kindLetter)
		equal(t, "from", g.state.Card.Publicity.Problem.Group, group)
		g.reply(p, answerRight)
	}
	p.taxWait, p.casinoWait = 1, 1 // so that neither tax nor an evening out is among them
	g.landOuter(p, 0)
	equal(t, "then none, and their affairs instead", g.state.Card.Sayso, true)
	equal(t, "which is no letter", g.state.Card.unanswered(), false)
	p.Pos = slices.IndexFunc(g.state.Outer, func(s Space) bool { return s.Kind == kindDream && s.DreamID != p.DreamID })
	g.landOuter(p, 0)
	equal(t, "and the same at somebody else's dream", g.state.Card.Sayso, true)
}

func TestLettersAlsoComeAtOtherPeoplesDreams(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	sendOut(p, 0)
	answerable(p)
	p.Pos = slices.IndexFunc(g.state.Outer, func(s Space) bool { return s.Kind == kindDream && s.DreamID != p.DreamID })
	g.landOuter(p, 0)
	equal(t, "a letter", g.state.Card.Kind, kindLetter)
	p.Pos = g.plotOf(p.DreamID)
	g.landOuter(p, 0)
	equal(t, "but not at their own", g.state.Card.Kind, kindDream)
}

func TestALetterKeepsItsSecret(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	for _, l := range content().letters.Letters {
		for real, words := range map[bool]letterVersion{true: l.Real, false: l.Empty} {
			for writeFrom(t, g, p, l.Group, real); g.state.Card.Title != l.Title; {
				writeFrom(t, g, p, l.Group, real)
			}
			raw := snapshot(t, g)
			for _, hidden := range []string{words.Right, words.Leave, `"because"`, `"real"`} {
				if strings.Contains(raw, hidden) {
					t.Fatalf("%q is on the wire", hidden)
				}
			}
		}
	}
}

func TestBotsAndLetters(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	paid := func(real bool, before func()) int {
		writeFrom(t, g, p, groupTenants, real)
		before()
		n := 0
		for range 300 {
			if g.BotAction(p.ID).Option == answerRight {
				n++
			}
		}
		return n
	}
	nothing := func() {}
	if n := paid(true, nothing); n < 170 || n > 230 {
		t.Errorf("a true letter was believed %d times in 300", n)
	}
	if n := paid(false, nothing); n < 70 || n > 130 {
		t.Errorf("an empty one was believed %d times in 300", n)
	}
	equal(t, "too dear", paid(true, func() { p.Cash = 69_999 }), 0)
	price := g.dream(p.DreamID).Price
	equal(t, "it would put off the dream", paid(true, func() {
		fillPassport(p, g.dream(p.DreamID).Stamps)
		p.Cash = price - p.Finances.Cashflow
	}), 0)
	p.Stamps = nil
	equal(t, "somebody has their dream already", paid(true, func() { g.state.Closing = &Closing{} }), 0)
}
