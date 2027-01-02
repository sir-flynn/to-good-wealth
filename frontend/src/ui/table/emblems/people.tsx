import type { ReactNode } from 'react'
import type { EmblemGroup } from './group'

/** Drawn 120 square, and set in the middle of the field on a floor that runs right across. */
const on = (drawn: ReactNode) => <g transform="translate(120) scale(1.6667)"><path d="M-72 98H192V120H-72Z" fill="#7a4353" />{drawn}</g>

/** Whoever counts on somebody, calls, writes or asks. */
export const people: EmblemGroup = {
  coats: on(<>
    <path d="M8 18H112V28H8Z" fill="#bc9a66" />
    <path d="M28 28h6v10l12 10v38H16V48l12-10ZM57 28h6v10l12 10v38H45V48l12-10ZM86 28h6v10l12 10v38H74V48l12-10Z" fill="#f4e9ef" />
    <path d="M45 48 60 38 75 48V86H45Z" fill="#ffb469" />
    <path d="M59 52h3v34h-3ZM30 52h3v34h-3ZM88 52h3v34h-3Z" fill="#2e1a47" />
  </>),
  boiler: on(<>
    <path d="M50 0h8v20h-8ZM66 0h8v20h-8ZM40 86h7v12h-7ZM57 86h7v12h-7ZM74 86h7v12h-7Z" fill="#bc9a66" />
    <path d="M30 16H90V88H30Z" fill="#f4e9ef" />
    <circle cx="60" cy="40" r="13" fill="#2e1a47" />
    <path d="M58 40 67 30l3 3-8 10Z" fill="#ffb469" />
    <path d="M42 66H78V78H42Z" fill="#a183a6" />
  </>),
  suitcase: on(<>
    <path d="M44 24H76V42H68V32H52V42H44Z" fill="#f4e9ef" />
    <path d="M18 40H102V98H18Z" fill="#bc9a66" />
    <path d="M32 40h9v58h-9ZM79 40h9v58h-9Z" fill="#2e1a47" />
    <path d="M52 58H70V74H52Z" fill="#fbf6ea" />
  </>),
  scooter: on(<>
    <path d="M28 22H52V29H44L58 78H92V86H52L37 29H28Z" fill="#f4e9ef" />
    <path d="M22 20H40V30H22Z" fill="#ffb469" />
    <circle cx="48" cy="88" r="11" fill="#bc9a66" /><circle cx="94" cy="88" r="11" fill="#bc9a66" />
    <circle cx="48" cy="88" r="4" fill="#2e1a47" /><circle cx="94" cy="88" r="4" fill="#2e1a47" />
  </>),
  'town clock': on(<>
    <path d="M38 34 60 8 82 34Z" fill="#bc9a66" />
    <path d="M42 34H78V98H42ZM12 66H42V98H12ZM78 66H108V98H78Z" fill="#f4e9ef" />
    <circle cx="60" cy="51" r="12" fill="#2e1a47" />
    <path d="M58 42h4v8h7v4H58Z" fill="#ffb469" />
    <path d="M54 76H66V98H54ZM22 76h9v10h-9ZM89 76h9v10h-9Z" fill="#a183a6" />
  </>),
  'piggy bank': on(<>
    <circle cx="62" cy="16" r="11" fill="#ffb469" />
    <path d="M30 84h13v14H30ZM76 84h13v14H76ZM30 38 46 34 42 50H28Z" fill="#a183a6" />
    <path d="M22 62a40 29 0 0 1 80 0 40 29 0 0 1-78 9H12V54Z" fill="#f4e9ef" />
    <path d="M50 36H76V41H50ZM32 56h6v6h-6Z" fill="#2e1a47" />
  </>),
  cups: on(<>
    <path d="M14 52H52V76a14 14 0 0 1-14 14H28a14 14 0 0 1-14-14ZM68 52H106V76a14 14 0 0 1-14 14H82a14 14 0 0 1-14-14Z" fill="#f4e9ef" />
    <path d="M8 90H58V98H8ZM62 90H112V98H62Z" fill="#bc9a66" />
    <path d="M19 57H47V63H19ZM73 57H101V63H73Z" fill="#2e1a47" />
    <path d="M30 24h6v20h-6ZM84 24h6v20h-6Z" fill="#ffb469" />
  </>),
  telephone: on(<>
    <path d="M10 20H110V48H84V37H36V48H10Z" fill="#bc9a66" />
    <path d="M40 45H80L102 98H18Z" fill="#f4e9ef" />
    <circle cx="60" cy="74" r="16" fill="#2e1a47" /><circle cx="60" cy="74" r="6" fill="#ffb469" />
  </>),
  microphone: on(<>
    <path d="M44 12H76V60H44Z" fill="#bc9a66" />
    <path d="M44 24H76V29H44ZM44 36H76V41H44Z" fill="#2e1a47" />
    <path d="M32 44h7v22H81V44h7V73H64V90H82V98H38V90H56V73H32Z" fill="#f4e9ef" />
  </>),
  wheel: on(<>
    <circle cx="60" cy="54" r="44" fill="#bc9a66" /><circle cx="60" cy="54" r="36" fill="#2e1a47" />
    <path d="M60 54 49 20a36 36 0 0 1 22 0ZM60 54 96 48a36 36 0 0 1-7 27ZM60 54 50 89a36 36 0 0 1-20-15ZM60 54 24 52a36 36 0 0 1 10-24Z" fill="#a183a6" />
    <circle cx="60" cy="54" r="14" fill="#bc9a66" /><circle cx="83" cy="31" r="6" fill="#fbf6ea" />
  </>),
  flags: on(<>
    <path d="M18 14h6v84h-6ZM96 14h6v84h-6Z" fill="#bc9a66" />
    <path d="M24 18H56L48 33 56 48H24Z" fill="#ffb469" /><path d="M96 18H64L72 33 64 48H96Z" fill="#f4e9ef" />
  </>),
  clock: on(<>
    <path d="M34 86H48V102H34ZM72 86H86V102H72Z" fill="#f4e9ef" />
    <circle cx="60" cy="54" r="42" fill="#bc9a66" /><circle cx="60" cy="54" r="34" fill="#fbf6ea" />
    <path d="M60 54V20A34 34 0 0 1 94 54Z" fill="#ffb469" /><path d="M57 28h6V51H83V57H57Z" fill="#2e1a47" />
  </>),
  parcel: on(<>
    <path d="M20 36H100V98H20Z" fill="#bc9a66" />
    <path d="M55 36H65V98H55ZM20 60H100V68H20Z" fill="#f4e9ef" />
    <path d="M57 36 34 30 42 16ZM63 36 86 30 78 16Z" fill="#ffb469" />
  </>),
  ribbon: on(<>
    <path d="M38 8H56L66 46H52ZM82 8H64L54 46H68Z" fill="#a183a6" />
    <circle cx="60" cy="66" r="26" fill="#bc9a66" /><circle cx="60" cy="66" r="18" fill="#ffb469" />
    <path d="M60 52 73 66 60 80 47 66Z" fill="#7a4353" />
  </>),
  bee: on(<>
    <ellipse cx="46" cy="36" rx="13" ry="20" fill="#f4e9ef" transform="rotate(-24 46 36)" /><ellipse cx="74" cy="36" rx="13" ry="20" fill="#f4e9ef" transform="rotate(24 74 36)" />
    <ellipse cx="60" cy="66" rx="36" ry="23" fill="#ffb469" />
    <path d="M44 45.5h9v41h-9ZM66 43.5h9v45h-9Z" fill="#2e1a47" /><path d="M95 62 108 66 95 70Z" fill="#bc9a66" />
  </>),
}
