import type { EmblemGroup } from './group'

/** What everything stands on. */
const COUNTER = <path d="M0 168H440V200H0Z" fill="#7a4353" />

/** Where people go out and stay, what they give to, the picture of a dream, and the four quarters. */
export const places: EmblemGroup = {
  plate: (
    <>
      <path d="M0 0H440V200H0Z" fill="#7a4353" />
      <circle cx="220" cy="100" r="70" fill="#f4e9ef" />
      <circle cx="220" cy="100" r="46" fill="#cdb9d0" />
      <circle cx="220" cy="100" r="40" fill="#fbf6ea" />
      <path d="M126 40h5v30h4V40h5v30h4V40h5v42h-7v78h-9V82h-7ZM296 40c14 6 16 46 9 70v50h-9Z" fill="#bc9a66" />
    </>
  ),
  bell: (
    <>
      <path d="M12 40H37V81H12ZM55 40H80V81H55ZM360 40H385V81H360ZM403 40H428V81H403Z" fill="#ffb469" />
      {COUNTER}
      <path d="M134 156a86 82 0 0 1 172 0Z" fill="#bc9a66" />
      <path d="M118 154H322V168H118ZM214 56h12v26h-12ZM198 46h44v13h-44Z" fill="#f4e9ef" />
      <path d="M164 140a58 50 0 0 1 36-40" fill="none" stroke="#fbf6ea" strokeWidth="7" />
    </>
  ),
  glass: (
    <>
      <circle cx="220" cy="92" r="76" fill="#4a2f63" />
      {COUNTER}
      <path d="M232 64 248 24l24 7-3 9-15-4-12 28Z" fill="#ffb469" />
      <path d="M172 52H268L256 168H184Z" fill="#f4e9ef" />
      <path d="M178 84H262L254 160H186Z" fill="#c9704f" />
      <path d="M192 96h26v26h-26ZM222 116h24v24h-24Z" fill="#f0b79c" />
    </>
  ),
  mask: (
    <>
      <path d="M0 0H92C92 76 62 140 0 160ZM440 0H348c0 76 30 140 92 160Z" fill="#7a4353" />
      <path d="M150 38c46 18 94 18 140 0v56c0 44-32 74-70 84-38-10-70-40-70-84Z" fill="#fbf6ea" />
      <path d="M170 84c12-14 26-14 36 0-10 14-26 14-36 0ZM234 84c12-14 26-14 36 0-10 14-26 14-36 0ZM186 122c22 16 46 16 68 0-12 34-56 34-68 0Z" fill="#2e1a47" />
    </>
  ),
  anchor: (
    <>
      <path d="M0 148c28-14 46-14 73 0s46 14 74 0 46-14 73 0 46 14 73 0 46-14 74 0 46 14 73 0v52H0Z" fill="#7fa3c9" />
      <path d="M220 18a20 20 0 0 1 8 38v14h32v16h-32v68c26-4 42-18 46-40l-16 6 20-34 24 30-14 2c-4 36-32 54-68 58-36-4-64-22-68-58l-14-2 24-30 20 34-16-6c4 22 20 36 46 40V86h-32V70h32V56a20 20 0 0 1 8-38Zm0 12a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z" fill="#bc9a66" />
    </>
  ),
  plane: (
    <>
      <circle cx="348" cy="52" r="30" fill="#ffb469" />
      <path d="M40 150h108v16H40ZM76 134h48v16H76ZM300 120h104v16H300ZM328 104h44v16h-44Z" fill="#a183a6" />
      <path d="M220 16c8 0 13 12 13 26v32l66 44v18l-66-20v36l20 18v10l-33-9-33 9v-10l20-18v-36l-66 20v-18l66-44V42c0-14 5-26 13-26Z" fill="#f4e9ef" />
      <path d="M212 46h16v10h-16Z" fill="#2e1a47" />
    </>
  ),
  bag: (
    <>
      {COUNTER}
      <path d="M192 66c0-60 56-60 56 0h-10c0-42-36-42-36 0Z" fill="#bc9a66" />
      <path d="M164 62H276L286 168H154Z" fill="#f4e9ef" />
      <path d="M160 100H280L282 122H158Z" fill="#ffb469" />
    </>
  ),
  arch: (
    <>
      <circle cx="220" cy="112" r="30" fill="#ffb469" />
      <path d="M0 168H440V200H0Z" fill="#a183a6" />
      <path d="M150 34H290V168H250V112a30 30 0 0 0-60 0v56H150Z" fill="#f4e9ef" />
      <path d="M142 24H298V40H142ZM150 54H290V60H150Z" fill="#bc9a66" />
      <path d="M190 168 212 140h16l22 28Z" fill="#7a4353" />
    </>
  ),
  jar: (
    <>
      {COUNTER}
      <circle cx="220" cy="38" r="15" fill="#ffb469" />
      <path d="M174 60H266V74H174Z" fill="#bc9a66" />
      <path d="M166 80H274V168H166Z" fill="#cdb9d0" />
      <path d="M174 128H266V160H174Z" fill="#bc9a66" />
      <circle cx="196" cy="124" r="14" fill="#ffb469" />
      <circle cx="226" cy="120" r="14" fill="#ffb469" />
      <circle cx="248" cy="128" r="12" fill="#ffb469" />
    </>
  ),
  picture: (
    <>
      <path d="M128 20H312V180H128Z" fill="#bc9a66" />
      <path d="M142 34H298V166H142Z" fill="#4a2f63" />
      <circle cx="252" cy="78" r="22" fill="#ffb469" />
      <path d="M142 166v-34l50-50 46 48 20-18 40 36v18Z" fill="#f4e9ef" />
    </>
  ),
  roofs: (
    <>
      <path d="M0 168H440V200H0Z" fill="#5f7f6f" />
      <path d="M120 168v-56l25-24 25 24v56ZM220 168v-46a25 25 0 0 1 50 0v46Z" fill="#f4e9ef" />
      <path d="M114 114 145 82l31 32ZM170 92h50v26h-50Z" fill="#7a4353" />
      <path d="M170 118h50v50h-50ZM284 96h28v72h-28Z" fill="#bc9a66" />
      <path d="M278 98 298 58l20 40ZM138 140h14v28h-14ZM188 138h14v30h-14Z" fill="#2e1a47" />
      <path d="M236 128h18v22h-18ZM292 108h12v16h-12Z" fill="#ffb469" />
    </>
  ),
}

/** For news that concerns everybody, which comes on no card: somebody is at the flag, and a bill that costs half. */
export const FLAG = (
  <>
    <circle cx="220" cy="120" r="70" fill="#4a2f63" />
    {COUNTER}
    <path d="M164 20h10v148h-10Z" fill="#bc9a66" />
    <path d="M174 26H294L270 62l24 36H174Z" fill="#ffb469" />
  </>
)
export const HALF = (
  <>
    <path d="M150 24H220V176l-14-12-14 12-14-12-14 12-14-12Z" fill="#fbf6ea" />
    <path d="M164 48h42v8h-42ZM164 70h42v8h-42ZM164 92h28v8h-28Z" fill="#a183a6" />
    <path d="M234 32H304V172l-14 12-14-12-14 12-14-12-14 12Z" fill="#7a4353" />
  </>
)
