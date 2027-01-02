package game

import (
	"slices"
	"testing"
)

// lifeLines are the words of The Good Life's own cards, for the check on what does not belong in the game.
func lifeLines() []string {
	c := content()
	var lines []string
	for _, d := range c.goodDeals {
		lines = append(append(lines, d.Title), d.Sound...)
		for _, s := range d.Snag {
			lines = append(lines, s.Says, s.Wrong)
		}
	}
	for _, r := range c.repairs {
		lines = append(append(lines, r.Title), r.Answers...)
		for _, v := range r.Versions {
			lines = append(append(lines, v.Body), v.Results...)
		}
	}
	lines = append(lines, slices.Concat(c.works.Started, c.works.Done, c.works.Overran, c.works.Stopped)...)
	for _, what := range c.court.Grounds {
		lines = append(lines, what...)
	}
	for _, e := range c.court.Evidence {
		for _, f := range []fact{e.Everybody, e.Victim, e.Defendant} {
			lines = append(lines, slices.Concat(f.Victim, f.Defendant)...)
		}
	}
	lines = append(lines, slices.Concat(c.court.Won, c.court.Lost, c.court.Settled, c.court.Sorry, c.court.Silent)...)
	for _, notes := range c.gifts.Notes {
		lines = append(lines, notes...)
	}
	lines = append(lines, slices.Concat(c.gifts.Opened, c.gifts.Returned)...)
	for _, o := range c.gifts.Ornaments {
		lines = append(lines, o.Name)
	}
	for _, s := range c.standing {
		lines = append(append(lines, s.Title), s.Lines...)
	}
	for _, f := range c.approach.Surveys {
		lines = append(lines, f.Title, f.Body)
	}
	return slices.Concat(lines, casinoLines(), endingLines(), carLines(), taxLines(), vatLines(), hobbyLines(), sleepingLines(), rowLines(), honourLines(), dinnerLines())
}

func TestTheGoodLifeHasAllItsWords(t *testing.T) {
	c := content()
	if slices.Contains(lifeLines(), "") {
		t.Error("a line is empty")
	}
	for _, d := range c.goodDeals {
		sold := slices.ContainsFunc(c.market, func(m marketOffer) bool { return m.Class == d.Class })
		if (d.Kind != kindProperty && d.Kind != kindBusiness) || !sold || d.Down <= 0 || d.Down >= d.Price || d.Cashflow <= 0 {
			t.Errorf("%s is not a sound deal", d.Title)
		}
	}
	for _, r := range c.repairs {
		if (r.Kind != kindProperty && r.Kind != kindHotel) || len(r.Answers) != 3 || len(r.Versions) != 2 || r.Versions[0].Deep == r.Versions[1].Deep {
			t.Errorf("%s needs three answers, and one version of each kind", r.Title)
		}
		for _, v := range r.Versions {
			equal(t, "results of "+r.Title, len(v.Results), len(r.Answers))
		}
	}
	w := c.works
	for name, lines := range map[string][]string{
		"started": w.Started, "done": w.Done, "overran": w.Overran, "stopped": w.Stopped,
		"won": c.court.Won, "lost": c.court.Lost, "settled": c.court.Settled, "sorry": c.court.Sorry, "silent": c.court.Silent,
		"weekend": c.gifts.Notes["weekend"], "builder": c.gifts.Notes["builder"], "garden": c.gifts.Notes["garden"], "seat": c.gifts.Notes["seat"],
		"opened": c.gifts.Opened, "returned": c.gifts.Returned,
	} {
		if len(lines) == 0 {
			t.Errorf("there is nothing to say for %q", name)
		}
	}
	for _, kind := range []string{groundWorks, groundStaff, groundStay, groundUnpaid} {
		e := c.court.Evidence[kind]
		for _, f := range []fact{e.Everybody, e.Victim, e.Defendant} {
			if len(c.court.Grounds[kind]) == 0 || len(f.Victim) == 0 || len(f.Defendant) == 0 {
				t.Errorf("a case about %q has something missing", kind)
			}
		}
	}
	for _, name := range []string{nameDoubted, nameKnown, nameTrusted} {
		if c.standing[name].Title == "" {
			t.Errorf("nobody can be %q", name)
		}
	}
}
