import type { EmblemGroup } from './group'

const FLOOR = <path d="M0 164H440V200H0Z" fill="#7a4353" />
const Wheel = ({ x, y }: { x: number; y: number }) => <circle cx={x} cy={y} r="13" fill="#cdb9d0" stroke="#2e1a47" strokeWidth="13" />

/** Bills and what comes in an envelope. */
export const papers: EmblemGroup = {
  // a bill, torn off at the foot, with a sum at the end of it
  bill: (
    <>
      {FLOOR}
      <path d="M166 22H274V166L256 178L238 166L220 178L202 166L184 178L166 166Z" fill="#fbf6ea" />
      <path d="M182 50H258M182 76H258M182 102H258" stroke="#a183a6" strokeWidth="6" fill="none" />
      <path d="M182 128H258V146H182Z" fill="#ffb469" />
    </>
  ),
  // on the ramp with its bonnet up
  car: (
    <>
      {FLOOR}
      <path d="M52 0H178V12H52ZM262 0H388V12H262Z" fill="#ffb469" />
      <path d="M262 94L296 44L307 53L275 101Z" fill="#bc9a66" />
      <path d="M124 98H142L170 62H238L266 98H320V146H124Z" fill="#bc9a66" />
      <path d="M176 72H200V98H156ZM208 72H232L252 98H208Z" fill="#2e1a47" />
      <path d="M264 92H312V102H264Z" fill="#2e1a47" />
      <path d="M306 110H320V124H306Z" fill="#fbf6ea" />
      <path d="M116 136H328V146H116Z" fill="#f4e9ef" />
      <Wheel x={168} y={146} />
      <Wheel x={276} y={146} />
    </>
  ),
  pram: (
    <>
      {FLOOR}
      <path d="M220 90H140A80 64 0 0 1 220 26Z" fill="#ffb469" />
      <path d="M140 90H286L268 134H160Z" fill="#f4e9ef" />
      <path d="M282 92L306 58H324" stroke="#bc9a66" strokeWidth="8" fill="none" />
      <Wheel x={176} y={154} />
      <Wheel x={252} y={154} />
    </>
  ),
  // what was on a desk, in a cardboard box
  box: (
    <>
      {FLOOR}
      <path d="M170 90C150 70 158 48 166 40C176 52 184 68 178 90Z" fill="#9db8ae" />
      <path d="M196 34H212V90H196Z" fill="#a183a6" />
      <path d="M232 40H276V90H232Z" fill="#fbf6ea" />
      <path d="M144 86H296V172H144Z" fill="#bc9a66" />
      <path d="M200 116H240V128H200Z" fill="#2e1a47" />
    </>
  ),
  // on a pipe
  spanner: (
    <>
      <path d="M0 128H440V160H0Z" fill="#a183a6" />
      <path d="M212 118L268 40L286 53L230 131Z" fill="#bc9a66" />
      <path d="M254 48L262 14L284 30L278 42L290 50L302 44L306 70L276 74Z" fill="#bc9a66" />
    </>
  ),
  // a pay packet
  coins: (
    <>
      <path d="M174 24H266V108H174Z" fill="#fbf6ea" />
      <path d="M189 46H251M189 64H251M189 80H226" stroke="#a183a6" strokeWidth="6" fill="none" />
      <path d="M148 80H292V172H148Z" fill="#bc9a66" />
      <path d="M148 80L220 130L292 80V172H148Z" fill="#d3b583" />
      <path d="M148 80L220 130L292 80" stroke="#fbf6ea" strokeWidth="5" fill="none" />
      <path d="M203 118H237V144H203Z" fill="#ffb469" />
    </>
  ),
  envelope: (
    <>
      {FLOOR}
      <path d="M140 50H300V160H140Z" fill="#bc9a66" />
      <path d="M140 50H300L220 112Z" fill="#d3b583" />
      <path d="M140 50L220 112L300 50" stroke="#2e1a47" strokeWidth="5" fill="none" />
      <path d="M172 126H268V146H172Z" fill="#fbf6ea" />
    </>
  ),
  // with its drawer out, and something in it that is not the shop's
  till: (
    <>
      {FLOOR}
      <path d="M180 26H260V62H180Z" fill="#fbf6ea" />
      <path d="M192 38H248V50H192Z" fill="#ffb469" />
      <path d="M168 62H272L286 120H154Z" fill="#bc9a66" />
      <path d="M182 76H258M178 92H262M174 108H266" stroke="#2e1a47" strokeWidth="7" strokeDasharray="12 8" fill="none" />
      <path d="M144 120H296V168H144Z" fill="#d3b583" />
      <path d="M156 132H284V142H156Z" fill="#2e1a47" />
      <path d="M176 126H222V142H176Z" fill="#9db8ae" />
      <circle cx="220" cy="156" r="6" fill="#2e1a47" />
    </>
  ),
}
