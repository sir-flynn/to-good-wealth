package game

import (
	"embed"
	"encoding/json"
	"fmt"
	"sync"
)

//go:embed content/*.json
var contentFiles embed.FS

type profession struct {
	Name     string `json:"name"`
	Salary   int    `json:"salary"`
	Tax      int    `json:"tax"`
	Living   int    `json:"living"`
	PerChild int    `json:"perChild"`
	Savings  int    `json:"savings"`
	Loans    []Loan `json:"loans"`
	Walks    bool   `json:"walks"`  // to work, so has no car
	Higher   bool   `json:"higher"` // pays the higher rate of tax on anything more
}

// deal is a property, a business or a share offer. For shares, Price and Cashflow are per share.
type deal struct {
	Kind     string `json:"kind"`
	Class    string `json:"class"`
	Title    string `json:"title"`
	Body     string `json:"body"`
	Price    int    `json:"price"`
	Worth    int    `json:"worth"` // what similar ones sell for, where that is not the price
	Down     int    `json:"down"`
	Cashflow int    `json:"cashflow"`
	Low      int    `json:"low"`
	High     int    `json:"high"`
	Worry    bool   `json:"worry"` // its words may put a careful reader off, though its figures are sound. Only the judge minds
	// Others are more titles and stories for the very same thing. See wordings.go.
	Others []moment `json:"others"`
}

type marketOffer struct {
	Class string `json:"class"`
	Mult  int    `json:"mult"`
	Title string `json:"title"`
	Body  string `json:"body"`
}

type bill struct {
	Title string `json:"title"`
	Body  string `json:"body"`
	Cost  int    `json:"cost"`
	Car   bool   `json:"car"` // only for somebody who has one
}

type moment struct {
	Title string `json:"title"`
	Body  string `json:"body"`
}

type library struct {
	places      []Place
	dreams      []Dream
	professions []profession
	small       []deal
	big         []deal
	market      []marketOffer
	bills       []bill
	company     []companyEvent
	moments     map[string]moment
	outings     map[string][]string
	timing      timing
	investor    investorContent
	insurance   []plan
	haggling    hagglingContent
	approach    approachContent
	rates       ratesContent
	credit      map[string]string
	pension     pensionContent
	residency   residencyContent
	romance     romanceContent
	publicity   publicityContent
	craze       crazeContent
	problems    problemContent
	letters     letterContent
	world       []worldEvent
	rows        rowsContent
	goodDeals   []bigDeal
	casino      casinoContent
	repairs     []repair
	works       worksContent
	court       courtContent
	gifts       giftContent
	standing    map[string]standingWords
	ending      endingContent
	car         carContent
	tax         taxContent
	taxFacts    taxFacts
	vat         vatContent
	advice      adviceContent
	hobbies     []hobby
	sleeping    sleepingContent
	dreamLives  []dreamLife
	quarters    []string
	landmarks   []landmarkContent
	backing     moment
	judge       judgeContent
	honours     honoursContent
	dinner      dinnerContent
}

// content is shared by every game and must never be modified.
var content = sync.OnceValue(func() *library {
	return &library{
		places:      mustRead[[]Place]("places"),
		dreams:      mustRead[[]Dream]("dreams"),
		professions: mustRead[[]profession]("professions"),
		small:       mustRead[[]deal]("small_deals"),
		big:         mustRead[[]deal]("big_deals"),
		market:      mustRead[[]marketOffer]("market"),
		bills:       mustRead[[]bill]("bills"),
		company:     mustRead[[]companyEvent]("company"),
		moments:     mustRead[map[string]moment]("moments"),
		outings:     mustRead[map[string][]string]("outings"),
		timing:      mustRead[timing]("timing"),
		investor:    mustRead[investorContent]("investor"),
		insurance:   mustRead[[]plan]("insurance"),
		haggling:    mustRead[hagglingContent]("haggling"),
		approach:    mustRead[approachContent]("approach"),
		rates:       mustRead[ratesContent]("rates"),
		credit:      mustRead[map[string]string]("credit"),
		pension:     mustRead[pensionContent]("pension"),
		residency:   mustRead[residencyContent]("residency"),
		romance:     mustRead[romanceContent]("romance"),
		publicity:   mustRead[publicityContent]("publicity"),
		craze:       mustRead[crazeContent]("craze"),
		problems:    mustRead[problemContent]("problems"),
		letters:     mustRead[letterContent]("letters"),
		world:       mustRead[[]worldEvent]("world"),
		rows:        mustRead[rowsContent]("rows"),
		goodDeals:   mustRead[[]bigDeal]("good_deals"),
		casino:      mustRead[casinoContent]("casino"),
		repairs:     mustRead[[]repair]("repairs"),
		works:       mustRead[worksContent]("works"),
		court:       mustRead[courtContent]("court"),
		gifts:       mustRead[giftContent]("gifts"),
		standing:    mustRead[map[string]standingWords]("standing"),
		ending:      mustRead[endingContent]("ending"),
		car:         mustRead[carContent]("car"),
		tax:         mustRead[taxContent]("tax"),
		taxFacts:    mustRead[taxFacts]("tax_facts"),
		vat:         mustRead[vatContent]("vat"),
		advice:      mustRead[adviceContent]("advice"),
		hobbies:     mustRead[[]hobby]("hobbies"),
		sleeping:    mustRead[sleepingContent]("sleeping"),
		dreamLives:  mustRead[[]dreamLife]("dream_life"),
		quarters:    mustRead[[]string]("quarters"),
		landmarks:   mustRead[[]landmarkContent]("landmarks"),
		backing:     mustRead[moment]("backing"),
		judge:       mustRead[judgeContent]("judge"),
		honours:     mustRead[honoursContent]("honours"),
		dinner:      mustRead[dinnerContent]("sky_dinner"),
	}
})

// mustRead panics because the files are compiled in: a bad one is a build mistake, caught by the tests.
func mustRead[T any](name string) T {
	var out T
	raw, err := contentFiles.ReadFile("content/" + name + ".json")
	if err == nil {
		err = json.Unmarshal(raw, &out)
	}
	if err != nil {
		panic(fmt.Sprintf("game content %s: %v", name, err))
	}
	return out
}

func (l *library) profession(name string) profession {
	for _, p := range l.professions {
		if p.Name == name {
			return p
		}
	}
	return profession{}
}
