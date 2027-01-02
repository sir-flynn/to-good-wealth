package game

// Month is what something for sale would bring in and take out each month or, in The Good Life, each payday, part by part. The page shows the
// parts and leaves the sum to the player. They always come to Cashflow, which is what the rules go by: nothing here changes a figure.
type Month struct {
	In  []MonthPart `json:"in"`
	Out []MonthPart `json:"out"`
}

type MonthPart struct {
	Name   string `json:"name"`
	Amount int    `json:"amount"`
}

const (
	partMortgage = "Mortgage"
	partRooms    = "Rooms"

	mortgageYear = 6  // percent of what is owed. It was agreed with the seller, so it never follows the Bank of Middling
	rentLeast    = 12 // percent of its worth that a property lets for in a year, even one that is not worth having
	monthsAYear  = 12
	paydaysAYear = 1 // a payday in The Good Life is as good as a year

	// A stake in a hotel has no mortgage, and its costs are this much of what the rooms take.
	roomsCost = 60
)

// running is what a class of property or business costs to run besides its mortgage: what each cost is called, the share of it all that the
// first one is and, for a property, the percentage of the rent they come to where nothing is wrong with it.
type running struct {
	names []string
	first int
	share int
}

var costsOf = map[string]running{
	"garage":         {[]string{"Upkeep"}, 100, 15},
	"flat":           {[]string{"Service charge"}, 100, 25},
	"terrace":        {[]string{"Upkeep"}, 100, 20},
	"student house":  {[]string{"Upkeep", "Bills"}, 60, 30},
	"holiday let":    {[]string{"Cleaning", "Upkeep"}, 55, 45},
	"guest house":    {[]string{"Staff", "Upkeep"}, 65, 60},
	"block of flats": {[]string{"Upkeep", "Caretaker"}, 65, 30},

	"vending round": {[]string{"Stock", "Van"}, 70, 0},
	"online shop":   {[]string{"Adverts", "Supplies"}, 55, 0},
	"food truck":    {[]string{"Staff", "Stock"}, 45, 0},
	"laundrette":    {[]string{"Staff", "Power"}, 50, 0},
	"car wash":      {[]string{"Staff", "Water"}, 65, 0},
	"self storage":  {[]string{"Staff", "Upkeep"}, 60, 0},
	"cafe":          {[]string{"Staff", "Stock"}, 55, 0},
}

// monthOf takes what a property or business pays apart. What a business takes in is its turnover, as the card has it for VAT, and a property
// lets for what its mortgage, its costs and its owner get, or for what its worth says if that is more. Whatever that leaves is what it costs
// to run, so nothing about a part says whether the whole is worth having. times is how often a year it pays.
func (c *Card) monthOf(times int) *Month {
	how, known := costsOf[c.Class]
	if !known {
		how = running{[]string{"Costs"}, 100, 25}
	}
	mortgage := neat(c.Mortgage * mortgageYear / 100 / times)
	in, name := 0, "Takings"
	if c.Kind == kindBusiness {
		in = neat(takings(c.Class, c.Cashflow*times/monthsAYear, c.Worth) / times)
	} else {
		if name = "Rent"; c.Class == "guest house" {
			name = partRooms
		}
		in = neat(max((c.Cashflow+mortgage)*100/(100-how.share), c.Worth*rentLeast/100/times))
	}
	return &Month{In: []MonthPart{{name, in}}, Out: append([]MonthPart{{partMortgage, mortgage}}, how.split(in-mortgage-c.Cashflow)...)}
}

// roomsOf is the same for a stake in a hotel.
func roomsOf(income int) *Month {
	in := neat(income * 100 / (100 - roomsCost))
	return &Month{In: []MonthPart{{partRooms, in}}, Out: running{[]string{"Staff", "Upkeep"}, 65, 0}.split(in - income)}
}

func (r running) split(cost int) []MonthPart {
	if len(r.names) == 1 {
		return []MonthPart{{r.names[0], cost}}
	}
	first := neat(cost * r.first / 100)
	return []MonthPart{{r.names[0], first}, {r.names[1], cost - first}}
}

// neat is a figure that somebody can do a sum with in their head.
func neat(n int) int {
	step := 10
	switch {
	case n >= 20_000:
		step = 1_000
	case n >= 1_000:
		step = 50
	}
	return (n + step/2) / step * step
}
