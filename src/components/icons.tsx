// One small set, drawn on a 20 px grid with the same 1.5 px stroke.
const base = { width: 20, height: 20, viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

export const PhoneIcon = () => <svg {...base}><path d="M4.2 3.2h2.9l1.4 3.6-1.8 1.4a9.6 9.6 0 0 0 5.1 5.1l1.4-1.8 3.6 1.4v2.9c0 .6-.5 1-1.1 1A12.6 12.6 0 0 1 3.200 4.300c0-.6.4-1.100 1-1.100Z" /></svg>
export const TelegramIcon = () => <svg {...base}><path d="m2.800 9.600 14-5.900-2.300 12.800-4.700-3.500-2.500 2.600-.5-4.400 6.500-5" /></svg>
export const MailIcon = () => <svg {...base}><path d="M2.800 4.800h14.400v10.400H2.800z" /><path d="m3.200 5.300 6.800 5.400 6.800-5.400" /></svg>
export const InstagramIcon = () => <svg {...base}><rect x="3" y="3" width="14" height="14" rx="4" /><circle cx="10" cy="10" r="3.200" /><path d="M14 6h.01" /></svg>
