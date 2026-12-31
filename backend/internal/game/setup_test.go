package game

import "testing"

func TestBetterPaidJobsStartWithMoreSaved(t *testing.T) {
	for name, want := range map[string]int{"Barista": 3_500, "Electrician": 2_900, "Vet": 3_100, "Solicitor": 6_800, "GP": 11_000, "Airline pilot": 17_200} {
		g := table(t, 2)
		p := current(g)
		p.takeJob(content().profession(name))
		equal(t, name, p.Cash, want)
	}
}
