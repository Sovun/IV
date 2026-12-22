import { Commissioner } from 'next/font/google'

// One family, two cuts. FLAR and VOLM open the stroke ends like a chisel cut (display); at zero it is a
// plain, quiet sans (text and UI). Full Ukrainian Cyrillic.
export const commissioner = Commissioner({ subsets: ['latin', 'cyrillic'], axes: ['FLAR', 'VOLM'], variable: '--font-commissioner', display: 'swap' })
