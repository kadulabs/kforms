import { Icon, type IconName } from './parts.tsx'

interface Props<Name extends string> {
  /** What is chosen with it, for who does not see what is around. */
  label: string
  chosen: Name
  options: { name: Name; label: string; icon?: IconName; count?: number }[]
  onChange: (name: Name) => void
}

/** To choose what is seen, among a few things, all of them at hand. */
export const Switch = <Name extends string>({ label, chosen, options, onChange }: Props<Name>) => (
  <div className="switch" role="group" aria-label={label}>
    {options.map(({ name, label: each, icon, count }) => (
      <button
        key={name}
        type="button"
        className="switch__item"
        aria-pressed={name === chosen}
        onClick={() => onChange(name)}
      >
        {icon && <Icon name={icon} />}
        {each}
        {count !== undefined && (
          <>
            {' '}
            <span>{count}</span>
          </>
        )}
      </button>
    ))}
  </div>
)
