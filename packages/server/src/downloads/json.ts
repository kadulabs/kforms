import type { Download } from './index.ts'

/** All that is kept, as it is kept, with what is needed to understand it. */
export function writeJson({ slug, table: { versions }, submissions }: Download): string {
  return JSON.stringify(
    {
      slug,
      versions: [...versions].map(([version, form]) => ({ version, form })),
      submissions: submissions.map(
        ({ number, submittedAt, startedAt, changedAt, isTimeOver, person, language, version, answers }) => ({
          number,
          submittedAt,
          ...(startedAt && { startedAt }),
          ...(changedAt && { changedAt }),
          ...(isTimeOver && { isTimeOver }),
          person,
          language,
          version,
          answers,
        }),
      ),
    },
    undefined,
    2,
  )
}
