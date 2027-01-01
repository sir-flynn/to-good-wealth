import type { EmblemGroup } from './group'

const FLOOR = <path d="M0 164H440V200H0Z" fill="#7a4353" />

/** Bills and what comes in an envelope. */
export const papers: EmblemGroup = {
  // a bill, torn off at the foot, with a sum at the end of it
  bill: (
    <>
      {FLOOR}
      <path d="M166 22H274V166L256 178L238 166L220 178L202 166L184 178L166 166Z" fill="#fbf6ea" />
      <path d="M182 46H232M182 66H258M182 86H248M182 106H258" stroke="#a183a6" strokeWidth="6" fill="none" />
      <path d="M182 128H258V146H182Z" fill="#ffb469" />
    </>
  ),
  // on the ramp with its bonnet up
  car: (
    <>
      {FLOOR}
      <path d="M52 0H178V12H52ZM262 0H388V12H262Z" fill="#ffb469" />
      <path d="M262 94L296 44L307 53L275 101Z" fill="#bc9a66" />
      <path d="M288 64H294V100H288Z" fill="#cdb9d0" />
      <path d="M124 98H142L170 62H238L266 98H320V146H124Z" fill="#bc9a66" />
      <path d="M176 72H200V98H156ZM208 72H232L252 98H208Z" fill="#2e1a47" />
      <path d="M264 92H312V102H264Z" fill="#2e1a47" />
      <path d="M306 110H320V124H306Z" fill="#fbf6ea" />
      <path d="M116 136H328V146H116Z" fill="#f4e9ef" />
      <circle cx="168" cy="146" r="22" fill="#2e1a47" />
      <circle cx="168" cy="146" r="8" fill="#cdb9d0" />
      <circle cx="276" cy="146" r="22" fill="#2e1a47" />
      <circle cx="276" cy="146" r="8" fill="#cdb9d0" />
    </>
  ),
  pram: (
    <>
      {FLOOR}
      <path d="M220 90H140A80 64 0 0 1 220 26Z" fill="#ffb469" />
      <path d="M140 90H286L268 134H160Z" fill="#f4e9ef" />
      <path d="M282 92L306 58H324" stroke="#bc9a66" strokeWidth="8" fill="none" />
      <circle cx="176" cy="154" r="18" fill="#2e1a47" />
      <circle cx="176" cy="154" r="6" fill="#cdb9d0" />
      <circle cx="252" cy="154" r="18" fill="#2e1a47" />
      <circle cx="252" cy="154" r="6" fill="#cdb9d0" />
    </>
  ),
  // what was on a desk, in a cardboard box
  box: (
    <>
      {FLOOR}
      <path d="M196 90V44H188V34H220V44H212V90Z" fill="#9db8ae" />
      <path d="M170 90C150 70 158 48 166 40C176 52 184 68 178 90Z" fill="#9db8ae" />
      <path d="M232 40H276V90H232Z" fill="#fbf6ea" />
      <path d="M240 48H268V74H240Z" fill="#ffb469" />
      <path d="M144 86H296V172H144Z" fill="#bc9a66" />
      <path d="M144 86H296V102H144Z" fill="#d3b583" />
      <path d="M200 116H240V128H200Z" fill="#2e1a47" />
    </>
  ),
  // on a pipe that drips
  spanner: (
    <>
      <path d="M0 128H440V160H0Z" fill="#a183a6" />
      <path d="M196 118H244V170H196Z" fill="#cdb9d0" />
      <path d="M212 118L268 40L286 53L230 131Z" fill="#bc9a66" />
      <path d="M254 48L262 14L284 30L278 42L290 50L302 44L306 70L276 74Z" fill="#bc9a66" />
      <path d="M220 176L230 190A12 12 0 1 1 210 190Z" fill="#f4e9ef" />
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
}
