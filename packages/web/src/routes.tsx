import type {
  Allowlist,
  ByEmail,
  NextFormDraft,
  NextFormList,
  Reply,
  RemovalList,
  SectionChoices,
  WrittenLetter,
} from '@kaduforms/api'
import { isToPractise } from './manage/practice.ts'
import type { OneToWrite } from './sheet/deliver-one.tsx'
import {
  type LoaderFunctionArgs,
  Outlet,
  replace,
  type RouteObject,
  ScrollRestoration,
  type ShouldRevalidateFunctionArgs,
} from 'react-router'
import {
  getAllowlist,
  getByEmail,
  getDiscarded,
  getAttempt,
  getChangeable,
  getCorrectable,
  getCorrections,
  getDraft,
  getEditingNow,
  getDoubts,
  getExpected,
  getForm,
  getForms,
  getManagedSection,
  getManagedSections,
  getSection,
  getSectionChoices,
  getFormToReview,
  getHandover,
  getHandoverChoices,
  getInstallation,
  getInvitation,
  getInvitations,
  getLetter,
  getLetterOfReply,
  getOwnLetter,
  getMailingProposal,
  getManagedForm,
  getManagedForms,
  getMembers,
  getNextForm,
  getNextForms,
  getPublicResults,
  getReply,
  getPublicResultsState,
  getRemovals,
  getInbox,
  getReportedForms,
  getReminderProposal,
  getResults,
  getResultsToPublish,
  getSession,
  getSharedTemplate,
  getOwnSubmission,
  getOwnSubmissions,
  getSubmission,
  getSubmissions,
  getTeamSheet,
  getDeliverySheet,
  getTrash,
  getVersion,
  getVersions,
  getWritten,
  previewRegrading,
  statusOf,
} from './api.ts'
import { type Form, languagesOf, offeredScore, type Told, withoutKeys, wordLanguageOf } from '@kaduforms/core'
import { moveDraft, placeOf } from './fill/draft.ts'
import {
  EmbeddedFormPage,
  EmbeddedNotFound,
  EmbeddedProblem,
  EmbeddedSentPage,
} from './fill/embedded-pages.tsx'
import {
  reportedTrialAddress,
  sharedTrialAddress,
  templateTrialAddress,
  type OpenedChange,
  type Trial,
  trialAddress,
  versionTrialAddress,
} from './fill/filling.ts'
import type { ToRemind } from './invite/remind-page.tsx'
import { questionIn, readExpectedView, writeExpectedView } from './manage/expected-view.ts'
import type { ToRemindWhoIsInCharge } from './manage/remind-in-charge-page.tsx'
import type { OpenedShare } from './share/share-page.tsx'
import { ChangePage, formOf, FormPage, type Opened, TrialPage } from './fill/form-page.tsx'
import { takeInvitation } from './fill/invited.ts'
import { attempts, invitationCodes } from './fill/kept.ts'
import { type Invited, NoMoreEmails } from './fill/no-more-emails.tsx'
import { takeLink } from './fill/prefilled.ts'
import { loadPaperWords } from './paper/words/load.ts'
import type { OpenedPaper } from './paper/paper-page.tsx'
import type { Presentation } from './present/present-page.tsx'
import { SentPage, TrialSentPage } from './fill/sent-page.tsx'
import type { Beginnings } from './manage/new-form.tsx'
import type * as ManagePages from './manage/pages.ts'
import type * as OwnPages from './own/pages.ts'
import { readFilter } from './results/filter.ts'
import type * as PublicPages from './results/public-pages.ts'
import type { ToReport } from './reports/report-page.tsx'
import type { ToPublish } from './publish/publish-page.tsx'
import type { ToChoose } from './settings/next-form-page.tsx'
import type { OpenedVersions } from './publish/versions-page.tsx'
import type { OpenedResults } from './results/results-page.tsx'
import { Home } from './pages/home.tsx'
import { SectionPage } from './pages/section-page.tsx'
import { loadResultWords } from './results/words/load.ts'
import type { Template } from './templates/index.ts'
import type { OpenedTemplate } from './templates/template-page.tsx'
import { prepareLanguage, takeLanguage, wordLanguageIn } from './words/choice.ts'
import { preparePages } from './words/pages.tsx'
import { loadWords } from './words/load.ts'
import { Loading, LoadError, NotFound, Problem } from './pages/problem.tsx'

/** The pages that go inside the ones of another web. The server lets only these ones. */
const embedded = '/embed'

/**
 * A form can be asked for with an address that it had before, or with its short one. Then the browser goes to the one that it has
 * now. `before` is what goes before it.
 */
async function openForm(slug: string, signal: AbortSignal, before = ''): Promise<Opened> {
  const form = await getForm(slug, signal)
  takeLink(`${before}/${slug}`, form.slug)
  if (form.slug !== slug) invitationCodes.move(slug, form.slug)
  const personId = 'reason' in form ? form.personId : form.respondent?.id
  if (form.slug !== slug) {
    moveDraft(slug, form.slug)
    if (personId) moveDraft(placeOf(slug, personId), placeOf(form.slug, personId))
    throw replace(`${before}/${form.slug}`)
  }
  // It may have been begun before the form asked for the account.
  if (personId) moveDraft(slug, placeOf(slug, personId))
  return { form, address: `${before}/${slug}`, place: placeOf(slug, personId) }
}

/** With a time limit, the attempt that this browser has begun, or the one that its person has begun in another one. */
async function openToAnswer(slug: string, signal: AbortSignal, before?: string): Promise<Opened> {
  const opened = await openForm(slug, signal, before)
  const { form, place } = opened
  const kept = attempts.find(place)
  const id = 'minutes' in form ? (form.attempt ?? kept) : kept
  if (!id) return opened
  const attempt = await getAttempt(id, signal)
  if (attempt) attempts.keep(place, id)
  else attempts.forget(place)
  return { ...opened, attempt }
}

/** With the words of its language, that can come in the address. */
async function inItsLanguage(
  open: typeof openForm,
  { params, request }: LoaderFunctionArgs,
  before?: string,
): Promise<Opened> {
  takeLanguage(request)
  takeInvitation(request, params.slug!)
  const opened = await open(params.slug!, request.signal, before)
  await prepareLanguage(formOf(opened))
  return opened
}

/** What the link has stays in the address: without it, this page would not know whose emails they are. */
async function openInvitation({ request }: LoaderFunctionArgs): Promise<Invited> {
  takeLanguage(request)
  const code = new URL(request.url).searchParams.get('i') ?? ''
  const invitation = await getInvitation(code, request.signal)
  await prepareLanguage(invitation)
  return { code, invitation }
}

/**
 * What somebody is writing, as who answers will see it: also what is said of who it is. Or one of its versions, with what is
 * decided now of who answers.
 */
async function openTrial(slug: string, request: Request, version?: string): Promise<Trial> {
  const [{ form: written }, managed, { person }] = await Promise.all([
    version ? getVersion(slug, version, request) : getDraft(slug, request),
    getManagedForm(slug, request),
    getSession(request),
  ])
  const {
    closesAt,
    timeLimit: minutes,
    needsAccount,
    isAnonymous,
    isOnce,
    allowsChanges,
    finalMessage,
    finalMessageIn,
    offersAnother,
    sendsCopy,
    notified,
    told,
    isToldLater,
    takesDoubts,
  } = managed
  const score = offeredScore(written, told, { isToldLater, isPractice: isToPractise(managed) })
  const isTold = score && told !== 'nothing' && !isToldLater
  const finish = {
    isNamed: needsAccount && !isAnonymous,
    canChange: needsAccount && !isAnonymous && allowsChanges && !minutes && !isTold,
    ...(finalMessage && { message: finalMessage, messageIn: finalMessageIn }),
    offersAnother: offersAnother && !(needsAccount && isOnce),
    ...(score?.isLater && { isScoreLater: true }),
    ...(sendsCopy && notified !== undefined && needsAccount && !isAnonymous && { copyTo: person.email }),
  }
  const form = withoutKeys(written)
  await prepareLanguage(form, { isTrial: true })
  const respondent = needsAccount && { id: '', ...person, isAnonymous, isOnce }
  const said = {
    ...(closesAt && { closesAt }),
    ...(respondent && { respondent }),
    ...(score && { score }),
  }
  const sendsEmail = notified !== undefined
  const to = needsAccount && sendsEmail && { to: person.email }
  const doubts = takesDoubts && (needsAccount || sendsEmail) && { isKnown: needsAccount, ...to, own: [] }
  return {
    address: version ? versionTrialAddress(slug, version) : trialAddress(slug),
    form,
    // What is told later is not told now, although who tries it knows it.
    quiz: { form: written, told: score?.isLater ? 'nothing' : told },
    sendsEmail,
    finish,
    ...said,
    ...(doubts && { doubts }),
    ...(minutes && { timed: { ...form, slug, ...said, minutes, available: minutes } }),
  }
}

/** The templates are many texts, that only who creates a form needs. */
const getTemplates = async () => (await import('./templates/index.ts')).templates

async function openBeginnings({ request }: LoaderFunctionArgs): Promise<Beginnings> {
  const [own, templates] = await Promise.all([getManagedForms(request), getTemplates()])
  return { ...own, templates }
}

/** If there is none with that name, the ones that there are. */
async function openTemplate({ params }: LoaderFunctionArgs): Promise<Template> {
  const found = (await getTemplates()).find(({ name }) => name === params.template)
  if (!found) throw replace('/manage/new')
  return found
}

async function openTemplateTrial(args: LoaderFunctionArgs): Promise<Trial> {
  const { name, form } = await openTemplate(args)
  return toTry(form, templateTrialAddress(name))
}

/** It has no settings: nobody has decided yet who is going to answer it, nor what it is told then. */
async function toTry(form: Form, address: string, told: Told = 'marks'): Promise<Trial> {
  await prepareLanguage(form, { isTrial: true })
  return {
    address,
    form: withoutKeys(form),
    quiz: { form, told },
    score: offeredScore(form, told),
    finish: { isNamed: false, canChange: false, offersAnother: false },
  }
}

/** If its link has been cancelled, the page says it. */
async function openShared({ params, request }: LoaderFunctionArgs): Promise<OpenedTemplate> {
  const code = params.code!
  try {
    return { code, shared: await getSharedTemplate(code, request) }
  } catch (error) {
    if (statusOf(error) !== 404) throw error
    return { code }
  }
}

/** Its address is in an email, that somebody can open when it is too late. */
async function openHandover({ params, request }: LoaderFunctionArgs) {
  try {
    return await getHandover(params.slug!, request)
  } catch (error) {
    if (statusOf(error) !== 404) throw error
    return null
  }
}

/** What anybody can answer, for who has to decide whether there is something wrong with it. */
async function openReportedTrial({ params, request }: LoaderFunctionArgs): Promise<Trial> {
  const { slug, form } = await getFormToReview(params.slug!, request)
  // Its right answers do not come: nobody has to know them to decide it.
  return toTry(form, reportedTrialAddress(slug), 'nothing')
}

/** It can be told of one that cannot be answered now. */
async function openToReport({ params, request }: LoaderFunctionArgs): Promise<ToReport> {
  takeLanguage(request)
  const found = await getForm(params.slug!, request.signal)
  if (found.slug !== params.slug) throw replace(`/${found.slug}/report`)
  const { language, title, translations } = 'form' in found ? found.form : found
  const about = { language, title, ...(translations && { translations }) }
  await prepareLanguage(about)
  return { slug: found.slug, about }
}

async function openSharedTrial({ params, request }: LoaderFunctionArgs): Promise<Trial> {
  const { form } = await getSharedTemplate(params.code!, request)
  return toTry(form, sharedTrialAddress(params.code!))
}

async function openManagedForm(slug: string, request: Request) {
  const form = await getManagedForm(slug, request)
  if (form.slug !== slug) throw replace(`/manage/${form.slug}`)
  return form
}

const page =
  <Name extends keyof typeof ManagePages>(name: Name) =>
  async () =>
    (await import('./manage/pages.ts'))[name]
const publicPage = (name: keyof typeof PublicPages) => async () =>
  (await import('./results/public-pages.ts'))[name]
const ownPage = (name: keyof typeof OwnPages) => async () => (await import('./own/pages.ts'))[name]

/** It is read in the language in which it was answered. */
async function inItsOwnLanguage<Found extends Reply>(found: Found): Promise<Found> {
  await loadWords(wordLanguageIn(found.form, found.language ?? found.form.language))
  return found
}
const openOwn = async ({ params, request }: LoaderFunctionArgs) =>
  inItsOwnLanguage(await getOwnSubmission(params.number!, request))
const openReply = async ({ params, request }: LoaderFunctionArgs) =>
  inItsOwnLanguage(await getReply(params.code!, request.signal))

/** Also what goes at the foot of its sheets is in its language. */
async function toPrint(letter: Promise<WrittenLetter>): Promise<WrittenLetter> {
  const found = await letter
  const language = wordLanguageIn(found, found.language)
  await Promise.all([loadWords(language), loadPaperWords(language)])
  return found
}

/** If it cannot be changed, its own page says it. */
async function openToChange({ params, request }: LoaderFunctionArgs) {
  try {
    const found = await getChangeable(params.number!, request)
    await prepareLanguage(found.form, { before: found.language })
    return found
  } catch (error) {
    if (![404, 409, 410].includes(statusOf(error) ?? 0)) throw error
    throw replace(`/sent/${params.number}`)
  }
}

/** The same, with the link of who has sent it without its account. */
async function openToCorrect({ params, request }: LoaderFunctionArgs): Promise<OpenedChange> {
  const code = params.code!
  try {
    const found = await getCorrectable(code, request.signal)
    await prepareLanguage(found.form, { before: found.language })
    return { ...found, code }
  } catch (error) {
    if (![404, 409, 410].includes(statusOf(error) ?? 0)) throw error
    throw replace(`/reply/${code}`)
  }
}

/** It is for a room, so without what is around the other pages. If it has never been published, there is nothing to present. */
async function openPresentation({ params, request }: LoaderFunctionArgs): Promise<Presentation> {
  const managed = await getManagedForm(params.slug!, request)
  const { slug } = managed
  if (slug !== params.slug) throw replace(`/manage/${slug}/present`)
  // There, it is said why.
  if (managed.stopped?.hidesSubmissions) throw replace(`/manage/${slug}`)
  const results = await getResults(slug, request)
  if (!results.form) throw replace(`/manage/${slug}`)
  return { managed, results, form: results.form }
}

async function openShare({ params, request }: LoaderFunctionArgs): Promise<OpenedShare> {
  const [draft, invitations] = await Promise.all([
    getDraft(params.slug!, request),
    getInvitations(params.slug!, request),
  ])
  return { draft, invitations }
}

/** What is printed is what is published, in one of its languages. */
async function openPaper({ params, request }: LoaderFunctionArgs): Promise<OpenedPaper> {
  const [{ slug }, { published }] = await Promise.all([
    getManagedForm(params.slug!, request),
    getDraft(params.slug!, request),
  ])
  if (slug !== params.slug) throw replace(`/manage/${slug}/share/paper`)
  if (!published) throw replace(`/manage/${slug}/share`)
  const form = withoutKeys(published.form)
  const wanted = new URL(request.url).searchParams.get('lang')
  const language = languagesOf(form).find((each) => each === wanted) ?? form.language
  await Promise.all([loadWords, loadPaperWords].map((load) => load(wordLanguageIn(form, language))))
  return { slug, form, language }
}

/** Nobody can be invited to a form that is not published, or that is closed: the page before says it. */
async function openMailing({ params, request }: LoaderFunctionArgs, isReminder: boolean) {
  try {
    return await getMailingProposal(params.slug!, request, { isReminder })
  } catch (error) {
    if (statusOf(error) !== 409) throw error
    throw replace(`/manage/${params.slug}/share`)
  }
}

async function openReminder(args: LoaderFunctionArgs): Promise<ToRemind> {
  const [proposal, invitations] = await Promise.all([
    openMailing(args, true),
    getInvitations(args.params.slug!, args.request),
  ])
  return { proposal, invitations }
}

export interface OpenedSettings {
  allowlist: Allowlist
  removed: RemovalList
  next: NextFormList['next']
  /** The ones of the home page where it can go. */
  sections: SectionChoices['sections']
  /** Nothing if it cannot take what is sent by email. */
  byEmail?: ByEmail
}
async function openSettings({ params, request }: LoaderFunctionArgs): Promise<OpenedSettings> {
  const [allowlist, removed, { next }, { sections }, { byEmail }] = await Promise.all([
    getAllowlist(params.slug!, request),
    getRemovals(params.slug!, request),
    getNextForms(params.slug!, request),
    getSectionChoices(params.slug!, request),
    getByEmail(params.slug!, request),
  ])
  return { allowlist, removed, next, sections, ...(byEmail && { byEmail }) }
}

/** All the ones that somebody can answer, without this one nor the ones that already go after it. */
async function openToChooseNext({ params, request }: LoaderFunctionArgs): Promise<ToChoose> {
  const [{ forms }, { next }] = await Promise.all([
    getManagedForms(request),
    getNextForms(params.slug!, request),
  ])
  const apart = new Set([params.slug, ...next.map(({ slug }) => slug)])
  return { forms: forms.filter(({ slug, isDelivered }) => !isDelivered && !apart.has(slug)) }
}

async function openNext({ params, request }: LoaderFunctionArgs): Promise<NextFormDraft & { slug: string }> {
  return { ...(await getNextForm(params.slug!, params.next!, request)), slug: params.next! }
}

async function openPublishing({ params, request }: LoaderFunctionArgs): Promise<ToPublish> {
  const [draft, { people }] = await Promise.all([
    getDraft(params.slug!, request),
    getEditingNow(params.slug!, request),
  ])
  // Something else can be right in a questionnaire that has already been answered.
  const isQuiz = draft.form.quiz && draft.published?.form.quiz
  const regraded = isQuiz ? await previewRegrading(params.slug!, draft.form) : undefined
  return { draft, people, ...(regraded && { regraded }) }
}

async function openVersions({ params, request }: LoaderFunctionArgs): Promise<OpenedVersions> {
  const asked = Number(new URL(request.url).searchParams.get('page'))
  const [history, draft] = await Promise.all([
    getVersions(params.slug!, request, Number.isInteger(asked) && asked > 0 ? asked : 1),
    getDraft(params.slug!, request),
  ])
  return { history, draft }
}

async function openVersion({ params, request }: LoaderFunctionArgs) {
  try {
    return await getVersion(params.slug!, params.version!, request)
  } catch (error) {
    if (![400, 404].includes(statusOf(error) ?? 0)) throw error
    throw replace(`/manage/${params.slug}/versions`)
  }
}

/** Who only sees what they say together has it in another page, and its address is the one that everybody knows. */
async function openSubmissions({ params, request }: LoaderFunctionArgs) {
  try {
    return await getSubmissions(params.slug!, request)
  } catch (error) {
    if (statusOf(error) !== 403) throw error
    throw replace(`/manage/${params.slug}/results`)
  }
}

/** If it is not a questionnaire, there is nothing to correct. */
async function openCorrections({ params, request }: LoaderFunctionArgs) {
  const found = await getCorrections(params.slug!, params.question, request)
  if (!found.current) throw replace(`/manage/${params.slug}`)
  return found
}

async function openResults({ params, request }: LoaderFunctionArgs): Promise<OpenedResults> {
  const [results, { state }] = await Promise.all([
    getResults(params.slug!, request, readFilter(new URL(request.url).searchParams)),
    getPublicResultsState(params.slug!, request),
  ])
  return { results, ...(state && { state }) }
}

/** If nobody has answered yet, there is nothing to arrange. */
async function openToArrange({ params, request }: LoaderFunctionArgs) {
  const results = await getResults(params.slug!, request)
  if (!results.form) throw replace(`/manage/${params.slug}/results`)
  return results
}

/** Only one that who manages the form has written: what a person has sent is not changed there. */
async function openOneToWrite({ params, request }: LoaderFunctionArgs): Promise<OneToWrite> {
  const { slug, number } = params
  const [sheet, submission] = await Promise.all([
    getDeliverySheet(slug!, request),
    getSubmission(slug!, number!, request),
  ])
  if (!submission.deliveredTo || submission.request) throw replace(`/manage/${slug}/submissions/${number}`)
  return { sheet, submission }
}

/** With too few submissions there is nothing to choose, and the page before says it. */
async function openToPublish({ params, request }: LoaderFunctionArgs) {
  try {
    const found = await getResultsToPublish(params.slug!, request)
    await loadResultWords(wordLanguageOf(found.form.language))
    return found
  } catch (error) {
    if (statusOf(error) !== 409) throw error
    throw replace(`/manage/${params.slug}/results`)
  }
}

/** What has arrived and what is missing, if something is awaited now. */
async function openExpected({ params, request }: LoaderFunctionArgs) {
  const expected = await getExpected(params.slug!, request)
  if (expected.questions.length === 0) throw replace(`/manage/${params.slug}`)
  return expected
}

/** To write to who is in charge of what is missing. If nobody can answer now, the page before says it. */
async function openMissing(args: LoaderFunctionArgs): Promise<ToRemindWhoIsInCharge> {
  const slug = args.params.slug!
  const { questions } = await openExpected(args)
  const question = questionIn(questions, readExpectedView(new URL(args.request.url).searchParams))
  try {
    return { question, proposal: await getReminderProposal(slug, question.id, args.request) }
  } catch (error) {
    if (statusOf(error) !== 409) throw error
    throw replace(`/manage/${slug}/missing${writeExpectedView({ question: question.id })}`)
  }
}

/** The results that anybody can read. As a form, with the address that it has now. */
async function openPublicResults({ params, request }: LoaderFunctionArgs, before = '') {
  const results = await getPublicResults(params.slug!, request.signal)
  if ('slug' in results && results.slug !== params.slug) throw replace(`${before}/${results.slug}/results`)
  const { language } = 'form' in results ? results.form : results
  await Promise.all([loadWords, loadResultWords].map((load) => load(wordLanguageOf(language))))
  return results
}

/** Nobody has written its address: if it does not exist, it is from another time. */
async function openWritten({ params, request }: LoaderFunctionArgs) {
  try {
    return await getWritten(params.slug!, params.question!, request)
  } catch (error) {
    if (statusOf(error) !== 404) throw error
    throw replace(`/manage/${params.slug}/results`)
  }
}

async function openInstallation({ request }: LoaderFunctionArgs) {
  const installation = await getInstallation(request.signal)
  await preparePages(installation.languages)
  return installation
}

/** The link can say in which language. */
async function openHome({ request }: LoaderFunctionArgs) {
  takeLanguage(request)
  const [forms] = await Promise.all([getForms(request.signal), preparePages()])
  return forms
}

/** As with a form, with an address that it had before the browser goes to the one that it has now. */
async function openSection({ params, request }: LoaderFunctionArgs) {
  takeLanguage(request)
  const [opened] = await Promise.all([getSection(params.section!, request.signal), preparePages()])
  if (opened.section.slug !== params.section) throw replace(`/section/${opened.section.slug}`)
  return opened
}

async function openOwnList({ request }: LoaderFunctionArgs) {
  takeLanguage(request)
  const [submissions] = await Promise.all([getOwnSubmissions(request), preparePages()])
  return submissions
}

/** To go from a step to another does not ask for the form again. */
const isAnotherPage = ({ currentUrl, nextUrl }: ShouldRevalidateFunctionArgs) =>
  currentUrl.pathname !== nextUrl.pathname || currentUrl.search === nextUrl.search

export const routes: RouteObject[] = [
  {
    id: 'installation',
    loader: openInstallation,
    // It does not change while the page is open.
    shouldRevalidate: () => false,
    element: (
      <>
        <Outlet />
        <ScrollRestoration />
      </>
    ),
    HydrateFallback: Loading,
    ErrorBoundary: LoadError,
    children: [
      {
        ErrorBoundary: Problem,
        children: [
          { index: true, loader: openHome, shouldRevalidate: isAnotherPage, Component: Home },
          { path: 'section/:section', loader: openSection, Component: SectionPage },
          {
            id: 'session',
            loader: ({ request }) => getSession(request),
            // How many requests are waiting changes without this person doing anything.
            shouldRevalidate: ({ nextUrl, defaultShouldRevalidate }) =>
              defaultShouldRevalidate || nextUrl.pathname === '/to-review',
            lazy: { Component: ownPage('SignedInLayout'), ErrorBoundary: ownPage('SignInProblem') },
            children: [
              {
                path: 'manage',
                children: [
                  {
                    index: true,
                    loader: ({ request }) => getManagedForms(request),
                    lazy: { Component: page('MyForms') },
                  },
                  {
                    path: 'new',
                    loader: openBeginnings,
                    lazy: { Component: page('NewForm') },
                  },
                  { path: 'new/document', lazy: { Component: page('ReviewPage') } },
                  {
                    path: 'new/:template',
                    loader: openTemplate,
                    lazy: { Component: page('TemplatePage') },
                  },
                  {
                    path: 'trash',
                    loader: ({ request }) => getTrash(request),
                    lazy: { Component: page('Trash') },
                  },
                  {
                    id: 'managed-form',
                    path: ':slug',
                    loader: ({ params, request }) => openManagedForm(params.slug!, request),
                    // To search does not change the form, and what is done in another of its pages can.
                    shouldRevalidate: isAnotherPage,
                    lazy: { ErrorBoundary: page('ManageProblem') },
                    children: [
                      {
                        path: 'edit',
                        loader: ({ params, request }) => getDraft(params.slug!, request),
                        lazy: { Component: page('EditPage') },
                      },
                      {
                        lazy: { Component: page('FormLayout') },
                        children: [
                          {
                            lazy: { ErrorBoundary: page('ManageProblem') },
                            children: [
                              {
                                index: true,
                                loader: openSubmissions,
                                lazy: { Component: page('Submissions') },
                              },
                              {
                                path: 'submissions/:number',
                                loader: ({ params, request }) =>
                                  getSubmission(params.slug!, params.number!, request),
                                lazy: { Component: page('SubmissionPage') },
                              },
                              {
                                path: 'discarded-emails',
                                loader: ({ params, request }) => getDiscarded(params.slug!, request),
                                lazy: { Component: page('DiscardedPage') },
                              },
                              {
                                path: 'fill-in',
                                loader: ({ params, request }) => getTeamSheet(params.slug!, request),
                                lazy: { Component: page('FillInPage') },
                              },
                              {
                                path: 'deliver',
                                loader: ({ params, request }) => getDeliverySheet(params.slug!, request),
                                lazy: { Component: page('DeliverPage') },
                              },
                              {
                                path: 'deliver/new',
                                loader: async ({ params, request }): Promise<OneToWrite> => ({
                                  sheet: await getDeliverySheet(params.slug!, request),
                                }),
                                lazy: { Component: page('DeliverOnePage') },
                              },
                              {
                                path: 'submissions/:number/edit',
                                loader: openOneToWrite,
                                lazy: { Component: page('DeliverOnePage') },
                              },
                              {
                                path: 'correct/:question?',
                                loader: openCorrections,
                                lazy: { Component: page('ByQuestionPage') },
                              },
                              {
                                path: 'results',
                                loader: openResults,
                                lazy: { Component: page('ResultsPage') },
                              },
                              {
                                path: 'results/arrange',
                                loader: openToArrange,
                                shouldRevalidate: isAnotherPage,
                                lazy: { Component: page('ArrangePage') },
                              },
                              {
                                path: 'doubts',
                                loader: ({ params, request }) => getDoubts(params.slug!, request),
                                shouldRevalidate: isAnotherPage,
                                lazy: { Component: page('DoubtsPage') },
                              },
                              {
                                path: 'missing',
                                loader: openExpected,
                                // Everything is here: to see others, or to look for one, it is not asked for again.
                                shouldRevalidate: isAnotherPage,
                                lazy: { Component: page('ExpectedPage') },
                              },
                              {
                                path: 'missing/in-charge',
                                loader: openExpected,
                                lazy: { Component: page('InChargePage') },
                              },
                              {
                                path: 'missing/remind',
                                loader: openMissing,
                                lazy: { Component: page('RemindInChargePage') },
                              },
                              {
                                path: 'results/:question',
                                loader: openWritten,
                                lazy: { Component: page('WrittenPage') },
                              },
                              {
                                path: 'public-results',
                                loader: openToPublish,
                                lazy: { Component: page('ChoosePage') },
                              },
                              { path: 'preview', lazy: { Component: page('PreviewPage') } },
                              {
                                path: 'share',
                                loader: openShare,
                                lazy: { Component: page('SharePage') },
                              },
                              {
                                path: 'share/invite',
                                loader: (args) => openMailing(args, false),
                                lazy: { Component: page('InvitePage') },
                              },
                              {
                                path: 'share/invitations',
                                loader: ({ params, request }) => getInvitations(params.slug!, request),
                                lazy: { Component: page('InvitationsPage') },
                              },
                              {
                                path: 'share/remind',
                                loader: openReminder,
                                lazy: { Component: page('RemindPage') },
                              },
                              {
                                path: 'settings',
                                loader: openSettings,
                                lazy: { Component: page('SettingsPage') },
                              },
                              {
                                path: 'settings/next',
                                loader: openToChooseNext,
                                lazy: { Component: page('ChooseNextPage') },
                              },
                              {
                                path: 'settings/next/:next',
                                loader: openNext,
                                lazy: { Component: page('NextFormPage') },
                              },
                              {
                                path: 'publish',
                                loader: openPublishing,
                                lazy: { Component: page('PublishPage') },
                              },
                              {
                                path: 'versions',
                                loader: openVersions,
                                lazy: { Component: page('VersionsPage') },
                              },
                              {
                                path: 'versions/:version',
                                loader: openVersion,
                                lazy: { Component: page('VersionPage') },
                              },
                              {
                                path: 'members',
                                loader: ({ params, request }) => getMembers(params.slug!, request),
                                lazy: { Component: page('Members') },
                              },
                              {
                                path: 'members/handover',
                                loader: ({ params, request }) => getHandoverChoices(params.slug!, request),
                                lazy: { Component: page('HandOverPage') },
                              },
                              { path: '*', lazy: { Component: page('SubmissionNotFound') } },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
              {
                path: 'template/:code',
                loader: openShared,
                lazy: { Component: page('SharedTemplatePage') },
              },
              {
                path: 'handover/:slug',
                loader: openHandover,
                lazy: { Component: page('HandoverPage') },
              },
              {
                path: 'to-review',
                loader: ({ request }) => getInbox(request),
                lazy: { Component: page('InboxPage') },
              },
              {
                path: 'sections',
                lazy: { ErrorBoundary: page('SectionsProblem') },
                children: [
                  {
                    index: true,
                    loader: ({ request }) => getManagedSections(request),
                    lazy: { Component: page('SectionsPage') },
                  },
                  {
                    path: ':section',
                    loader: ({ params, request }) => getManagedSection(params.section!, request),
                    lazy: { Component: page('ManageSectionPage') },
                  },
                ],
              },
              {
                path: 'reports',
                lazy: { ErrorBoundary: page('ReportsProblem') },
                children: [
                  {
                    index: true,
                    loader: ({ request }) => getReportedForms(request),
                    lazy: { Component: page('ReportsPage') },
                  },
                  {
                    path: ':slug',
                    loader: ({ params, request }) => getFormToReview(params.slug!, request),
                    lazy: { Component: page('ReviewReportsPage') },
                  },
                ],
              },
              { path: 'join/:code', lazy: { loader: page('join'), Component: page('LinkGone') } },
              {
                path: 'sent',
                lazy: { ErrorBoundary: ownPage('OwnProblem') },
                children: [
                  {
                    index: true,
                    loader: openOwnList,
                    lazy: { Component: ownPage('OwnSubmissions') },
                  },
                  {
                    path: ':number',
                    loader: openOwn,
                    lazy: { Component: ownPage('OwnSubmissionPage') },
                  },
                ],
              },
            ],
          },
          {
            path: 'reply',
            lazy: { Component: ownPage('ReplyLayout') },
            children: [
              {
                path: ':code',
                loader: openReply,
                lazy: { Component: ownPage('ReplyPage'), ErrorBoundary: ownPage('ReplyProblem') },
              },
            ],
          },
          {
            path: 'sent/:number/change',
            loader: openToChange,
            Component: ChangePage,
            lazy: { ErrorBoundary: ownPage('SignInProblem') },
          },
          {
            path: 'reply/:code/change',
            loader: openToCorrect,
            Component: ChangePage,
            lazy: { ErrorBoundary: ownPage('ReplyProblem') },
          },
          // Sheets, without anything around.
          {
            path: 'sent/:number/letters/:id',
            loader: ({ params, request }) => toPrint(getOwnLetter(params.number!, params.id!, request)),
            lazy: { Component: ownPage('OwnLetterPage'), ErrorBoundary: ownPage('LetterProblem') },
          },
          {
            path: 'reply/:code/letters/:id',
            loader: ({ params, request }) =>
              toPrint(getLetterOfReply(params.code!, params.id!, request.signal)),
            lazy: { Component: ownPage('OwnLetterPage'), ErrorBoundary: ownPage('LetterProblem') },
          },
          {
            path: 'manage/:slug/submissions/:number/letters/:id',
            loader: ({ params, request }) =>
              toPrint(getLetter(params.slug!, params.number!, params.id!, request)),
            lazy: { Component: page('LetterPage'), ErrorBoundary: ownPage('SignInProblem') },
          },
          // It goes inside its preview, without what is around the other ones.
          {
            path: 'manage/:slug/preview/form',
            loader: ({ params, request }) => openTrial(params.slug!, request),
            shouldRevalidate: () => false,
            Component: TrialPage,
          },
          {
            path: 'manage/:slug/versions/:version/form',
            loader: ({ params, request }) => openTrial(params.slug!, request, params.version),
            shouldRevalidate: () => false,
            Component: TrialPage,
          },
          {
            path: 'manage/:slug/versions/:version/form/sent',
            loader: ({ params, request }) => openTrial(params.slug!, request, params.version),
            Component: TrialSentPage,
          },
          {
            path: 'manage/new/:template/form',
            loader: openTemplateTrial,
            shouldRevalidate: () => false,
            Component: TrialPage,
          },
          {
            path: 'manage/new/:template/form/sent',
            loader: openTemplateTrial,
            Component: TrialSentPage,
          },
          {
            path: 'template/:code/form',
            loader: openSharedTrial,
            shouldRevalidate: () => false,
            Component: TrialPage,
          },
          {
            path: 'template/:code/form/sent',
            loader: openSharedTrial,
            Component: TrialSentPage,
          },
          {
            path: 'reports/:slug/form',
            loader: openReportedTrial,
            shouldRevalidate: () => false,
            Component: TrialPage,
          },
          {
            path: 'reports/:slug/form/sent',
            loader: openReportedTrial,
            Component: TrialSentPage,
          },
          // Also this one, inside the page where what is published is chosen.
          {
            path: 'manage/:slug/public-results/preview',
            loader: openToPublish,
            lazy: { Component: publicPage('ResultsPreview') },
          },
          {
            path: 'manage/:slug/present',
            loader: openPresentation,
            // The page asks for the results by itself.
            shouldRevalidate: () => false,
            lazy: { Component: page('PresentPage'), ErrorBoundary: ownPage('SignInProblem') },
          },
          // A sheet, and not a page with things around.
          {
            path: 'manage/:slug/share/paper',
            loader: openPaper,
            lazy: { Component: page('PaperPage'), ErrorBoundary: ownPage('SignInProblem') },
          },
          {
            path: 'manage/:slug/preview/form/sent',
            loader: ({ params, request }) => openTrial(params.slug!, request),
            Component: TrialSentPage,
          },
          {
            path: ':slug',
            loader: (args) => inItsLanguage(openToAnswer, args),
            shouldRevalidate: isAnotherPage,
            Component: FormPage,
          },
          {
            path: ':slug/sent',
            loader: (args) => inItsLanguage(openForm, args),
            Component: SentPage,
          },
          {
            path: ':slug/results',
            loader: (args) => openPublicResults(args),
            lazy: { Component: publicPage('PublicResultsPage') },
          },
          {
            path: ':slug/report',
            loader: openToReport,
            lazy: { Component: async () => (await import('./reports/report-page.tsx')).ReportPage },
          },
          { path: ':slug/no-more-emails', loader: openInvitation, Component: NoMoreEmails },
          {
            ErrorBoundary: EmbeddedProblem,
            children: [
              {
                path: `${embedded}/:slug`,
                loader: (args) => inItsLanguage(openToAnswer, args, embedded),
                shouldRevalidate: isAnotherPage,
                Component: EmbeddedFormPage,
              },
              {
                path: `${embedded}/:slug/sent`,
                loader: (args) => inItsLanguage(openForm, args, embedded),
                Component: EmbeddedSentPage,
              },
              {
                path: `${embedded}/:slug/results`,
                loader: (args) => openPublicResults(args, embedded),
                lazy: { Component: publicPage('EmbeddedResultsPage') },
              },
              { path: `${embedded}/*`, Component: EmbeddedNotFound },
            ],
          },
          { path: '*', Component: NotFound },
        ],
      },
    ],
  },
]
