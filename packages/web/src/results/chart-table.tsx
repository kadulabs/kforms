/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role --
   Its rows and its cells are not drawn as the ones of a table, and then some browsers forget that it is a table. */
import type { ReactNode } from 'react'

interface Children {
  children: ReactNode
}

interface ChartTableProps extends Children {
  className: string
  /** The identifier of the heading that says what it is. */
  labelledBy: string
  /** One `Heading` for each column. */
  headings: ReactNode
  /** If not, they are only for who listens to them. */
  hasHeadings?: boolean
}

/** Each chart is a table, that also has its bars: what is seen and what is listened to are the same. */
export const ChartTable = ({
  className,
  labelledBy,
  headings,
  hasHeadings = false,
  children,
}: ChartTableProps) => (
  <table className={className} role="table" aria-labelledby={labelledBy}>
    <thead className={hasHeadings ? undefined : 'visually-hidden'} role="rowgroup">
      <tr role="row">{headings}</tr>
    </thead>
    <tbody role="rowgroup">{children}</tbody>
  </table>
)

export const Heading = ({ children }: Children) => (
  <th role="columnheader" scope="col">
    {children}
  </th>
)

interface RowProps extends Children {
  /** Its number, if they are not all of the same colour. */
  tone?: number | undefined
  /** Another one is chosen. */
  isOut?: boolean | undefined
}
export const Row = ({ tone, isOut = false, children }: RowProps) => (
  <tr
    role="row"
    className={
      [tone !== undefined && `tone--${tone}`, isOut && 'is-out'].filter(Boolean).join(' ') || undefined
    }
  >
    {children}
  </tr>
)

/** What the row is about, and its bar. */
export const RowName = ({ children }: Children) => (
  <th role="rowheader" scope="row">
    {children}
  </th>
)

/** `span` is how many columns it takes. */
export const Cell = ({ className, span, children }: Children & { className?: string; span?: number }) => (
  <td role="cell" className={className} colSpan={span}>
    {children}
  </td>
)
