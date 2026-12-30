package game

import "cmp"

// placings gives everybody their place, and the source that did most for each player, for one line on the podium: where they were furthest above the table's average
// or, for somebody who was above it in nothing, their biggest.
func placings(order []placed) []Placing {
	out := make([]Placing, 0, len(order))
	for i, at := range order {
		line := Placing{PlayerID: at.PlayerID, Place: i + 1}
		if i > 0 {
			if _, c := toldApart(order[i-1], at); c == 0 {
				line.Place = out[i-1].Place
			}
		}
		line.By = madeTheirGame(at.Score, order)
		out = append(out, line)
	}
	return out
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
