// Package address says where visitors come from.
package address

import (
	"net/http"
	"net/netip"
	"strings"
)

// Origin is where a visitor comes from, for limits. An IPv6 customer can be given a whole /48 of networks, so those also
// share a wider budget; for IPv4 the site is empty.
type Origin struct{ Address, Site string }

const SiteFactor = 4 // how many addresses' worth one site may use

// Of names the visitor for rate limiting. Forwarded addresses are read from the right, because each
// trusted proxy appends the address it saw and anything further left can be forged.
func Of(r *http.Request, trustedProxies int) Origin {
	if trustedProxies > 0 {
		hops := strings.Split(strings.Join(r.Header.Values("X-Forwarded-For"), ","), ",")
		if i := len(hops) - trustedProxies; i >= 0 {
			if addr, err := netip.ParseAddr(strings.TrimSpace(hops[i])); err == nil {
				return Group(addr)
			}
		}
	}
	if remote, err := netip.ParseAddrPort(r.RemoteAddr); err == nil {
		return Group(remote.Addr())
	}
	return Origin{Address: r.RemoteAddr}
}

// Group groups IPv6 by /64, which is what a single home or phone is given.
func Group(addr netip.Addr) Origin {
	addr = addr.Unmap().WithZone("")
	if addr.Is6() {
		return Origin{netip.PrefixFrom(addr, 64).Masked().String(), netip.PrefixFrom(addr, 48).Masked().String()}
	}
	return Origin{Address: addr.String()}
}
