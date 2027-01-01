import type { EmblemGroup } from './group'

const STREET = <path d="M0 176H440V200H0Z" fill="#7a4353" />

/** Homes, and whatever else is let. */
export const homes: EmblemGroup = {
  terrace: (
    <>
      {STREET}
      <path d="M0 78H148V176H0ZM292 78H440V176H292Z" fill="#a183a6" />
      <path d="M148 78H292V176H148Z" fill="#bc9a66" />
      <path d="M0 78 20 40H420L440 78Z" fill="#2e1a47" />
      <path d="M134 24H162V60H134ZM278 24H306V60H278Z" fill="#a8683e" />
      <path d="M170 94H206V126H170ZM30 94H66V126H30ZM84 94H120V126H84ZM320 94H356V126H320ZM374 94H410V126H374Z" fill="#ffb469" />
      <path d="M230 98H272V176H230Z" fill="#53336d" />
      <path d="M238 106H264V118H238Z" fill="#ffb469" />
      <path d="M170 140H206V146H170ZM222 170H280V176H222Z" fill="#f4e9ef" />
    </>
  ),
  flat: (
    <>
      {STREET}
      <path d="M128 0H312V176H128Z" fill="#a183a6" />
      <path d="M156 18H200V52H156ZM240 18H284V52H240ZM156 130H200V164H156ZM240 130H284V164H240Z" fill="#53336d" />
      <path d="M168 66H272V110H168Z" fill="#ffb469" />
      <path d="M217 66H223V110H217Z" fill="#a183a6" />
      <path d="M148 110H292V118H148ZM148 88H292V92H148ZM148 88H152V110H148ZM172 88H176V110H172ZM196 88H200V110H196ZM240 88H244V110H240ZM264 88H268V110H264ZM288 88H292V110H288Z" fill="#f4e9ef" />
    </>
  ),
  garage: (
    <>
      {STREET}
      <path d="M0 62H122V176H0ZM318 62H440V176H318Z" fill="#a183a6" />
      <path d="M122 62H318V176H122Z" fill="#bc9a66" />
      <path d="M0 48H440V62H0Z" fill="#2e1a47" />
      <path d="M146 80H294V176H146Z" fill="#f4e9ef" />
      <path d="M146 100H294V104H146ZM146 124H294V128H146ZM146 148H294V152H146Z" fill="#a183a6" />
      <path d="M208 134H232V142H208Z" fill="#2e1a47" />
      <path d="M20 80H100V176H20ZM340 80H420V176H340Z" fill="#7a4353" />
    </>
  ),
  'student house': (
    <>
      {STREET}
      <path d="M134 74H306V176H134Z" fill="#bc9a66" />
      <path d="M116 78 220 14 324 78Z" fill="#2e1a47" />
      <path d="M206 42H234V66H206Z" fill="#ffb469" />
      <path d="M152 90H192V120H152Z" fill="#ffb469" />
      <path d="M248 90H288V120H248Z" fill="#53336d" />
      <path d="M204 112H236V176H204Z" fill="#7a4353" />
      <path d="M146 176V150a14 14 0 0 1 28 0V176Z" fill="#241433" />
      <circle cx="262" cy="160" r="15" fill="none" stroke="#f4e9ef" strokeWidth="4" />
      <circle cx="302" cy="160" r="15" fill="none" stroke="#f4e9ef" strokeWidth="4" />
      <path d="M262 160 272 138H292L302 160M282 160 272 138M282 160 292 138M262 160H282M268 136H278M292 138V132H300" fill="none" stroke="#f4e9ef" strokeWidth="4" />
    </>
  ),
  block: (
    <>
      {STREET}
      <path d="M52 70H142V176H52ZM298 70H388V176H298Z" fill="#a183a6" />
      <path d="M142 18H298V176H142Z" fill="#f4e9ef" />
      <path d="M132 10H308V20H132Z" fill="#2e1a47" />
      <path d="M158 34H184V56H158ZM207 34H233V56H207ZM207 70H233V92H207ZM256 70H282V92H256ZM158 106H184V128H158ZM256 106H282V128H256Z" fill="#53336d" />
      <path d="M256 34H282V56H256ZM158 70H184V92H158ZM207 106H233V128H207Z" fill="#ffb469" />
      <path d="M200 142H240V176H200Z" fill="#7a4353" />
      <path d="M68 88H94V110H68ZM104 88H130V110H104ZM68 126H94V148H68ZM314 88H340V110H314ZM350 126H376V148H350Z" fill="#53336d" />
    </>
  ),
  'guest house': (
    <>
      {STREET}
      <path d="M130 66H310V176H130Z" fill="#f4e9ef" />
      <path d="M118 66 146 30H294L322 66Z" fill="#7a4353" />
      <path d="M150 84H184V112H150ZM256 84H290V112H256ZM150 130H184V158H150Z" fill="#ffb469" />
      <path d="M200 98H240V176H200Z" fill="#2e1a47" />
      <path d="M190 90H250V98H190Z" fill="#bc9a66" />
      <path d="M270 122H276V176H270ZM252 124H308V156H252Z" fill="#a8683e" />
      <path d="M262 142V134H270V142H298V150H262Z" fill="#fbf6ea" />
    </>
  ),
  'holiday let': (
    <>
      <path d="M0 132H440V176H0Z" fill="#a183a6" />
      <path d="M0 168H440V200H0Z" fill="#edc98f" />
      <circle cx="330" cy="54" r="26" fill="#ffb469" />
      <path d="M152 88H272V176H152Z" fill="#f4e9ef" />
      <path d="M140 90 212 42 284 90Z" fill="#7a4353" />
      <path d="M166 104H196V130H166Z" fill="#53336d" />
      <path d="M214 104H250V176H214Z" fill="#2e1a47" />
      <path d="M298 108H303V182H298Z" fill="#bc9a66" />
      <path d="M262 114a38 32 0 0 1 77 0Z" fill="#a8683e" />
      <path d="M288 114a13 32 0 0 1 25 0Z" fill="#fbf6ea" />
    </>
  ),
}
