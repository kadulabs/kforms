import { formatNumber, type Option } from '@kaduforms/core'
import { useWords } from '../words/reading-in.tsx'

/** Nobody else can choose it. */
export const isTaken = ({ places }: Option) => places === 0

interface Props {
  places: number
  /** Only one submission is awaited of each option: if there are none left, it is because it has arrived. */
  isOnce: boolean
}

/** To say how many people still can choose an option. */
export function usePlacesLeft() {
  const { fill, language } = useWords()
  return ({ places, isOnce }: Props) =>
    places > 0
      ? fill.places.left(formatNumber(places, language), places === 1)
      : isOnce
        ? fill.places.answered
        : fill.places.full
}

export function PlacesLeft(props: Props) {
  const say = usePlacesLeft()
  return <span className="option__places">{say(props)}</span>
}
