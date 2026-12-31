import type { Base } from '../cards'
import type { Bag } from '../kit/bag'
import * as grand from './grand'
import * as homes from './homes'
import type { Body, Draw, Says, Stand } from './stand'
import { TELLS } from './tells'
import * as trade from './trade'

/** What draws each kind of building. */
export const BASES: Record<Base, Draw> = {
  garage: homes.garage, 'garage-mews': homes.garageMews, flat: homes.flat, 'flat-over-shop': homes.flatOverShop, 'terrace-house': homes.terraceHouse, 'terrace-row': homes.terraceRow,
  caravan: homes.caravan, hut: homes.hut, cabin: homes.cabin, chalet: homes.chalet, cottage: homes.cottage, cottages: homes.cottages, barn: homes.barn, 'student-house': homes.studentHouse,
  court: homes.quad, 'guest-house': homes.guestHouse, 'grand-guest-house': homes.grandGuestHouse, 'mansion-block': homes.mansionBlock, 'mansion-court': homes.mansionCourt, house: homes.plainHouse,
  'machine-kiosk': trade.machineKiosk, 'post-house': trade.postHouse, 'food-van': trade.foodVan, 'food-yard': trade.foodYard, laundrette: trade.laundrette, works: trade.works, 'car-wash': trade.carWash,
  'storage-yard': trade.storageYard, 'storage-hall': trade.storageHall, cafe: trade.cafe, workshop: trade.workshop,
  station: grand.station, cinema: grand.cinema, 'bus-station-offices': grand.busStationOffices, library: grand.library, lighthouse: grand.lighthouse, mill: grand.mill, 'ski-lodge': grand.skiLodge,
  'fire-station': grand.fireStation, islet: grand.islet, viaduct: grand.viaduct, terminal: grand.terminal, 'dock-warehouse': grand.dockWarehouse, 'print-works': grand.printWorks,
}
const PLAIN: Says = {}
export const saysOf = (name: string): Says => (Object.hasOwn(TELLS, name) ? TELLS[name] : PLAIN)

/** Draws what stands for one holding: its base, and then what is its card's alone. */
export function drawBuilding(bag: Bag, stand: Stand, { base, name }: { base: Base; name: string }): Body {
  const says = saysOf(name)
  const body = BASES[base](bag, stand, says)
  says.tell?.(bag, stand, body)
  return body
}
