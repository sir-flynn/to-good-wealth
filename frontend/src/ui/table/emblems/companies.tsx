import type { EmblemGroup } from './group'

const PLINTH = <path d="M0 176H440V200H0Z" fill="#7a4353" />

/** Companies, and what is sold in shares. */
export const companies: EmblemGroup = {
  toast: (
    <>
      <path d="M0 0H440V12H0ZM0 176H440V200H0Z" fill="#7a4353" />
      <path d="M0 12H44V30a22 16 0 0 1-44 0ZM88 12H132V30a22 16 0 0 1-44 0ZM176 12H220V30a22 16 0 0 1-44 0ZM264 12H308V30a22 16 0 0 1-44 0ZM352 12H396V30a22 16 0 0 1-44 0Z" fill="#f4e9ef" />
      <path d="M44 12H88V30a22 16 0 0 1-44 0ZM132 12H176V30a22 16 0 0 1-44 0ZM220 12H264V30a22 16 0 0 1-44 0ZM308 12H352V30a22 16 0 0 1-44 0ZM396 12H440V30a22 16 0 0 1-44 0Z" fill="#7a4353" />
      <path d="M98 84H342V176H98Z" fill="#241433" />
      <path d="M104 89H336V171H104Z" fill="none" stroke="#a183a6" strokeWidth="1.5" />
      <path d="M176 162V112c-16-8-14-28 8-28h72c22 0 24 20 8 28v50Z" fill="#a8683e" />
      <path d="M185 154V106c-14-4-10-14 3-14h64c13 0 17 10 3 14v48Z" fill="#edc98f" />
      <path d="M209 112h22v18h-22Z" fill="#fbf6ea" />
    </>
  ),
  laundry: (
    <>
      {PLINTH}
      <path d="M20 44H104V176H20ZM336 44H420V176H336Z" fill="#a183a6" />
      <path d="M152 32H288V176H152Z" fill="#f4e9ef" />
      <path d="M152 32H288V60H152Z" fill="#bc9a66" />
      <path d="M164 41H200V51H164Z" fill="#f4e9ef" />
      <circle cx="268" cy="46" r="7" fill="#2e1a47" />
      <circle cx="220" cy="116" r="46" fill="#2e1a47" />
      <circle cx="220" cy="116" r="35" fill="#53336d" />
      <path d="M185 118c12-12 22 8 35-2s22 8 35 0a35 35 0 0 1-70 2Z" fill="#ffb469" />
      <circle cx="62" cy="116" r="28" fill="#53336d" />
      <circle cx="378" cy="116" r="28" fill="#53336d" />
    </>
  ),
  'car wash': (
    <>
      {PLINTH}
      <path d="M118 20H322V44H118Z" fill="#f4e9ef" />
      <path d="M130 44H160V176H130ZM280 44H310V176H280Z" fill="#ffb469" />
      <path d="M130 58H160V72H130ZM130 86H160V100H130ZM130 114H160V128H130ZM130 142H160V156H130ZM280 58H310V72H280ZM280 86H310V100H280ZM280 114H310V128H280ZM280 142H310V156H280Z" fill="#7a4353" />
      <path d="M174 120 188 92H252L266 120V162H174Z" fill="#a183a6" />
      <path d="M186 118 196 100H244L254 118Z" fill="#2e1a47" />
      <path d="M180 162H200V176H180ZM240 162H260V176H240Z" fill="#241433" />
      <path d="M180 130H196V140H180ZM244 130H260V140H244Z" fill="#fbf6ea" />
      <path d="M190 54H196V76H190ZM217 54H223V84H217ZM244 54H250V76H244Z" fill="#f4e9ef" />
    </>
  ),
  storage: (
    <>
      {PLINTH}
      <path d="M0 28H440V176H0Z" fill="#a183a6" />
      <path d="M18 56H118V176H18ZM322 56H422V176H322Z" fill="#7a4353" />
      <path d="M150 56H290V176H150Z" fill="#241433" />
      <path d="M150 56H290V64H150ZM150 70H290V78H150ZM150 84H290V92H150Z" fill="#ffb469" />
      <path d="M168 132H214V176H168ZM222 146H270V176H222ZM178 108H208V132H178Z" fill="#bc9a66" />
      <path d="M187 132H195V150H187ZM242 146H250V160H242Z" fill="#f4e9ef" />
    </>
  ),
  vending: (
    <>
      {PLINTH}
      <path d="M156 18H284V176H156Z" fill="#f4e9ef" />
      <path d="M166 30H244V146H166Z" fill="#241433" />
      <path d="M172 62H238V66H172ZM172 100H238V104H172ZM172 138H238V142H172Z" fill="#a183a6" />
      <path d="M176 40H188V62H176ZM222 78H234V100H222ZM199 116H211V138H199Z" fill="#ffb469" />
      <path d="M199 40H211V62H199ZM176 78H188V100H176ZM222 116H234V138H222Z" fill="#bc9a66" />
      <path d="M222 40H234V62H222ZM199 78H211V100H199ZM176 116H188V138H176Z" fill="#a8683e" />
      <path d="M254 40H274V60H254ZM254 70H274V76H254ZM254 82H274V88H254Z" fill="#53336d" />
      <path d="M166 154H244V166H166Z" fill="#7a4353" />
    </>
  ),
  'online shop': (
    <>
      {PLINTH}
      <path d="M134 44H274V138H134Z" fill="#f4e9ef" />
      <path d="M143 53H265V129H143Z" fill="#241433" />
      <path d="M118 138H290L302 152H106Z" fill="#a183a6" />
      <path d="M176 74H232L226 104H184ZM164 66H178V72H164Z" fill="#ffb469" />
      <circle cx="191" cy="114" r="5" fill="#ffb469" />
      <circle cx="219" cy="114" r="5" fill="#ffb469" />
      <path d="M244 104H324V176H244Z" fill="#bc9a66" />
      <path d="M276 104H292V134H276Z" fill="#f4e9ef" />
    </>
  ),
  'food truck': (
    <>
      {PLINTH}
      <path d="M112 50H282V160H112ZM282 82H316L334 120V160H282Z" fill="#f4e9ef" />
      <path d="M292 92H312L324 120H292Z" fill="#2e1a47" />
      <path d="M132 78H252V122H132Z" fill="#241433" />
      <path d="M124 64H144V80a10 9 0 0 1-20 0ZM164 64H184V80a10 9 0 0 1-20 0ZM204 64H224V80a10 9 0 0 1-20 0ZM244 64H260V80a8 9 0 0 1-16 0Z" fill="#7a4353" />
      <path d="M144 64H164V80a10 9 0 0 1-20 0ZM184 64H204V80a10 9 0 0 1-20 0ZM224 64H244V80a10 9 0 0 1-20 0Z" fill="#ffb469" />
      <path d="M128 122H256V130H128Z" fill="#bc9a66" />
      <path d="M176 110c0-16 32-16 32 0v4h-32Z" fill="#edc98f" />
      <circle cx="156" cy="162" r="17" fill="#241433" />
      <circle cx="290" cy="162" r="17" fill="#241433" />
      <circle cx="156" cy="162" r="7" fill="#a183a6" />
      <circle cx="290" cy="162" r="7" fill="#a183a6" />
    </>
  ),
  certificate: (
    <>
      <path d="M132 26H308V174H132Z" fill="#fbf6ea" />
      <path d="M142 36H298V164H142Z" fill="none" stroke="#a183a6" strokeWidth="3" />
      <path d="M176 50H264V60H176Z" fill="#53336d" />
      <path d="M160 116H178V134H160ZM186 102H204V134H186ZM212 108H230V134H212Z" fill="#a183a6" />
      <path d="M238 84H256V134H238Z" fill="#53336d" />
      <path d="M160 140H256V144H160Z" fill="#2e1a47" />
      <path d="M262 138H286V186L274 176 262 186Z" fill="#7a4353" />
      <circle cx="274" cy="134" r="18" fill="#ffb469" />
    </>
  ),
}
