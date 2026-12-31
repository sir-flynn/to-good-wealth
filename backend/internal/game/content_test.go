package game

import (
	"maps"
	"regexp"
	"slices"
	"testing"
)

var banned = regexp.MustCompile(`(?i)cash ?flow|rat race|fast track|doodad|rich dad|\b(wine|beer|gin|whisky|champagne|cocktail|pint|pub|prosecco)\b|[!—]`)

func TestCopyStaysOnBrand(t *testing.T) {
	c := content()
	var lines []string
	for _, d := range slices.Concat(c.small, c.big) {
		for _, w := range d.ways() {
			lines = append(lines, w.Title, w.Body)
		}
	}
	for _, m := range c.market {
		lines = append(lines, m.Title, m.Body)
	}
	for _, b := range c.bills {
		lines = append(lines, b.Title, b.Body)
	}
	for _, e := range c.company {
		lines = append(lines, e.Title, e.Body)
	}
	for _, m := range c.moments {
		lines = append(lines, m.Title, m.Body)
	}
	for _, d := range c.dreams {
		lines = append(lines, d.Name, d.Location, d.Blurb)
	}
	for _, o := range c.outings {
		lines = append(lines, o...)
	}
	for _, l := range c.investor.Companies {
		lines = append(lines, l.Name, l.About)
	}
	for _, m := range slices.Concat(c.investor.Cheerful, c.investor.Gloomy) {
		lines = append(lines, m.Title, m.Body)
	}
	for _, e := range c.investor.Endings {
		lines = append(lines, e.Title, e.Body)
	}
	for _, pl := range c.insurance {
		lines = append(lines, pl.Name, pl.About, pl.Print, pl.For)
	}
	for _, s := range c.haggling.Clues {
		lines = append(lines, s.Body)
	}
	for _, replies := range c.haggling.Replies {
		lines = append(lines, replies...)
	}
	lines = append(lines, approachLines()...)
	for _, m := range slices.Concat(c.rates.Heating, c.rates.Cooling, c.rates.Raised, c.rates.Held, c.rates.Cut) {
		lines = append(lines, m.Title, m.Body)
	}
	for _, why := range c.credit {
		lines = append(lines, why)
	}
	lines = append(lines, slices.Concat(c.pension.Good, c.pension.Bad)...)
	stays := c.residency
	lines = append(lines, slices.Concat(stays.Paid, stays.Stamped, stays.Quiet)...)
	for _, r := range slices.Concat(stays.Grind, stays.GoodLife) {
		lines = append(lines, r.Body, r.Lesson)
	}
	for _, x := range c.romance.People {
		lines = append(lines, x.Name, x.Job, x.Body)
	}
	for trait, clues := range c.romance.Clues {
		lines = append(lines, slices.Concat(clues.Yes, clues.No, []string{c.romance.Truths[trait].Yes, c.romance.Truths[trait].No})...)
	}
	press := c.publicity
	lines = append(lines, slices.Concat(press.News.PartnerSteady, press.News.PartnerLoose, press.News.ChildGood, press.News.ChildBad)...)
	lines = append(lines, press.Silence, press.SilenceLesson)
	for _, style := range styles {
		lines = append(lines, press.Styles[style].Name, press.Styles[style].About)
		for _, m := range press.Manners[style] {
			lines = append(lines, m.Text)
		}
	}
	for _, s := range press.Situations {
		lines = append(lines, s.Title, s.Lesson)
		for _, a := range s.Answers {
			lines = append(lines, a.Label)
		}
		for _, v := range s.Versions {
			lines = append(lines, v.Body)
			for _, r := range v.Results {
				lines = append(lines, r.Text)
				if r.Later != nil {
					lines = append(lines, r.Later.Text)
				}
			}
		}
	}
	lines = append(lines, crazeLines()...)
	lines = append(lines, countingLines()...)
	lines = append(lines, lifeLines()...)
	lines = append(lines, adviceLines()...)
	for _, line := range lines {
		if hit := banned.FindString(line); hit != "" {
			t.Errorf("%q does not belong in %q", hit, line)
		}
	}
}

func TestDeckSizes(t *testing.T) {
	c := content()
	for name, size := range map[string][2]int{
		"professions": {len(c.professions), 8}, "small": {len(c.small), 50}, "big": {len(c.big), 40},
		"market": {len(c.market), 16}, "bills": {len(c.bills), 30},
		"companies": {len(c.investor.Companies), 20}, "company events": {len(c.company), 36}, "problems": {len(c.problems.Problems), 23},
	} {
		if size[0] < size[1] {
			t.Errorf("%s has %d cards, want at least %d", name, size[0], size[1])
		}
	}
}

// Decks of these sizes keep a second game from being the first again, as long as nothing in them is there twice.
func TestNothingIsInADeckTwice(t *testing.T) {
	c := content()
	titles := map[string][]string{}
	for _, d := range slices.Concat(c.small, c.big) {
		for _, w := range d.ways() {
			if d.Kind != kindShares {
				titles["deals"] = append(titles["deals"], w.Title)
			}
			titles["words of deals"] = append(titles["words of deals"], w.Body)
		}
	}
	for _, d := range c.goodDeals {
		titles["deals"] = append(titles["deals"], d.Title)
	}
	for _, b := range c.bills {
		titles["bills"] = append(titles["bills"], b.Title)
	}
	for _, e := range c.company {
		titles["company events"] = append(titles["company events"], e.Title)
	}
	for _, l := range c.investor.Companies {
		titles["companies"] = append(titles["companies"], l.Name)
		titles["ids of companies"] = append(titles["ids of companies"], l.ID)
	}
	for _, m := range slices.Concat(c.investor.Cheerful, c.investor.Gloomy) {
		titles["headlines"] = append(titles["headlines"], m.Title)
	}
	for _, r := range c.repairs {
		titles["repairs"] = append(titles["repairs"], r.Title)
	}
	for _, p := range c.problems.Problems {
		titles["problems"] = append(titles["problems"], p.Title)
	}
	for what, all := range titles {
		slices.Sort(all)
		if n := len(slices.Compact(slices.Clone(all))); n != len(all) {
			t.Errorf("%s: %d of %d are repeats", what, len(all)-n, len(all))
		}
	}
}

// New cards must not quietly make The Grind kinder or harder than it was measured to be.
func TestTheMixOfDealsHolds(t *testing.T) {
	for name, tc := range map[string]struct {
		deals     []deal
		low, high int // percent that are bad ones
	}{"small": {content().small, 18, 24}, "big": {content().big, 24, 30}} {
		bad := 0
		for _, d := range tc.deals {
			if d.Worth > 0 {
				bad++
			}
		}
		if percent := bad * 100 / len(tc.deals); percent < tc.low || percent > tc.high {
			t.Errorf("%d%% of the %s deals are bad ones, want %d to %d%%", percent, name, tc.low, tc.high)
		}
	}
}

func TestDreams(t *testing.T) {
	c := content()
	equal(t, "dreams", len(c.dreams), 31)
	stampsAt, seen := map[int]int{}, map[string]bool{}
	for _, d := range c.dreams {
		if seen[d.ID] || seen[d.Name] {
			t.Errorf("%s appears twice", d.Name)
		}
		seen[d.ID], seen[d.Name] = true, true
		if d.Location == "" || d.Blurb == "" || max(d.Lat, -d.Lat) > 90 || max(d.Lng, -d.Lng) > 180 {
			t.Errorf("%s is incomplete", d.ID)
		}
		if d.Value <= 0 || d.Yearly == (d.Value > d.Price) {
			t.Errorf("%s: a deposit must be less than the value, and money set aside more than a year's cost", d.ID)
		}
		if stamps, ok := stampsAt[d.Price]; ok && stamps != d.Stamps {
			t.Errorf("%s asks for %d stamps, others at its price ask for %d", d.ID, d.Stamps, stamps)
		}
		stampsAt[d.Price] = d.Stamps
	}
	equal(t, "price and stamps pairs", len(stampsAt), 5)
	prices := slices.Sorted(maps.Keys(stampsAt))
	for i := range prices[1:] {
		if stampsAt[prices[i+1]] >= stampsAt[prices[i]] {
			t.Errorf("a dream at %d should need fewer stamps than one at %d", prices[i+1], prices[i])
		}
	}
}

// A full house must still break even at the dearest rate there is, or a fresh start could repeat for ever.
func TestEveryProfessionCanAffordThreeChildren(t *testing.T) {
	for _, job := range content().professions {
		p := freshPlayer(Player{})
		p.takeJob(job)
		p.Children, p.Rate = maxChildren, topRate
		wed(p, false, false, false) // with expensive tastes
		p.refresh()
		if p.Finances.Cashflow <= 0 || job.Savings <= 0 {
			t.Errorf("%s: cashflow %d, savings %d", job.Name, p.Finances.Cashflow, job.Savings)
		}
	}
}

func TestDealsMakeSense(t *testing.T) {
	c := content()
	dividends, classes := map[string]int{}, map[string]bool{}
	for _, d := range slices.Concat(c.small, c.big) {
		if d.Kind == kindShares {
			if d.Price < d.Low || d.Price > d.High || d.Low <= 0 {
				t.Errorf("%s at %d is outside its usual range", d.Class, d.Price)
			}
			if seen, ok := dividends[d.Class]; ok && seen != d.Cashflow {
				t.Errorf("%s pays two different dividends", d.Class)
			}
			dividends[d.Class] = d.Cashflow
			continue
		}
		classes[d.Class] = true
		if (d.Kind != kindProperty && d.Kind != kindBusiness) || d.Down <= 0 || d.Down > d.Price || d.Worth < 0 {
			t.Errorf("%s is not a sound deal", d.Title)
		}
	}
	for _, m := range c.market {
		if !classes[m.Class] || m.Mult <= 0 {
			t.Errorf("%s asks for %q, which nobody can own", m.Title, m.Class)
		}
	}
	for class := range classes {
		if !slices.ContainsFunc(c.market, func(m marketOffer) bool { return m.Class == class }) {
			t.Errorf("nobody ever buys a %s", class)
		}
	}
}

func TestPlaces(t *testing.T) {
	seen := map[string]bool{}
	for _, p := range content().places {
		if seen[p.ID] || seen[p.Name] {
			t.Errorf("%s appears twice", p.Name)
		}
		seen[p.ID], seen[p.Name] = true, true
		if outingCosts[p.Category] == 0 || len(content().outings[p.Category]) == 0 {
			t.Errorf("%s has unknown category %q", p.Name, p.Category)
		}
		if outingCost(p) <= 0 || visitCost(p) <= 0 {
			t.Errorf("%s is free", p.Name)
		}
		starred := p
		starred.Michelin = p.Michelin + 1
		if outingCost(starred) <= outingCost(p) {
			t.Errorf("another star should make %s dearer", p.Name)
		}
	}
}

func TestPounds(t *testing.T) {
	for n, want := range map[int]string{0: "£0", 999: "£999", 12400: "£12,400", -1234567: "-£1,234,567"} {
		equal(t, "pounds", pounds(n), want)
	}
}
