import { Icon, type IconName } from './parts.tsx'

interface Props {
  icon: IconName
  /** Its name, that is also seen with the mouse over it. */
  label: string
  /** The name for who does not see what is around, if it needs to say more. */
  longLabel?: string
  className?: string
  /** It keeps the focus: with `disabled`, who uses the keyboard would lose its place at the last step. */
  isDisabled?: boolean
  onPress: () => void
}

/** A button with only a drawing. */
export const IconButton = ({
  icon,
  label,
  longLabel = label,
  className = '',
  isDisabled = false,
  onPress,
}: Props) => (
  <button
    type="button"
    className={`icon-button ${className}`}
    title={label}
    aria-label={longLabel}
    aria-disabled={isDisabled || undefined}
    onClick={isDisabled ? undefined : onPress}
  >
    <Icon name={icon} />
  </button>
)
