package game

import "hash/fnv"

const categoryHotel = "hotel"

// outingCosts are the everyday price of one trip in The Grind, before the per-place variation.
var outingCosts = map[string]int{
	"restaurant": 110, categoryHotel: 260, "bar": 50, "club": 180,
	"harbour": 70, "airfield": 300, "store": 220, "landmark": 40,
}

const (
	michelinPercent = 50 // added per star
	// Out in The Good Life you take over the whole place and fly your friends in.
	visitMultiple = 250

	ventureBase          = 90_000
	ventureSpread        = 210_000
	ventureYieldPercent  = 18
	ventureYieldVariance = 9
)

// variation is a stable number in [0, n) for a place, so its price never changes between games.
func variation(p Place, salt string, n int) int {
	h := fnv.New32a()
	h.Write([]byte(salt + p.ID))
	return int(h.Sum32() % uint32(n))
}

func roundTo(n, step int) int { return (n + step/2) / step * step }

func outingCost(p Place) int {
	percent := 75 + variation(p, "outing", 61)
	cost := outingCosts[p.Category] * percent / 100
	return roundTo(cost*(100+p.Michelin*michelinPercent)/100, 5)
}

func visitCost(p Place) int { return roundTo(outingCost(p)*visitMultiple, 1_000) }

func venturePrice(p Place) int {
	return roundTo(ventureBase+variation(p, "venture", ventureSpread), 5_000)
}

func ventureIncome(p Place) int {
	yield := ventureYieldPercent + variation(p, "yield", ventureYieldVariance)
	return roundTo(venturePrice(p)*yield/100, 500)
}

// outingBody is the place's own note if it has one, otherwise a line that suits its category.
func outingBody(p Place) string {
	if p.Note != "" {
		return p.Note
	}
	lines := content().outings[p.Category]
	return lines[variation(p, "line", len(lines))]
}
