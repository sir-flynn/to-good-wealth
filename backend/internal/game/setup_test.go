package game

import "testing"

func TestBetterPaidJobsStartWithMoreSaved(t *testing.T) {
	for name, want := range map[string]int{"Barista": 3_500, "Electrician": 2_900, "Vet": 3_250, "Solicitor": 7_600, "GP": 11_200, "Airline pilot": 16_600} {
		g := table(t, 2)
		p := current(g)
		p.takeJob(content().profession(name))
		equal(t, name, p.Cash, want)
	}
}
