import { notFound } from 'next/navigation'

// Any address that matches nothing else gets the designed 404 in the visitor's language.
export default function Missing() { notFound() }
