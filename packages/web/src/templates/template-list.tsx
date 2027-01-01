import { questionsOf } from '@kaduforms/core'
import { Link } from 'react-router'
import { useOpenCollection } from '../manage/creation.ts'
import { messages } from '../messages.ts'
import { type Template, templateUses } from './index.ts'

const text = messages.templates

/** The templates, by what they are for. Each one is seen before it is used. */
export function TemplateList({ templates }: { templates: readonly Template[] }) {
  const { query } = useOpenCollection()
  return (
    <div className="templates">
      {templateUses.map((use) => (
        <div key={use} className="templates__group">
          <h3 className="templates__use" id={`use-${use}`}>
            {text.uses[use]}
          </h3>
          <ul className="form-list" aria-labelledby={`use-${use}`}>
            {templates
              .filter((each) => each.use === use)
              .map(({ name, form, delivered }) => (
                <li key={name} className="form-list__item">
                  <Link className="form-list__link" to={`/manage/new/${name}${query}`}>
                    {form.title}
                  </Link>
                  <p className="form-list__summary">{form.summary}</p>
                  <p className="templates__count">
                    {text[delivered ? 'data' : 'questions'](questionsOf(form.pages).length)}
                  </p>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
