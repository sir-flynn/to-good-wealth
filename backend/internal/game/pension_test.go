package game

import "testing"

func TestChoosingAPension(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	for _, rate := range []int{-2, 0, 3, 10, 1 << 62, -1 << 63} {
		refused(t, g.Apply(p.ID, Action{Type: "pension", Amount: rate}))
	}
	refused(t, g.Apply(after(g, p).ID, Action{Type: "pension", Amount: 5}))
	do(t, g, p, Action{Type: "pension", Amount: 5})
	equal(t, "finances", p.Finances, Finances{Income: 3_000, Expenses: 2_000, Cashflow: 850, Pension: 150})
	do(t, g, p, Action{Type: "pension", Amount: 0})
	equal(t, "back to normal", p.Finances.Cashflow, 1_000)

	p.Living = 2_300 // leaves 200 a month, which covers 5% but not 10%
	p.refresh()
	refused(t, g.Apply(p.ID, Action{Type: "pension", Amount: pensionMaxRate}))
	do(t, g, p, Action{Type: "pension", Amount: 5})
	g.state.Phase = phaseChoose
	refused(t, g.Apply(p.ID, Action{Type: "pension", Amount: 0}))
	g.state.Phase = phaseRoll
	sendOut(p, 0)
	refused(t, g.Apply(p.ID, Action{Type: "pension", Amount: 0}))
}

func TestPaydayFillsThePot(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	do(t, g, p, Action{Type: "pension", Amount: pensionMaxRate})
	g.innerPayday(p)
	equal(t, "cash", p.Cash, 5_760)
	equal(t, "own", p.Pension.Own, 240)
	equal(t, "the match stops at 2%", p.Pension.Employer, 180)
	equal(t, "pot", p.Pension.Pot, 420)
	g.innerPayday(p)
	equal(t, "it grows, then takes more", p.Pension.Pot, 420*(100+p.Pension.Growth)/100+420)
	if p.Pension.Growth == 0 || p.Pension.News == "" {
		t.Error("the year went unreported")
	}
}

func TestAPotHasALimit(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	do(t, g, p, Action{Type: "pension", Amount: 5})
	p.Pension.Pot = pensionFull - 1
	for range 20 {
		g.innerPayday(p)
	}
	if p.Pension.Pot > pensionFull {
		t.Fatalf("the pot reached %d", p.Pension.Pot)
	}
	p.Pension.Pot = pensionFull
	p.refresh()
	equal(t, "a full pot takes nothing", p.Finances.Cashflow, 1_000)
}

// A pension must never be what sinks somebody.
func TestAPensionWaitsWhenMoneyIsShort(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	do(t, g, p, Action{Type: "pension", Amount: 5})
	p.Living = 2_400 // 100 to spare, and 150 wanted
	p.refresh()
	equal(t, "nothing goes in", p.Finances, Finances{Income: 3_000, Expenses: 2_900, Cashflow: 100})
	g.innerPayday(p)
	equal(t, "own", p.Pension.Own, 0)
	p.Living = 3_000
	p.refresh()
	g.innerPayday(p)
	equal(t, "only the shortfall is charged", p.Cash, 5_100-500)
	p.Living = 1_500
	p.refresh()
	equal(t, "it carries on by itself", p.Finances.Pension, 150)
}

func TestRedundancyAndFreshStartLeaveThePotAlone(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Pension = Pension{Rate: 5, Pot: 10_000, Own: 5_000, Employer: 5_000}
	p.refresh()
	g.landRedundancy(p)
	equal(t, "no salary, nothing in", p.Pension.Own+p.Pension.Employer, 10_000)
	equal(t, "a year of growth", p.Pension.Pot, 10_000*(100+p.Pension.Growth)/100)

	pot := p.Pension.Pot
	p.Cash = 0
	g.charge(p, 15_000, "A bill")
	equal(t, "fresh start", p.SkipTurns, turnsMissed)
	equal(t, "the pot is safe", p.Pension.Pot, pot)
	equal(t, "paying in stops", p.Pension.Rate, 0)
	equal(t, "cashflow", p.Finances.Cashflow, 1_000)
}

func TestAPensionDoesNotHoldAnyoneInTheGrind(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	do(t, g, p, Action{Type: "pension", Amount: pensionMaxRate})
	g.innerPayday(p)
	cash, pot := p.Cash, p.Pension.Pot
	p.Holdings = []Holding{{ID: "h", Kind: kindProperty, Cashflow: 2_001, Qty: 1}}
	p.refresh()
	g.escapeIfFree(p)
	equal(t, "ring", p.Ring, ringOuter)
	equal(t, "cash", p.Cash, cash+2_001*outerIncomeMultiple+pot*pensionScale)
	equal(t, "nothing is paid out at once, but it pays", p.Pension.Paid, pot*pensionScale)
	equal(t, "nothing more goes in", p.Finances.Pension, 0)
}

// years are flat 10% ones, so the sums can be done by hand.
func flatYears(contributions ...int) []pensionYear {
	years := make([]pensionYear, len(contributions))
	for i, own := range contributions {
		years[i] = pensionYear{growth: 10, worked: true, own: own, employer: own}
	}
	return years
}

func TestHindsightReplaysTheSameYears(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.years = flatYears(0, 0, 500, 500)
	p.Pension.Pot = replay(p.years)
	equal(t, "pot", p.Pension.Pot, 1_000*110/100+1_000)
	g.endPension(p)
	equal(t, "waited", p.Pension.Waited, 2)
	equal(t, "cost of not waiting", p.Pension.SoonerCost, 1_000)
	equal(t, "sooner", p.Pension.Sooner, 4_641*pensionScale)
	equal(t, "later", p.Pension.Later, 0)

	q := after(g, p)
	q.years = flatYears(0, 0)
	g.endPension(q)
	equal(t, "nothing saved, nothing paid", q.Cash, 5_000)
	equal(t, "what 2% would have made", q.Pension.Sooner, 504*pensionScale)
	equal(t, "for", q.Pension.SoonerCost, 120)
}

func TestARematchStartsWithNoPension(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Pension.Pot, p.years = 500, flatYears(1)
	g.state.Phase = phaseOver
	must(t, g.Rematch(g.state.HostID))
	for _, p := range g.state.Players {
		equal(t, "pot", p.Pension, Pension{})
		equal(t, "years", len(p.years), 0)
	}
}

func TestPensionGrowthIsUsuallyGood(t *testing.T) {
	g := table(t, 2)
	const years = 100_000
	sum, bad := 0, 0
	for range years {
		growth := g.pensionGrowth()
		sum += growth
		if growth < 0 {
			bad++
		}
	}
	t.Logf("average year %.1f%%, bad years %.1f%%", float64(sum)/years, float64(bad)*100/years)
	if sum < 6*years || sum > 9*years || bad*100 < 20*years || bad*100 > 30*years {
		t.Errorf("average %d, bad %d", sum/years, bad)
	}
	// The panel promises a range for ten years at a time; see POOR_YEARS and KIND_YEARS in frontend/src/ui/logic/pension.ts.
	const decades = 20_000
	inside := 0
	for range decades {
		pot, poor, kind := 0.0, 0.0, 0.0
		for range 10 {
			pot = pot*(1+float64(g.pensionGrowth())/100) + 1
			poor, kind = poor*1.01+1, kind*1.13+1
		}
		if pot >= poor && pot <= kind {
			inside++
		}
	}
	t.Logf("ten paydays land inside the promised range %.0f%% of the time", float64(inside)*100/decades)
	if inside*100 < 70*decades {
		t.Error("the range shown to players is wrong too often")
	}
}

func TestAPensionCanAlwaysBeStopped(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Pension.Rate = 5
	p.Living += 2_000
	p.refresh()
	equal(t, "losing money each month", p.Finances.Cashflow < 0, true)
	refused(t, g.Apply(p.ID, Action{Type: "pension", Amount: pensionMaxRate}))
	do(t, g, p, Action{Type: "pension", Amount: pensionMatched})
	do(t, g, p, Action{Type: "pension", Amount: 0})
}

// Cover starting or ending changes what is spare halfway through a payday. The pension has to be judged on the same figures.
func TestAPaydayWithCoverAndAPensionAddsUp(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Pension.Rate = pensionMaxRate
	const premium = 900 // leaves too little for the contribution
	p.Insurance.Policies = []Policy{{ID: "c", Plan: content().insurance[0].ID, Premium: premium, Months: coverMonths, Left: coverMonths}}
	p.refresh()
	own, _ := p.contribution(pensionMaxRate)
	spare := p.Finances.Cashflow + premium
	for month := range coverMonths + 2 {
		cash, saved := p.Cash, p.Pension.Own
		g.innerPayday(p)
		paid, wantSaved := premium, 0
		if month >= coverMonths {
			paid, wantSaved = 0, own
		}
		equal(t, "saved", p.Pension.Own-saved, wantSaved)
		equal(t, "all of the month accounted for", p.Cash-cash+p.Pension.Own-saved+paid, spare)
	}
}
