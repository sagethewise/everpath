/** Faction emblems drawn for Everpath. One colour, so they follow the text colour of the control they sit in. */
type Props={size?:number};
export function AllianceMark({size=20}:Props){return <svg width={size} height={size} viewBox="0 0 64 64" fill="currentColor" fillRule="evenodd" aria-hidden="true" focusable="false">
 <path d="M32 1 39 9 48 5 50 15 60 15 56 25 63 32 55 38 58 48 48 49 45 58 38 56 32 63 26 56 19 58 16 49 6 48 9 38 1 32 8 25 4 15 14 15 16 5 25 9ZM16 22 19 32 28 34 27 28ZM48 22 45 32 36 34 37 28ZM27 40 32 46 37 40 35 38H29ZM20 41 25 52 30 53V48ZM44 41 39 52 34 53V48Z"/>
</svg>}
export function HordeMark({size=20}:Props){return <svg width={size} height={size} viewBox="0 0 64 64" fill="currentColor" aria-hidden="true" focusable="false">
 <path d="M23 3C15 6 9 12 7 20L0 17 4 32 0 46 7 43C10 52 17 58 26 60L32 64 38 60C47 58 54 52 57 43L64 46 60 32 64 17 57 20C55 12 49 6 41 3L43 13C49 17 52 24 52 31 52 42 43 51 32 51 21 51 12 42 12 31 12 24 15 17 21 13Z"/>
 <path d="M32 0 38 15 35 24 43 19 47 30 40 41 36 36 32 46 28 36 24 41 17 30 21 19 29 24 26 15Z"/>
</svg>}
