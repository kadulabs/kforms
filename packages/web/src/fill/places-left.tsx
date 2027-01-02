import { formatNumber, type Option } from '@kaduforms/core'
import { useWords } from '../words/reading-in.tsx'

/** Nobody else can choose it. */
export const isTaken = ({ places }: Option) => places === 0

/** To say how many people still can choose an option. */
export function usePlacesLeft() {
  const { fill, language } = useWords()
  return (places: number) =>
    places === 0 ? fill.places.full : fill.places.left(formatNumber(places, language), places === 1)
}

export function PlacesLeft({ places }: { places: number }) {
  const say = usePlacesLeft()
  return <span className="option__places">{say(places)}</span>
}
