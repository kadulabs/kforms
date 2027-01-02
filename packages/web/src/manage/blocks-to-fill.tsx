import type { Page, Question } from '@kaduforms/core'
import type { ReactNode } from 'react'
import { blockClass, NoticeMark } from '../fill/notice.tsx'
import { Handouts } from '../fill/handouts.tsx'
import { Picture } from '../fill/picture.tsx'
import { MoreHelp } from '../fill/more-help.tsx'
import { LongText } from '../fill/rich-text.tsx'
import { VideoFigure } from '../fill/video.tsx'

interface Props {
  /** With only what is seen. */
  page: Page
  /** Each one of its questions. */
  children: (question: Question) => ReactNode
}

/** A page of a form inside the one of a submission, to write in it. */
export const BlocksToFill = ({ page, children }: Props) =>
  page.blocks.map((block) => (
    <section
      key={block.id}
      className={blockClass(block)}
      {...(block.title && { 'aria-labelledby': `block-${block.id}` })}
    >
      <NoticeMark block={block} />
      {block.title && (
        <h4 className="block__title" id={`block-${block.id}`}>
          {block.title}
        </h4>
      )}
      {block.description && (
        <LongText className="block__description" text={block.description} marks={block.format?.description} />
      )}
      <MoreHelp part={block.id} name={block.title} text={block.moreHelp} marks={block.format?.moreHelp} />
      {block.image && <Picture image={block.image} />}
      {block.video && <VideoFigure video={block.video} />}
      {block.documents && <Handouts documents={block.documents} />}
      <div className="questions">{block.questions.map(children)}</div>
    </section>
  ))
