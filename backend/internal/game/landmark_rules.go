package game

// What each finished landmark does for everybody in The Good Life. Everything that one of them changes asks here, and nowhere else.

// visitCost is what visiting a place costs, which the Ferry halves. A stay in somebody's hotel is not a visit, or its owner would pay for the Ferry.
func (g *Game) visitCost(cost int) int {
	if g.finished(landmarkFerry) {
		return cost / 2
	}
	return cost
}

// surveyFee is what looking into a big deal costs, which the Lookout makes nothing.
func (g *Game) surveyFee(fee int) int {
	if g.finished(landmarkLookout) {
		return 0
	}
	return fee
}

// mendCost is what putting right something damaged or run down costs, on a card or as work, which the Workshop halves.
func (g *Game) mendCost(cost int) int {
	if g.finished(landmarkWorkshop) {
		return tens(cost / 2)
	}
	return cost
}

// worksTime is how many paydays building work takes, which the Tram makes one fewer. Work that had already begun keeps its time.
func (g *Game) worksTime() int {
	if g.finished(landmarkTram) {
		return worksPaydays - 1
	}
	return worksPaydays
}
