// What there is of a submission in other tables, such as its notes or what has been done with it.

export interface KeptApart {
  /** How its rows are gathered in only one value. */
  what: string
  from: string
}

/** In a query that has the submission. Only for a few of them: each one is looked for by itself. */
export const ofThis = ({ what, from }: KeptApart): string =>
  `(select ${what} from ${from} where submission_id = submissions.id)`

/** To add them to a query of all the submissions of a form, that is `$1`, each one with its name. They are looked for only once. */
export const ofAll = (all: Record<string, KeptApart>): string =>
  Object.entries(all)
    .map(
      ([name, { what, from }]) =>
        `left join (select submission_id, ${what} as "${name}" from ${from}
          where submission_id in (select id from submissions where form_id = $1) group by submission_id
        ) as "of_${name}" on "of_${name}".submission_id = submissions.id`,
    )
    .join('\n')
