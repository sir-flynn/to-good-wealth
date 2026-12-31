package game

import "cmp"

// placings gives everybody their place, and the source that did most for each player, for one line on the podium: where they were furthest above the table's average
// or, for somebody who was above it in nothing, their biggest.
func placings(order []placed) []Placing {
	out, places := make([]Placing, 0, len(order)), placesOf(order)
	for i, at := range order {
		out = append(out, Placing{PlayerID: at.PlayerID, Place: places[i], By: madeTheirGame(at.Score, order), Moments: at.p.bestMoments(places[i])})
	}
	return out
}

// placesOf is where everybody stands, from 1. Those that nothing tells apart share a place.
func placesOf(order []placed) []int {
	places := make([]int, len(order))
	for i := range order {
		places[i] = i + 1
		if i > 0 {
			if _, c := toldApart(order[i-1], order[i]); c == 0 {
				places[i] = places[i-1]
			}
		}
	}
	return places
}

func madeTheirGame(s Score, order []placed) string {
	above, biggest := "", parts[0]
	most := 0
	for _, part := range parts {
		sum := 0
		for _, other := range order {
			sum += part.points(other.Score)
		}
		if lead := part.points(s)*len(order) - sum; lead > most {
			above, most = part.name, lead
		}
		if part.points(s) > biggest.points(s) {
			biggest = part
		}
	}
	return cmp.Or(above, biggest.name)
}

// orderOf is everybody's id, best first.
func orderOf(order []placed) []string {
	ids := make([]string, 0, len(order))
	for _, at := range order {
		ids = append(ids, at.PlayerID)
	}
	return ids
}
