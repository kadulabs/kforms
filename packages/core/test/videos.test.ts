import { describe, expect, test } from 'vitest'
import {
  compareForms,
  type Form,
  mistakeText,
  newForm,
  readForm,
  reviewForm,
  type Video,
  videoSourceOf,
} from '../src/index.ts'

const youtube = 'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ'
const vimeo = 'https://player.vimeo.com/video/1084537'

describe('where a video is', () => {
  test.each([
    ['https://www.youtube.com/watch?v=aqz-KE-bpKQ&list=abc', `${youtube}?rel=0&autoplay=1`],
    [' https://youtu.be/aqz-KE-bpKQ?si=x&t=95 ', `${youtube}?rel=0&start=95&autoplay=1`],
    ['https://m.youtube.com/watch?v=aqz-KE-bpKQ&t=1m30s', `${youtube}?rel=0&start=90&autoplay=1`],
    ['https://www.youtube.com/shorts/aqz-KE-bpKQ', `${youtube}?rel=0&autoplay=1`],
    ['https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?start=5', `${youtube}?rel=0&start=5&autoplay=1`],
    ['https://vimeo.com/1084537', `${vimeo}?dnt=1&autoplay=1`],
    ['https://vimeo.com/1084537/913062c8ff', `${vimeo}?h=913062c8ff&dnt=1&autoplay=1`],
    ['https://player.vimeo.com/video/1084537?h=913062c8ff', `${vimeo}?h=913062c8ff&dnt=1&autoplay=1`],
    ['https://vimeo.com/channels/staffpicks/1084537', `${vimeo}?dnt=1&autoplay=1`],
  ])('%s has a player', (written, address) => {
    expect(videoSourceOf(written)).toMatchObject({ kind: 'frame', address })
  })

  test.each([
    ['https://video.example.org/edificio.mp4', 'file', 'video.example.org'],
    ['https://www.example.org/a/Visita.WebM?token=1', 'file', 'example.org'],
    ['https://video.example.org/edificio', 'page', 'video.example.org'],
    // They are of those webs, but they are not a video.
    ['https://www.youtube.com/@canal', 'page', 'youtube.com'],
    ['https://www.youtube.com/watch?v=<script>', 'page', 'youtube.com'],
    ['https://vimeo.com/about', 'page', 'vimeo.com'],
    // It only looks like one of them.
    ['https://youtube.com.example.org/watch?v=aqz-KE-bpKQ', 'page', 'youtube.com.example.org'],
  ])('%s is a %s of %s', (written, kind, site) => {
    expect(videoSourceOf(written)).toMatchObject({ kind, site })
  })

  test.each([
    '',
    'edificio.mp4',
    'youtube.com/watch?v=aqz-KE-bpKQ',
    'http://video.example.org/edificio.mp4',
    'javascript:alert(1)//.mp4',
    'https://localhost/a.mp4',
    'https://ines:clave@example.org/a.mp4',
  ])('«%s» is not a whole address', (written) => {
    expect(videoSourceOf(written)).toBeUndefined()
  })
})

const formWith = (video?: Video): Form => ({
  ...newForm('El edificio'),
  pages: [
    {
      id: 'page',
      title: '',
      blocks: [
        {
          id: 'block',
          ...(video && { video }),
          questions: [{ id: 'what', type: 'text', label: '¿Qué falta?', ...(video && { video }) }],
        },
      ],
    },
  ],
})

test('a block and a question can have one, that says where it is and what it is about', () => {
  const form = formWith({ url: 'https://youtu.be/aqz-KE-bpKQ', title: 'Un paseo', transcript: 'Hola.' })
  expect(readForm(form)).toEqual({ form })
  expect(reviewForm(form)).toEqual([])
  expect(compareForms(formWith(), form)).toMatchObject({
    changed: [{ different: ['video'] }],
    different: ['parts'],
  })

  const blank = formWith({ url: 'http://example.org', title: ' ' })
  expect(readForm(blank)).toEqual({ form: blank })
  expect(reviewForm(blank).map(mistakeText)).toEqual([
    'pages[0].blocks[0].video.url: falta la dirección, o no empieza por «https://».',
    'pages[0].blocks[0].video.title: falta decir de qué trata.',
    'pages[0].blocks[0].questions[0].video.url: falta la dirección, o no empieza por «https://».',
    'pages[0].blocks[0].questions[0].video.title: falta decir de qué trata.',
  ])
})
