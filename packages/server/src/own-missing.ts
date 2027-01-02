import type { MissingForm } from '@kaduforms/api'
import {
  expectedOptions,
  expectingIn,
  type Form,
  inItsLanguages,
  labelKeyOf,
  questionsOf,
} from '@kaduforms/core'
import type { Database } from './database.ts'
import { state } from './forms.ts'
import { givenFor } from './reminders.ts'

interface Row {
  slug: string
  closesAt: Date | null
  form: Form
  /** The options of each question that have not arrived. */
  missing: { question: string; option: string }[]
}

/**
 * What somebody is in charge of and has not arrived, in the forms that can be answered now. First, the one that closes before. Its
 * address has to be checked: if not, anybody could say that it is its own.
 */
export async function listMissing(database: Database, personId: string): Promise<MissingForm[]> {
  const { rows } = await database.query<Row>(
    `with mine as (
      select in_charge.form_id, question, option
      from users join in_charge on in_charge.email = lower(users.email) join forms on forms.id = form_id
      where users.id = $1 and is_email_verified and trashed_at is null and ${state} = 'open'
        and not exists (select from not_needed
          where (not_needed.form_id, not_needed.question, not_needed.option) = (in_charge.form_id, in_charge.question, in_charge.option))
    ), arrived as (
      select distinct asked.form_id, question, given.option #>> '{}' as option
      from (select distinct form_id, question from mine) as asked
        join submissions on submissions.form_id = asked.form_id
        cross join lateral jsonb_path_query(answers -> question, 'lax $[*].option') as given (option)
      where state is distinct from 'denied' and state is distinct from 'withdrawn'
    ), missing as (
      select form_id, jsonb_agg(jsonb_build_object('question', question, 'option', option)) as missing
      from (select * from mine except select * from arrived) as rest group by form_id
    )
    select slug, closes_at as "closesAt", definition as form, missing
    from missing join forms on forms.id = form_id
      join form_versions on form_versions.form_id = forms.id and number = published_version
    order by closes_at nulls last, lower(definition ->> 'title'), slug`,
    [personId],
  )
  return rows.flatMap(({ slug, closesAt, form, missing }) => {
    const all = questionsOf(form.pages)
    // Only what is still awaited: who was in charge of something that is no longer in the form stays there.
    const questions = expectingIn(all).map((question) => ({
      ...question,
      options: expectedOptions(question).filter(({ id }) =>
        missing.some((each) => each.question === question.id && each.option === id),
      ),
    }))
    const options = questions.flatMap(({ id: question, options: some }) =>
      some.map(({ id, label }) => ({
        label,
        key: labelKeyOf(question, id),
        given: new URLSearchParams(givenFor(all, question, id)).toString(),
      })),
    )
    if (options.length === 0) return []
    const { language, title, translations } = form
    // Of the translations, only the ones of these texts.
    const said = inItsLanguages({
      language,
      title,
      ...(translations && { translations }),
      pages: [{ id: 'page', title: '', blocks: [{ id: 'block', questions }] }],
    })
    return {
      slug,
      language,
      title,
      ...(said.translations && { translations: said.translations }),
      ...(closesAt && { closesAt: closesAt.toISOString() }),
      options,
    }
  })
}
