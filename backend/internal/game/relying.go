package game

import (
	"fmt"
	"slices"
	"strings"
)

// The groups who may one day count on a player, in the order that settles ties.
const (
	groupTenants = "tenants"
	groupStaff   = "staff"
	groupSavers  = "savers"
	groupMoney   = "money"
	groupGuests  = "guests"
	groupFamily  = "family"
	groupTown    = "town"
	groupWorld   = "world" // everybody at once, while there is an event

	biggestSize = 3

	savedPaydays = 4 // of paying into a pension, before it counts as having prepared
)

// group works out how much a player has to answer for from what they did, and what they did to prepare for it.
type group struct {
	id, name string
	owes     func(g *Game, p *Player) (size int, why string)
	eased    func(p *Player) string // empty if they did not prepare
	hint     string                 // how to make it smaller, while there is still time
	missed   string                 // what would have made it smaller, once there is not
}

var groups = []group{
	{
		groupTenants, "Old tenants", owesTenants,
		func(p *Player) string {
			return said(p.deeds.insuredHome, "you once insured your home, and have kept records ever since")
		},
		"It is a size smaller once you insure your home. Insurers teach people to keep records.",
		"It would have been smaller if you had insured your home. Insurers teach people to keep records.",
	},
	{
		groupStaff, "Staff", owesStaff,
		func(p *Player) string {
			return said(p.deeds.insuredFirm, "you once insured a business, and had to list what could go wrong")
		},
		"It is a size smaller once you insure a business, and have to list what could go wrong.",
		"It would have been smaller if you had insured a business, and had to list what could go wrong.",
	},
	{
		groupSavers, "Savers", owesSavers,
		func(p *Player) string {
			return said(p.deeds.saved >= savedPaydays, "you paid into a pension of your own, and knew what to ask about theirs")
		},
		"It is a size smaller once you have paid into a pension for four paydays, and know what to ask about one.",
		"It would have been smaller if you had paid into a pension for four paydays, and known what to ask about theirs.",
	},
	{
		groupMoney, "People who followed your money", owesFollowers,
		func(p *Player) string {
			return said(p.deeds.vetted > 0, "you had a stranger checked, and have asked questions ever since")
		},
		"It is a size smaller once you pay to have a stranger checked, and learn what to ask.",
		"It would have been smaller if you had paid to have a stranger checked, and learned what to ask.",
	},
	{
		groupGuests, "Guests", owesGuests,
		func(p *Player) string {
			return said(p.deeds.fixes > 0, "you once fixed your rate, and have planned for bad months ever since")
		},
		"", "It would have been smaller if you had fixed your rate in The Grind, and got used to planning for bad months.",
	},
	{
		groupFamily, "Family", owesFamily,
		func(p *Player) string {
			x := p.spouse()
			return said(x != nil && x.is[traitDiscretion], p.named("{partner} is discreet"))
		},
		"", "It would have been smaller if you had married somebody discreet.",
	},
	{
		groupTown, "The town", owesTown,
		func(p *Player) string {
			return said(p.deeds.gifts > 0, "you gave something away before anybody was watching")
		},
		"It is a size smaller once you give something away.", "It would have been smaller if you had given something away.",
	},
}

// advice is how to make a group's problems smaller, or how the player could have.
func (b group) advice(p *Player) string {
	switch {
	case b.id == groupFamily && p.spouse() == nil:
		return ""
	case p.Ring == ringInner && b.hint != "", b.id == groupTown && !p.hasDream():
		return b.hint
	}
	return b.missed
}

func said(is bool, words string) string {
	if !is {
		return ""
	}
	return words
}

// sized is how big a number of things is: 1 from the first, 2 from large and 3 from veryLarge.
func sized(n, large, veryLarge int) int {
	switch {
	case n >= veryLarge:
		return 3
	case n >= large:
		return 2
	}
	return min(n, 1)
}

func owesTenants(_ *Game, p *Player) (int, string) {
	return sized(p.deeds.homes, 3, 5), "you let " + several(p.deeds.homes, "home", "homes")
}

func owesStaff(_ *Game, p *Player) (int, string) {
	n := p.deeds.firms + p.deeds.grown + p.deeds.enlarged
	return sized(n, 2, 4), "you bought or grew " + several(n, "business", "businesses")
}

func owesSavers(_ *Game, p *Player) (int, string) {
	return sized(p.deeds.bells, 1, 2), "you rang the bell"
}

func owesFollowers(_ *Game, p *Player) (int, string) {
	var whys []string
	if n := len(p.deeds.backed); n > 0 {
		whys = append(whys, "you backed "+several(n, "company", "companies"))
	}
	if n := p.deeds.trusted; n > 0 {
		whys = append(whys, "you said yes to "+several(n, "stranger", "strangers")+" without checking")
	}
	return sized(p.deeds.trusted+len(p.deeds.backed), 2, 4), strings.Join(whys, " and ")
}

func owesGuests(_ *Game, p *Player) (int, string) {
	return sized(p.hotels(), 3, 5), "you own " + several(p.hotels(), "hotel", "hotels")
}

// owesFamily never speaks of a child at school. The eldest has grown up by the time anybody reaches The Good Life.
func owesFamily(_ *Game, p *Player) (size int, why string) {
	var whys []string
	if x := p.spouse(); x != nil {
		size++
		married := "you are married to " + x.Name
		if !x.is[traitDiscretion] {
			size++
			married += ", who is not discreet"
		}
		whys = append(whys, married)
	}
	if p.Children > 0 && p.Ring == ringOuter {
		size++
		whys = append(whys, "your eldest is grown up and working")
	}
	return size, strings.Join(whys, ", and ")
}

func owesTown(g *Game, p *Player) (int, string) {
	if !p.hasDream() {
		return 2, "once you have your dream"
	}
	return 2, fmt.Sprintf("you bought %s, and everybody knows you can help", g.dream(p.DreamID).Name)
}

// relying lists everybody who is counting on a player. The town joins once there is somebody else to list, or with their dream.
func (g *Game) relying(p *Player) []Relying {
	list := make([]Relying, 0, len(groups))
	for _, b := range groups {
		size, why := b.owes(g, p)
		if size == 0 || b.id == groupTown && len(list) == 0 && !p.hasDream() {
			continue
		}
		r := Relying{Group: b.id, Name: b.name, Size: size, Why: why, Eased: b.eased(p)}
		if r.Eased != "" {
			r.Size--
		} else {
			r.Advice = b.advice(p)
		}
		switch p.letters[b.id] {
		case letterSettled:
			r.Settled, r.Size, r.Advice = true, 0, ""
		case letterLeft:
			r.Left, r.capped = true, r.Size == biggestSize
			r.Size = min(biggestSize, r.Size+1)
		}
		list = append(list, r)
	}
	return list
}

// because is the reason a problem came, and what made it bigger or smaller, or would have.
func (r Relying) because() string {
	line := "This came to you because " + r.Why + "."
	switch {
	case r.Left && r.capped:
		return line + " It came first because you had a letter about it, and left it."
	case r.Left:
		return line + " It was bigger because you had a letter about it, and left it."
	case r.Eased != "":
		return line + " It was smaller because " + r.Eased + "."
	case r.Advice != "":
		return line + " " + r.Advice
	}
	return line
}

// lifts says whose problem would grow if the player took up a property, a business or a stake.
func (g *Game) lifts(p *Player, card *Card) *Lift {
	id := map[string]string{kindProperty: groupTenants, kindBusiness: groupStaff, kindVenture: groupGuests}[card.Kind]
	if id == "" || card.Taken {
		return nil
	}
	with := *p
	with.saidYes(card)
	if card.Kind == kindVenture {
		with.Holdings = append(slices.Clone(p.Holdings), Holding{Kind: kindHotel})
	}
	before, after := find(g.relying(p), id), find(g.relying(&with), id)
	if after.Size == before.Size {
		return nil
	}
	return &Lift{Name: after.Name, Size: after.Size}
}

func find(list []Relying, id string) Relying {
	if i := slices.IndexFunc(list, func(r Relying) bool { return r.Group == id }); i >= 0 {
		return list[i]
	}
	return Relying{}
}
