package game

import (
	"fmt"
	"slices"
	"strconv"
)

const (
	styleShowman       = "showman"
	stylePerfectionist = "perfectionist"
	styleRecluse       = "recluse"
	styleProvocateur   = "provocateur"
	styleBuilder       = "builder"
)

var styles = []string{styleShowman, stylePerfectionist, styleRecluse, styleProvocateur, styleBuilder}

// deeds counts what a player has done that other people would remember them for.
type deeds struct {
	outings, hotels, bells int // seen out
	checks, passes         int // looked twice, or let a deal go. Big deals do not count: everybody looks twice at those, so it would say nothing
	nightsIn               int
	risks                  int
	built, grown           int
	enlarged               int // businesses made to grow without a card, which everybody does, so it says nothing about who they are

	// What somebody may one day be asked to answer for, and what they did to prepare. A fresh start wipes none of it.
	homes, firms                         int // bought, even if sold since. A home is somewhere that people live
	backed                               []string
	trusted, vetted                      int // strangers, without a check and with one
	fixes, gifts                         int
	saved                                int // paydays on which they paid into a pension
	insuredHome, insuredFirm, insuredAny bool
	kinds                                int // of thing they owned on the day they left The Grind

	without bool // a bot that arrived so short of stamps that it plays on without its dream
}

// wantsCrowd says which kinds of public figure are helped by a partner who enjoys company. The others do better with a quiet one.
var wantsCrowd = map[string]bool{styleRecluse: true, styleBuilder: true, stylePerfectionist: true}

// styleOfJob and styleOfDream lean a player's image one way before they have done anything.
var styleOfJob = map[string]string{
	"Barista": styleShowman, "Florist": stylePerfectionist, "Postie": styleBuilder, "Paramedic": styleProvocateur,
	"Primary school teacher": styleShowman, "Electrician": styleBuilder, "Vet": styleRecluse, "Train driver": styleRecluse,
	"Software engineer": styleRecluse, "Solicitor": stylePerfectionist, "GP": stylePerfectionist, "Airline pilot": styleProvocateur,
}

var styleOfDream = map[string]string{
	"vegas-modest": styleShowman, "starbonne": styleShowman, "aqualot": styleShowman, "film-festival": styleShowman, "stadium-box": styleShowman,
	"mediterranean-summer": styleShowman,
	"finca-cortesin":       stylePerfectionist, "grandvenor-house": stylePerfectionist, "fairway-tour": stylePerfectionist, "top-table": stylePerfectionist,
	"equestrian-estate": stylePerfectionist, "queensdown-house": stylePerfectionist,
	"invisible-house": styleRecluse, "lake-cabin": styleRecluse, "island-escape": styleRecluse, "ancient-forest": styleRecluse, "photo-safari": styleRecluse,
	"race-crew": styleProvocateur, "seven-wonders": styleProvocateur, "year-of-jets": styleProvocateur, "town-hall": styleProvocateur,
	"alpine-winter": styleProvocateur, "ancient-cities": styleProvocateur, "raise-the-roof": styleBuilder,
	"young-founders": styleBuilder, "founders-abroad": styleBuilder, "childrens-library": styleBuilder, "fund-the-cure": styleBuilder,
	"namesake-park": styleBuilder, "city-farm": styleBuilder, "ocean-watch": styleBuilder,
}

const (
	leanOfJob   = 4
	leanOfDream = 6
)

// image works out what sort of public figure a player would make from how they have played, with the deed that shows it best.
// The weights put an ordinary game's worth of each kind of deed on a level.
func (p *Player) image() (style, why string) {
	d := p.deeds
	points := map[string]int{
		styleShowman:       d.outings*3 + d.hotels*4 + d.bells*6,
		stylePerfectionist: d.checks*4 + d.passes*3/2,
		styleRecluse:       d.nightsIn * 3,
		styleProvocateur:   d.risks * 3,
		styleBuilder:       d.built*5/2 + d.grown*4,
	}
	points[styleOfJob[p.Profession]] += leanOfJob
	points[styleOfDream[p.DreamID]] += leanOfDream
	style = styles[0]
	for _, s := range styles[1:] {
		if points[s] > points[style] {
			style = s
		}
	}
	return style, d.why(style)
}

func (d deeds) why(style string) string {
	switch {
	case style == styleShowman && d.outings+d.hotels > 0:
		return fmt.Sprintf("You said yes to %s, and were seen at all of them.", count(d.outings+d.hotels, "invitation"))
	case style == stylePerfectionist && d.checks+d.passes > 0:
		return fmt.Sprintf("You looked twice or walked away %s, and it shows.", times(d.checks+d.passes))
	case style == styleRecluse && d.nightsIn > 0:
		return fmt.Sprintf("You stayed in %s, and people noticed that you had not come.", times(d.nightsIn))
	case style == styleProvocateur && d.risks > 0:
		return fmt.Sprintf("You took %s that other people would not have.", count(d.risks, "risk"))
	case style == styleBuilder && d.built+d.grown > 0:
		return fmt.Sprintf("You bought or grew %s, and people still ask how.", count(d.built+d.grown, "thing"))
	}
	return "It comes from the job you had and the dream you chose."
}

func times(n int) string {
	switch n {
	case 1:
		return "once"
	case 2:
		return "twice"
	}
	return fmt.Sprintf("%d times", n)
}

func count(n int, noun string) string {
	return several(n, noun, noun+"s")
}

func several(n int, one, many string) string {
	if n == 1 {
		return "one " + one
	}
	return strconv.Itoa(n) + " " + many
}

// livedIn is every class of property with tenants. Nobody asks for their deposit back on a garage.
var livedIn = []string{"flat", "terrace", "student house", "block of flats"}

// covered notes that a policy has gone live.
func (d *deeds) covered(kind string) {
	d.insuredAny = true
	d.insuredHome = d.insuredHome || kind == planHome
	d.insuredFirm = d.insuredFirm || kind == planBusiness
}

// trust notes that somebody took a stranger at their word.
func (d *deeds) trust(card *Card) {
	if card.Approach.Check == nil {
		d.risks += 2
		d.trusted++
	}
}

// saidYes notes what taking up the card on the table says about somebody.
func (p *Player) saidYes(card *Card) {
	d := &p.deeds
	switch card.Kind {
	case kindSplurge, kindVisit:
		d.outings++
	case kindResidency:
		d.hotels++
	case kindProperty:
		d.built++
		if slices.Contains(livedIn, card.Class) {
			d.homes++
		}
	case kindBusiness:
		d.built++
		d.firms++
	case kindVenture:
		d.built++
	case kindCompany:
		if card.Effect == effectFloat {
			d.bells++
		} else {
			d.grown++
		}
	case kindApproach:
		d.trust(card)
	}
}

// turnedDown notes what leaving the card on the table says about somebody.
func (p *Player) turnedDown(card *Card) {
	if card.Taken || card.Sayso {
		return
	}
	switch card.Kind {
	case kindSplurge, kindVisit, kindResidency:
		p.deeds.nightsIn++
	case kindProperty, kindBusiness:
		p.deeds.passes++
	}
}
