import type {
  JoinedRequest,
  WrittenLetter,
  Amended,
  AmendedAnswers,
  AcceptedAnswer,
  AcceptedIn,
  Allowlist,
  AnswerToCheck,
  AnsweredForm,
  ArrivedFile,
  AttemptAnswers,
  ByEmailChange,
  ByEmailIfAny,
  ChangeReceipt,
  ChangeableForm,
  CheckedAnswer,
  ChosenResults,
  CollectionId,
  CopiedCollection,
  Corrections,
  Decision,
  DiscardedEmails,
  DeliveredOne,
  DeliveredSheet,
  DeliverySheet,
  DoubtList,
  DoubtReply,
  Draft,
  EditingNow,
  EmailCheck,
  Expected,
  InCharge,
  FormAddress,
  FormList,
  FormSettings,
  FormToReview,
  GivenRole,
  HandedOver,
  HandoverChoices,
  HelpChange,
  HelpOpinion,
  Inbox,
  Installation,
  Invitation,
  InvitationTable,
  Joined,
  KeptDocument,
  KeptImage,
  Mailing,
  MailingProposal,
  ManagedForm,
  ManagedSection,
  SectionAddress,
  SectionChange,
  SectionChoices,
  SectionList,
  SectionPage,
  ManagedFormList,
  ManagedSubmission,
  MarkChange,
  MemberList,
  MemberSettings,
  NewAllowed,
  NewAttempt,
  NewHandover,
  NewInvitations,
  NewMember,
  MessagesRead,
  NewMessage,
  NewNote,
  NewSavedText,
  NewDoubt,
  NewReport,
  NewVersion,
  Next,
  OpenedHandover,
  NoticesToSend,
  NotNeeded,
  OneToDeliver,
  OwnSubmissionList,
  SentNotices,
  PlacementChange,
  Presence,
  PublicResults,
  PublicResultsState,
  PublishedForm,
  PublishedDraft,
  PublishedHelp,
  PublishedVersion,
  Receipt,
  RefusedForm,
  Regraded,
  ReleasedScores,
  Remaining,
  RepliedDoubts,
  RemovalList,
  Reply,
  RequestJoin,
  SavedTexts,
  ReportedFormList,
  Results,
  ResultsToPublish,
  RetiredResults,
  RunningAttempt,
  SavedAttempt,
  SavedDraft,
  ScoreRelease,
  SentAttempt,
  ReminderProposal,
  Reminders,
  SentTrial,
  Session,
  SharedTemplate,
  ShortAddress,
  StateMove,
  Submission,
  SubmissionChange,
  SubmissionComment,
  SubmissionTable,
  SummaryLayout,
  HiddenColumns,
  FilledSheet,
  SheetToDeliver,
  SheetToFillIn,
  TeamSheet,
  TeamAnswers,
  TemplateLink,
  TimedForm,
  Trash,
  TrashedForm,
  VersionHistory,
  TrialMailing,
  Withdrawal,
  WrittenAnswers,
  NextFormChoice,
  NextFormDraft,
  NextFormList,
} from '@kaduforms/api'
import type { Form } from '@kaduforms/core'
import { data, redirectDocument } from 'react-router'
import { readInviteeView, writeInviteeView } from './invite/view.ts'
import { readView, type View, writeView } from './manage/view.ts'
import { type Filter, readFilter, writeFilter } from './results/filter.ts'

/** Nobody should wait more than this without knowing what happens. */
const longestWait = 30_000

/** What is thrown arrives to the page of the problem, with its status. */
async function bodyOf<Body>(response: Response): Promise<Body> {
  if (response.ok) return (await response.json()) as Body
  // Nobody is going to read it, and until then the browser would be waiting.
  await response.body?.cancel()
  throw data(null, { status: response.status })
}

const get = async <Body>(path: string, signal: AbortSignal) => bodyOf<Body>(await fetch(path, { signal }))

export const getInstallation = (signal: AbortSignal) => get<Installation>('/api/installation', signal)
export const getForms = (signal: AbortSignal) => get<FormList>('/api/forms', signal)
/** A part of the home page, with its address of now or one that it had before. */
export const getSection = (slug: string, signal: AbortSignal) =>
  get<SectionPage>(`/api/sections/${encodeURIComponent(slug)}`, signal)
export const getPublicResults = (slug: string, signal: AbortSignal) =>
  get<PublicResults | RetiredResults>(`/api/forms/${encodeURIComponent(slug)}/results`, signal)
export const getForm = (slug: string, signal: AbortSignal) =>
  get<PublishedForm | TimedForm | RefusedForm>(`/api/forms/${encodeURIComponent(slug)}`, signal)

/** What needs somebody who has signed in. Without it, the browser goes to sign in, and comes back to the same page. */
async function getSignedIn<Body>(path: string, { signal, url }: Request, method = 'GET'): Promise<Body> {
  const response = await fetch(path, { signal, method })
  // If it has just failed, to try it again without saying anything could never end.
  const hasFailed = new URL(url).searchParams.get('sign-in') === 'failed'
  if (response.status === 401 && !hasFailed) throw redirectDocument(signInAddress(url))
  return bodyOf(response)
}

const send = (method: string, path: string, body?: object, options: RequestInit = {}) =>
  fetch(path, {
    method,
    ...options,
    ...(body && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(longestWait),
  })

/** What changes something. It fails if it could not be done. If the session has ended, the browser goes to sign in. */
async function change<Body>(method: string, path: string, body?: object): Promise<Body> {
  const response = await send(method, path, body)
  if (response.status === 401) location.assign(signInAddress(location.href))
  return bodyOf(response)
}

/** What the server says when it does not accept something. */
export interface Refusal {
  status: number
  /** Its code. Nothing if it is not the server that has answered. */
  error?: string | undefined
}

/** The same, without leaving the page. It returns the status of what is wrong, and only fails if there is no answer. */
async function tryToChange<Body>(method: string, path: string, body?: object): Promise<Body | number> {
  const response = await send(method, path, body)
  if (response.ok) return (await response.json()) as Body
  await response.body?.cancel()
  return response.status
}

export const signInAddress = (page: string) => {
  const { pathname, search } = new URL(page, location.href)
  return `/api/sign-in?${new URLSearchParams({ to: pathname + search })}`
}
export const getSession = (request: Request) => getSignedIn<Session>('/api/session', request)
export const getManagedForms = (request: Request) =>
  getSignedIn<ManagedFormList>('/api/manage/forms', request)

const collections = '/api/manage/collections'
/** Nothing if there is already one with that name. */
async function unlessTaken<Body>(asked: Promise<Body | number>): Promise<Body | undefined> {
  const done = await asked
  if (done === 409) return undefined
  if (typeof done === 'number') throw new Error(`The server has answered ${done}`)
  return done
}
export const createCollection = (name: string, forms: string[] = []) =>
  unlessTaken(tryToChange<CollectionId>('POST', collections, { name, forms }))
export const renameCollection = (id: string, name: string) =>
  unlessTaken(tryToChange<CollectionId>('PATCH', `${collections}/${id}`, { name }))
export const copyCollection = (id: string, name: string) =>
  unlessTaken(tryToChange<CopiedCollection>('POST', `${collections}/${id}/copy`, { name }))
export const deleteCollection = (id: string) => change<CollectionId>('DELETE', `${collections}/${id}`)
/** It returns what has really changed: with it, it can be undone. */
export const changePlacements = (changes: PlacementChange) =>
  change<Required<PlacementChange>>('PATCH', collections, changes)

export const getOwnSubmissions = (request: Request) =>
  getSignedIn<OwnSubmissionList>('/api/submissions', request)
export const replyAt = (code: string) => `/api/replies/${encodeURIComponent(code)}`
/** With the link of an email, and without any account. */
/** If it is now part of another one, that is thrown, with where it is. */
export async function getReply(code: string, signal: AbortSignal): Promise<Reply> {
  const response = await fetch(replyAt(code), { signal })
  if (response.status === 410) throw data((await response.json()) as JoinedRequest, { status: 410 })
  return bodyOf(response)
}
/** What the form has written with it: with its account, or with its link. */
export const getOwnLetter = (number: string, id: string, request: Request) =>
  getSignedIn<WrittenLetter>(`${submissionAt(number)}/letters/${encodeURIComponent(id)}`, request)
export const getLetterOfReply = (code: string, id: string, signal: AbortSignal) =>
  get<WrittenLetter>(`${replyAt(code)}/letters/${encodeURIComponent(id)}`, signal)
/** All of them in a file, with its titles in that language. */
export const ownDownload = (extension: 'xlsx' | 'json' | 'zip', lang: string): string =>
  `/api/submissions.${extension}?${new URLSearchParams({ lang, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone })}`
export const getOwnSubmission = (number: string, request: Request) =>
  getSignedIn<AnsweredForm>(`/api/submissions/${encodeURIComponent(number)}`, request)

export const getChangeable = (number: string, request: Request) =>
  getSignedIn<ChangeableForm>(`/api/submissions/${encodeURIComponent(number)}/change`, request)

/** The same of a request, with the link of who has sent it without its account. */
export const getCorrectable = (code: string, signal: AbortSignal) =>
  get<ChangeableForm>(`${replyAt(code)}/change`, signal)

const addressOf = (slug: string) => `/api/manage/forms/${encodeURIComponent(slug)}`
export const getManagedForm = (slug: string, request: Request) =>
  getSignedIn<ManagedForm>(addressOf(slug), request)
/** What the address of the page says. */
const viewOf = ({ url }: Request) => writeView(readView(new URL(url).searchParams))
export const getSubmissions = (slug: string, request: Request) =>
  getSignedIn<SubmissionTable>(`${addressOf(slug)}/submissions${viewOf(request)}`, request)
/** The last ones that have arrived, and one of them, without leaving the page. */
export const getArrived = (slug: string, signal: AbortSignal) =>
  get<SubmissionTable>(`${addressOf(slug)}/submissions`, signal)
export const getArrivedOne = (slug: string, number: string, signal: AbortSignal) =>
  get<ManagedSubmission>(`${addressOf(slug)}/submissions/${encodeURIComponent(number)}`, signal)
/** What the unit can fill in of many of them with a spreadsheet. */
export const getTeamSheet = (slug: string, request: Request) =>
  getSignedIn<TeamSheet>(`${addressOf(slug)}/team`, request)
/** With what it returns in `seen`, it is kept. It fails with a 409 if the form no longer asks for one of the columns. */
export const fillInSheet = (slug: string, sheet: SheetToFillIn) =>
  change<FilledSheet>('PUT', `${addressOf(slug)}/team`, sheet)
export const getDeliverySheet = (slug: string, request: Request) =>
  getSignedIn<DeliverySheet>(`${addressOf(slug)}/deliveries`, request)
/** The same, of what is written for each person. It also fails if the form is no longer one that nobody answers. */
export const deliverSheet = (slug: string, sheet: SheetToDeliver) =>
  change<DeliveredSheet>('PUT', `${addressOf(slug)}/deliveries`, sheet)
/** One by hand or, with its number, one that there already is. */
export const deliverOne = (slug: string, one: OneToDeliver, number?: string) =>
  sendAnswers<DeliveredOne>(
    number ? 'PUT' : 'POST',
    `${addressOf(slug)}/deliveries${number ? `/${encodeURIComponent(number)}` : ''}`,
    one,
  )
const noticesAt = (slug: string) => `${addressOf(slug)}/deliveries/notices`
/** What is not done because nobody else can be told today. */
async function unlessTooMany(asked: Promise<SentNotices | number>): Promise<'sent' | 'too_many'> {
  const done = await asked
  if (done === 422) return 'too_many'
  if (typeof done === 'number') throw new Error(`The server has answered ${done}`)
  return 'sent'
}
export const sendNotices = (slug: string, which: NoticesToSend['which']) =>
  unlessTooMany(tryToChange<SentNotices>('PUT', noticesAt(slug), { which }))
export const sendNotice = (slug: string, number: string) =>
  unlessTooMany(
    tryToChange<SentNotices>('PUT', `${addressOf(slug)}/deliveries/${encodeURIComponent(number)}/notice`),
  )
/** The ones that could not be sent are left as if nobody had asked for them. */
export const forgetNotices = (slug: string) => change<SentNotices>('DELETE', noticesAt(slug))
/** Only for who does it. */
export const hideColumns = (slug: string, hidden: string[]) =>
  change<HiddenColumns>('PUT', `${addressOf(slug)}/columns`, { hidden })
export const getSubmission = (slug: string, number: string, request: Request) =>
  getSignedIn<ManagedSubmission>(
    `${addressOf(slug)}/submissions/${encodeURIComponent(number)}${viewOf(request)}`,
    request,
  )
export const getLetter = (slug: string, number: string, id: string, request: Request) =>
  getSignedIn<WrittenLetter>(
    `${addressOf(slug)}/submissions/${encodeURIComponent(number)}/letters/${encodeURIComponent(id)}`,
    request,
  )
/** Of the question that is asked for or, without it, of the first one with something to correct. */
export const getCorrections = (slug: string, question: string | undefined, request: Request) =>
  getSignedIn<Corrections>(
    `${addressOf(slug)}/corrections${question ? `?question=${encodeURIComponent(question)}` : ''}`,
    request,
  )
export const getResults = (slug: string, request: Request, filter?: Filter) =>
  getSignedIn<Results>(
    `${addressOf(slug)}/results${filter ? writeFilter({ ...filter, isWhole: false }) : ''}`,
    request,
  )
export const keepSummaryLayout = (slug: string, layout: SummaryLayout) =>
  tell('PUT', `${addressOf(slug)}/summary-layout`, layout)
export const getResultsAgain = (slug: string) =>
  get<Results>(`${addressOf(slug)}/results`, AbortSignal.timeout(longestWait))
/** The ones of a page, while the form is being presented. */
export const getWrittenAgain = (slug: string, question: string, page: number) =>
  get<WrittenAnswers>(
    `${addressOf(slug)}/results/${encodeURIComponent(question)}${writeView({ page })}`,
    AbortSignal.timeout(longestWait),
  )
/** Its page, if it says one that can be, and only of the submissions that the summary was counting. */
export function getWritten(slug: string, question: string, request: Request) {
  const { searchParams } = new URL(request.url)
  const asked = writeFilter(readFilter(searchParams), readView(searchParams).page)
  return getSignedIn<WrittenAnswers>(
    `${addressOf(slug)}/results/${encodeURIComponent(question)}${asked}`,
    request,
  )
}
export const getDoubts = (slug: string, request: Request) =>
  getSignedIn<DoubtList>(`${addressOf(slug)}/doubts`, request)
/** Whether who reads them receives an email when there are new ones. */
export const notifyOfDoubts = (slug: string, isNotified: boolean) =>
  tell('PUT', `${addressOf(slug)}/doubts/notice`, { isNotified })
/** Only of what is explained: nothing else of the form is published. */
export const changeHelp = (slug: string, help: HelpChange) =>
  change<PublishedHelp>('POST', `${addressOf(slug)}/help`, help)
export const replyToDoubts = (slug: string, reply: DoubtReply) =>
  change<RepliedDoubts>('POST', `${addressOf(slug)}/doubts/replies`, reply)
export const getExpected = (slug: string, request: Request) =>
  getSignedIn<Expected>(`${addressOf(slug)}/expected`, request)
export const markNotNeeded = (slug: string, question: string, some: NotNeeded) =>
  change('PUT', `${addressOf(slug)}/expected/${encodeURIComponent(question)}/not-needed`, some)
export const putInCharge = (slug: string, question: string, options: InCharge['options']) =>
  change('PUT', `${addressOf(slug)}/expected/${encodeURIComponent(question)}/in-charge`, { options })
const remindersOf = (slug: string, question: string) =>
  `${addressOf(slug)}/expected/${encodeURIComponent(question)}/reminders`
/** It fails with a 409 if nobody can answer the form now. */
export const getReminderProposal = (slug: string, question: string, request: Request) =>
  getSignedIn<ReminderProposal>(`${remindersOf(slug, question)}/proposal`, request)
/** As who is in charge of that option is going to receive it. Without it, the first one. */
export const sampleOfReminder = (slug: string, question: string, option: string | undefined): Sample => ({
  address: `${remindersOf(slug, question)}/email${option === undefined ? '' : `?${new URLSearchParams({ option })}`}`,
  send: (mailing) =>
    change('POST', `${remindersOf(slug, question)}/trial`, {
      ...mailing,
      ...(option !== undefined && { option }),
    }),
})
export const remindWhoIsInCharge = (slug: string, question: string, reminders: Reminders) =>
  change('POST', remindersOf(slug, question), reminders)
export const expectedDownload = (slug: string) =>
  `${addressOf(slug)}/expected.xlsx?${new URLSearchParams({ timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone })}`

const publicResultsOf = (slug: string) => `${addressOf(slug)}/public-results`
/** Nothing in it if they have never been published. */
export interface FoundState {
  state?: PublicResultsState
}
export const getPublicResultsState = (slug: string, request: Request) =>
  getSignedIn<FoundState>(publicResultsOf(slug), request)
/** It fails with a 409 if there are not enough submissions. */
export const getResultsToPublish = (slug: string, request: Request) =>
  getSignedIn<ResultsToPublish>(`${publicResultsOf(slug)}/new`, request)
/** It fails with a 422 if nothing can be told of any of the questions. */
export const publishResults = (slug: string, chosen: ChosenResults) =>
  change<FoundState>('PUT', publicResultsOf(slug), chosen)
export const retireResults = (slug: string, isRetired: boolean) =>
  change<FoundState>('PATCH', publicResultsOf(slug), { isRetired })

export const getMembers = (slug: string, request: Request) =>
  getSignedIn<MemberList>(`${addressOf(slug)}/members`, request)
/** It fails with a 409 if too many people have been told today. */
export const addMember = (slug: string, added: NewMember) =>
  change<MemberList>('POST', `${addressOf(slug)}/members`, added)
export const removeMember = (slug: string, id: string) =>
  change<Remaining>('DELETE', `${addressOf(slug)}/members/${id}`)
export const leaveForm = (slug: string) => change<Remaining>('DELETE', `${addressOf(slug)}/members/me`)
export const changeMember = (slug: string, id: string, settings: MemberSettings) =>
  change<MemberList>('PATCH', `${addressOf(slug)}/members/${id}`, settings)

/** Without anything, only who is in the list can enter. */
export const shareWithEveryone = (slug: string, role: GivenRole | undefined) =>
  change<MemberList>('PUT', `${addressOf(slug)}/everyone`, { role })
export const createMemberLink = (slug: string, role: GivenRole) =>
  change<MemberList>('PUT', `${addressOf(slug)}/member-link`, { role })
export const cancelMemberLink = (slug: string) =>
  change<MemberList>('DELETE', `${addressOf(slug)}/member-link`)
/** To open the link of a form is to stay in its list. It fails with a 404 if it has been cancelled. */
export const joinForm = (code: string, request: Request) =>
  getSignedIn<Joined>(`/api/join/${encodeURIComponent(code)}`, request, 'POST')

const handoverOf = (slug: string) => `/api/handovers/${encodeURIComponent(slug)}`
export const getHandoverChoices = (slug: string, request: Request) =>
  getSignedIn<HandoverChoices>(`${addressOf(slug)}/handover`, request)
/** It fails with a 409 if it is already of that one, and with a 429 if too many people have been told today. */
export const handOver = (slug: string, handover: NewHandover) =>
  change<HandedOver>('PUT', `${addressOf(slug)}/handover`, handover)
export const cancelHandover = (slug: string) => change('DELETE', `${addressOf(slug)}/handover`)
export const getHandover = (slug: string, request: Request) =>
  getSignedIn<OpenedHandover>(handoverOf(slug), request)
/** They fail with a 404 if nobody offers it that form any more. */
export const acceptHandover = (slug: string) => change('POST', `${handoverOf(slug)}/accept`)
export const declineHandover = (slug: string) => change('POST', `${handoverOf(slug)}/decline`)

const nextOf = (slug: string, next?: string) =>
  `${addressOf(slug)}/next${next === undefined ? '' : `/${encodeURIComponent(next)}`}`
/** Whether it also takes what is sent by email. */
export const getByEmail = (slug: string, request: Request) =>
  getSignedIn<ByEmailIfAny>(`${addressOf(slug)}/by-email`, request)
export const changeByEmail = (slug: string, settings: ByEmailChange) =>
  change<ByEmailIfAny>('PUT', `${addressOf(slug)}/by-email`, settings)
/** What has arrived and did not look like a request. */
export const getDiscarded = (slug: string, request: Request) =>
  getSignedIn<DiscardedEmails>(`${addressOf(slug)}/discarded-emails`, request)
export const submitDiscarded = (slug: string, id: string) =>
  change<{ number: string }>('POST', `${addressOf(slug)}/discarded-emails/${id}/submission`)

/** The forms that are offered after it. */
export const getNextForms = (slug: string, request: Request) =>
  getSignedIn<NextFormList>(nextOf(slug), request)
/** What can be decided of one of them, and what already is. */
export const getNextForm = (slug: string, next: string, request: Request) =>
  getSignedIn<NextFormDraft>(nextOf(slug, next), request)
export const getNextFormAgain = (slug: string, next: string) =>
  get<NextFormDraft>(nextOf(slug, next), AbortSignal.timeout(longestWait))
export const chooseNextForm = (slug: string, next: string, choice: NextFormChoice) =>
  change<NextFormList>('PUT', nextOf(slug, next), choice)
export const stopNextForm = (slug: string, next: string) => change<NextFormList>('DELETE', nextOf(slug, next))

export const getAllowlist = (slug: string, request: Request) =>
  getSignedIn<Allowlist>(`${addressOf(slug)}/allowlist`, request)
export const allow = (slug: string, added: NewAllowed) =>
  change<Allowlist>('POST', `${addressOf(slug)}/allowlist`, added)
export const stopAllowing = (slug: string, id: string) =>
  change<Allowlist>('DELETE', `${addressOf(slug)}/allowlist/${id}`)

/** Where who can change a form can put it, in the home page. */
export const getSectionChoices = (slug: string, request: Request) =>
  getSignedIn<SectionChoices>(`${addressOf(slug)}/sections`, request)
const sections = '/api/manage/sections'
const sectionAt = (slug: string) => `${sections}/${encodeURIComponent(slug)}`
export const getManagedSections = (request: Request) => getSignedIn<SectionList>(sections, request)
export const getManagedSection = (slug: string, request: Request) =>
  getSignedIn<ManagedSection>(sectionAt(slug), request)
/** Nothing if there is already one with that name. */
export const createSection = (name: string) =>
  unlessTaken(tryToChange<SectionAddress>('POST', sections, { name }))
/** Nothing if another one has that name, or that address. */
export const changeSection = (slug: string, changes: SectionChange) =>
  unlessTaken(tryToChange<ManagedSection>('PATCH', sectionAt(slug), changes))
export const removeSection = (slug: string) => tell('DELETE', sectionAt(slug))
export const takeOutOfSection = (slug: string, form: string) =>
  change<ManagedSection>('DELETE', `${sectionAt(slug)}/forms/${encodeURIComponent(form)}`)
export const allowInSection = (slug: string, added: NewAllowed) =>
  change<ManagedSection>('POST', `${sectionAt(slug)}/allowlist`, added)
export const stopAllowingInSection = (slug: string, id: string) =>
  change<ManagedSection>('DELETE', `${sectionAt(slug)}/allowlist/${id}`)

const invitationsOf = (slug: string) => `${addressOf(slug)}/invitations`
export const getInvitations = (slug: string, request: Request) =>
  getSignedIn<InvitationTable>(
    `${invitationsOf(slug)}${writeInviteeView(readInviteeView(new URL(request.url).searchParams))}`,
    request,
  )
export const getMailingProposal = (
  slug: string,
  request: Request,
  { isReminder }: Pick<TrialMailing, 'isReminder'>,
) => getSignedIn<MailingProposal>(`${invitationsOf(slug)}/proposal?reminder=${isReminder}`, request)
/** An email before sending it. */
export interface Sample {
  /** Of its page, to see it. */
  address: string
  /** To receive it before anybody else. */
  send: (mailing: Mailing) => Promise<SentTrial>
}
export const sampleOfInvitation = (
  slug: string,
  { isReminder }: Pick<TrialMailing, 'isReminder'>,
): Sample => ({
  address: `${invitationsOf(slug)}/email?reminder=${isReminder}`,
  send: (mailing) => change('POST', `${invitationsOf(slug)}/trial`, { ...mailing, isReminder }),
})
export const checkEmails = (slug: string, emails: string[]) =>
  change<EmailCheck>('POST', `${invitationsOf(slug)}/check`, { emails })
/** It fails with a 409 if they are more than what can be sent today, or if the form has just been closed. */
export const invite = (slug: string, invitations: NewInvitations) =>
  change<InvitationTable>('POST', invitationsOf(slug), invitations)
export const remind = (slug: string, mailing: Mailing) =>
  change<InvitationTable>('POST', `${invitationsOf(slug)}/reminders`, mailing)
export const inviteAgain = (slug: string, id: string) =>
  change<InvitationTable>('POST', `${invitationsOf(slug)}/${id}/again`)
export const removeInvitee = (slug: string, id: string) =>
  change<InvitationTable>('DELETE', `${invitationsOf(slug)}/${id}`)
export const restoreInvitee = (slug: string, id: string) =>
  change<InvitationTable>('POST', `${invitationsOf(slug)}/${id}/restore`)

const invitationAt = (code: string) => `/api/invitations/${encodeURIComponent(code)}`
/** For who has been invited, with what its link says. */
export const getInvitation = (code: string, signal: AbortSignal) =>
  get<Invitation>(invitationAt(code), signal)
/** What has no answer, besides that it is done. */
async function tell(method: string, path: string, body?: object): Promise<void> {
  const response = await send(method, path, body)
  await response.body?.cancel()
  if (!response.ok) throw data(null, { status: response.status })
}
/** Whether it does not want more emails of that form. */
export const optOut = (code: string, isOut: boolean) =>
  tell(isOut ? 'POST' : 'DELETE', `${invitationAt(code)}/opt-out`)

/** That a form looks like a trick. */
export const reportForm = (slug: string, report: NewReport) =>
  tell('POST', `/api/forms/${encodeURIComponent(slug)}/reports`, report)
/** Something about what is being answered. */
export const sayOfHelp = (slug: string, opinion: HelpOpinion) =>
  tell('POST', `/api/forms/${encodeURIComponent(slug)}/help`, opinion)

export const askDoubt = (slug: string, doubt: NewDoubt) =>
  tell('POST', `/api/forms/${encodeURIComponent(slug)}/doubts`, doubt)
export const getReportedForms = (request: Request) => getSignedIn<ReportedFormList>('/api/reports', request)
/** The requests that wait for this person, or only the ones of a form, as the address says. */
export const getInbox = (request: Request) =>
  getSignedIn<Inbox>(`/api/manage/requests${new URL(request.url).search}`, request)
const reportedAt = (slug: string) => `/api/reports/${encodeURIComponent(slug)}`
export const getFormToReview = (slug: string, request: Request) =>
  getSignedIn<FormToReview>(reportedAt(slug), request)
/** It fails with a 409 if somebody has told something else that has not been read. */
export const decide = (slug: string, decision: Decision) =>
  change<Decision>('PUT', reportedAt(slug), decision)

export const getRemovals = (slug: string, request: Request) =>
  getSignedIn<RemovalList>(`${addressOf(slug)}/removals`, request)
/** They are not anywhere since then. */
export const removeSubmission = (slug: string, number: string) =>
  change<RemovalList>('DELETE', `${addressOf(slug)}/submissions/${encodeURIComponent(number)}`)
/** All of them, if there are as many as it is said. It fails with a 409 if there are not. */
export const removeSubmissions = (slug: string, total: number) =>
  change<RemovalList>('DELETE', `${addressOf(slug)}/submissions?total=${total}`)

/** What somebody asked, with its answer. */
export const removeDoubt = (slug: string, id: string) => tell('DELETE', `${addressOf(slug)}/doubts/${id}`)
/** As with the submissions, if there are as many as it is said. */
export const removeDoubts = (slug: string, total: number) =>
  change<RemovalList>('DELETE', `${addressOf(slug)}/doubts?total=${total}`)

export const getTrash = (request: Request) => getSignedIn<Trash>('/api/manage/trash', request)
export const trashForm = (slug: string) => change<TrashedForm>('DELETE', addressOf(slug))
/** Closed. If it is being undone, as it was. */
export const restoreForm = (id: string, { isUndone = false } = {}) =>
  change<FormAddress>('POST', `/api/manage/trash/${id}/restore${isUndone ? '?undo=true' : ''}`)
/** For ever. */
export const deleteTrashed = (id: string) => change<Trash>('DELETE', `/api/manage/trash/${id}`)

/** It can be created in a collection. */
export const createForm = (form: Form, isDelivered?: boolean, collection?: string) =>
  change<FormAddress>('POST', '/api/manage/forms', { form, isDelivered, collection })
export const getDraft = (slug: string, request: Request) =>
  getSignedIn<Draft>(`${addressOf(slug)}/draft`, request)
export const getDraftAgain = (slug: string) =>
  get<Draft>(`${addressOf(slug)}/draft`, AbortSignal.timeout(longestWait))
/** Or what is wrong, without leaving the page. */
export const tryToGetDraft = (slug: string) => tryToChange<Draft>('GET', `${addressOf(slug)}/draft`)
/** Who else is editing it now. */
export const getEditingNow = (slug: string, request: Request) =>
  getSignedIn<EditingNow>(`${addressOf(slug)}/editing`, request)
/** To say it, and to know who else. */
export const stayInEditor = (slug: string, presence: Presence) =>
  tryToChange<EditingNow>('PUT', `${addressOf(slug)}/editing`, presence)
/** Also when the page is being closed. If it does not arrive, it is known a bit later. */
export const leaveEditor = (slug: string) =>
  void send('DELETE', `${addressOf(slug)}/editing`, undefined, { keepalive: true }).catch(() => undefined)
export const saveDraft = (slug: string, form: Form, revision: number) =>
  tryToChange<SavedDraft>('PUT', `${addressOf(slug)}/draft`, { form, revision })
export const changeAddress = (slug: string, next: string) =>
  tryToChange<FormAddress>('PUT', `${addressOf(slug)}/address`, { slug: next })

/** The same one each time. It fails with a 409 if the form is not published. */
export const createShort = (slug: string) => change<ShortAddress>('PUT', `${addressOf(slug)}/short`)

/** The same one until it is cancelled. It fails with a 409 if the form is not published. */
export const createTemplateLink = (slug: string) => change<TemplateLink>('PUT', `${addressOf(slug)}/template`)
export const cancelTemplateLink = (slug: string) =>
  change<TemplateLink>('DELETE', `${addressOf(slug)}/template`)
export const getSharedTemplate = (code: string, request: Request) =>
  getSignedIn<SharedTemplate>(`/api/templates/${encodeURIComponent(code)}`, request)

/** What has been seen of the draft is what is published. It fails with a 409 if there is something else since then. */
/** What somebody has seen, although another person has gone on with it since then. */
export const publishDraft = (
  slug: string,
  { form, revision, published }: Draft,
  /** What is said of it to the others, and if something else is right, whether what has already been answered is corrected again. */
  { regrades, note = '' }: Pick<NewVersion, 'regrades' | 'note'> = {},
) =>
  change<PublishedVersion>('POST', `${addressOf(slug)}/versions`, {
    revision,
    seen: { form, ...(published && { version: published.version }) },
    ...(regrades && { regrades }),
    ...(note.trim() && { note }),
  })
/** All that has been published, some of them each time. */
export const getVersions = (slug: string, request: Request, page = 1) =>
  getSignedIn<VersionHistory>(`${addressOf(slug)}/versions?page=${page}`, request)
export const getVersion = (slug: string, version: string, request: Request) =>
  getSignedIn<PublishedDraft>(`${addressOf(slug)}/versions/${encodeURIComponent(version)}`, request)
/** What would happen to what has already been answered. Nothing if it cannot be known, or if nobody has. */
export async function previewRegrading(slug: string, form: Form): Promise<Regraded | undefined> {
  const found = await tryToChange<Regraded>('POST', `${addressOf(slug)}/regrading`, { form })
  return typeof found === 'object' && found.total > 0 ? found : undefined
}
export const changeSettings = (slug: string, settings: FormSettings) =>
  change<ManagedForm>('PATCH', addressOf(slug), settings)

/** What a person says of an answer of a questionnaire. */
export const markAnswer = (slug: string, number: string, question: string, mark: MarkChange) =>
  change<MarkChange>(
    'PATCH',
    `${addressOf(slug)}/submissions/${encodeURIComponent(number)}/marks/${encodeURIComponent(question)}`,
    mark,
  )
/** That what somebody has answered is also right, for everybody that says it. Or that it no longer is. */
export const acceptAnswer = (slug: string, question: string, accepted: AcceptedAnswer) =>
  change<AcceptedIn>(
    'PUT',
    `${addressOf(slug)}/corrections/${encodeURIComponent(question)}/accepted`,
    accepted,
  )
/** To publish the scores of some submissions, or to hide them. */
export const releaseScores = (slug: string, release: ScoreRelease) =>
  change<ReleasedScores>('PUT', `${addressOf(slug)}/scores`, release)
/** To put it in another state. It returns whether it has been done: not if it is no longer as it was being seen. */
export async function moveSubmission(slug: string, number: string, move: StateMove): Promise<boolean> {
  const path = `${addressOf(slug)}/submissions/${encodeURIComponent(number)}/state`
  const done = await tryToChange<Pick<StateMove, 'state'>>('PUT', path, move)
  if (typeof done === 'object') return true
  // To a state to which it can no longer go.
  if (done === 409 || done === 422) return false
  throw new Error(`The server has answered ${done}`)
}
/** To correct something of what was sent. Nothing if it has not been done: it is no longer as it was being seen. */
export async function amendSubmission(
  slug: string,
  number: string,
  amended: AmendedAnswers,
): Promise<Amended | undefined> {
  const path = `${addressOf(slug)}/submissions/${encodeURIComponent(number)}/answers`
  const done = await tryToChange<Amended>('PUT', path, amended)
  if (typeof done === 'object') return done
  if (done === 409 || done === 422) return undefined
  throw new Error(`The server has answered ${done}`)
}
/** What the unit fills in of a submission. Nothing is done if it is not as it was being seen, or if something else is asked now. */
export async function fillIn(slug: string, number: string, filled: TeamAnswers): Promise<boolean> {
  const path = `${addressOf(slug)}/submissions/${encodeURIComponent(number)}/team`
  const done = await tryToChange<{ isDone: true }>('PUT', path, filled)
  if (typeof done === 'object') return true
  if (done === 409 || done === 422) return false
  throw new Error(`The server has answered ${done}`)
}
const notesAt = (slug: string, number: string) =>
  `${addressOf(slug)}/submissions/${encodeURIComponent(number)}/notes`
/** To write down something of a submission, only for who sees them. */
export const addNote = (slug: string, number: string, text: string) =>
  change<{ isDone: true }>('POST', notesAt(slug, number), { text } satisfies NewNote)
export const removeNote = (slug: string, number: string, id: string) =>
  change<{ isDone: true }>('DELETE', `${notesAt(slug, number)}/${id}`)
const messagesAt = (slug: string, number: string) =>
  `${addressOf(slug)}/submissions/${encodeURIComponent(number)}/messages`
/** To who has sent a request. It returns whether it has been sent: not if there is something after the last one that was being seen. */
export const writeMessage = (slug: string, number: string, text: string, after: string | undefined) =>
  unlessChanged('POST', messagesAt(slug, number), { text, ...(after && { after }) } satisfies NewMessage)
/** What it has written does not need an answer. */
export const settleMessages = (slug: string, number: string, after: string | undefined) =>
  unlessChanged('PUT', `${messagesAt(slug, number)}/read`, { ...(after && { after }) } satisfies MessagesRead)
async function unlessChanged(method: string, path: string, body: object): Promise<boolean> {
  const done = await tryToChange<object>(method, path, body)
  if (typeof done === 'object') return true
  if (done === 409) return false
  throw new Error(`The server has answered ${done}`)
}
/** What who reviews a form keeps to write it again. Each change answers with all of them, as they are now. */
const textsAt = (slug: string) => `${addressOf(slug)}/texts`
export const getSavedTexts = async (slug: string) => (await change<SavedTexts>('GET', textsAt(slug))).texts
/** It returns why not, if it cannot be kept. */
export async function saveText(slug: string, { name, text }: NewSavedText) {
  const response = await send('PUT', textsAt(slug), { name, text } satisfies NewSavedText)
  if (response.status === 409) return ((await response.json()) as { error: 'taken' | 'too_many' }).error
  return (await bodyOf<SavedTexts>(response)).texts
}
export const removeSavedText = async (slug: string, id: string) =>
  (await change<SavedTexts>('DELETE', `${textsAt(slug)}/${id}`)).texts
/** What one says goes to the messages of another one. It returns why not, if it cannot be done. */
export async function joinRequest(
  slug: string,
  number: string,
  into: string,
): Promise<'changed' | 'unknown_request' | undefined> {
  const path = `${addressOf(slug)}/submissions/${encodeURIComponent(number)}/joined`
  const done = await tryToChange<object>('POST', path, { into } satisfies RequestJoin)
  if (typeof done === 'object') return undefined
  // Nor if it is no longer there.
  if (done === 409 || done === 404) return 'changed'
  if (done === 422) return 'unknown_request'
  throw new Error(`The server has answered ${done}`)
}
/** And of all of it together. */
export const commentSubmission = (slug: string, number: string, comment: string) =>
  change<SubmissionComment>('PATCH', `${addressOf(slug)}/submissions/${encodeURIComponent(number)}`, {
    comment,
  })

/** What the server has answered, from what is thrown when it says no. Nothing if there was no answer. */
export const statusOf = (error: unknown) => (error as { init?: { status?: number } | null }).init?.status

/** The dates of the file are the ones that are seen in the page. */
export function downloadAddress(slug: string, extension: string, view: View): string {
  const query = new URLSearchParams(writeView({ ...view, page: 1 }))
  query.set('timeZone', Intl.DateTimeFormat().resolvedOptions().timeZone)
  return `${addressOf(slug)}/submissions.${extension}?${query}`
}

/** Only the files of a question, from all the submissions. */
export function filesOfQuestion(slug: string, question: string): string {
  return `${downloadAddress(slug, 'zip', {})}&${new URLSearchParams({ question })}`
}

/** Where to go now: the identity service, to close its session too, that then leads to the page that is asked for. */
export async function signOut(to = '/'): Promise<string> {
  const response = await fetch(`/api/sign-out?${new URLSearchParams({ to })}`, { method: 'POST' })
  return response.ok ? ((await response.json()) as Next).next : to
}

/** The receipt, or what is wrong. It fails if there is no answer. */
/** What is `undefined` is not written in the JSON. */
type Sent<Body> = { [Name in keyof Body]: Body[Name] | undefined }

export const sendSubmission = (slug: string, submission: Sent<Submission>) =>
  sendAnswers<Receipt>('POST', `/api/forms/${encodeURIComponent(slug)}/submissions`, submission)
/** Before sending it, in a questionnaire to practise. */
export const checkAnswer = (slug: string, answer: AnswerToCheck) =>
  sendAnswers<CheckedAnswer>('POST', `/api/forms/${encodeURIComponent(slug)}/checks`, answer)
export const sendChange = (number: string, answers: Sent<SubmissionChange>) =>
  sendAnswers<ChangeReceipt>('PUT', `/api/submissions/${encodeURIComponent(number)}`, answers)
export const sendCorrection = (code: string, answers: Sent<SubmissionChange>) =>
  sendAnswers<ChangeReceipt>('PUT', replyAt(code), answers)

/** Who has sent a request no longer wants it. It returns whether it has been done: not if somebody has just decided it. */
export async function withdraw(address: string, message: string): Promise<boolean> {
  const done = await tryToChange<object>('PUT', `${address}/withdrawal`, { message } satisfies Withdrawal)
  if (typeof done === 'object') return true
  if (done === 410) return false
  throw new Error(`The server has answered ${done}`)
}

/** To who reviews what somebody has sent. It says what is wrong, if it is not the connection. */
export async function writeToUnit(
  address: string,
  text: string,
  after: string | undefined,
): Promise<'hasChanged' | 'isOver' | 'isTooMuch' | undefined> {
  const message: NewMessage = { text, ...(after && { after }) }
  const done = await tryToChange<object>('POST', `${address}/messages`, message)
  if (typeof done === 'object') return undefined
  if (done === 409) return 'hasChanged'
  if (done === 410) return 'isOver'
  if (done === 429) return 'isTooMuch'
  throw new Error(`The server has answered ${done}`)
}

const attemptAddress = (id: string) => `/api/attempts/${encodeURIComponent(id)}`
export const startAttempt = (slug: string, attempt: Sent<NewAttempt>) =>
  sendAnswers<RunningAttempt>('POST', `/api/forms/${encodeURIComponent(slug)}/attempts`, attempt)
/** Nothing if it is not there, or it is of somebody else that has used this browser. */
export async function getAttempt(
  id: string,
  signal: AbortSignal,
): Promise<RunningAttempt | SentAttempt | undefined> {
  const response = await fetch(attemptAddress(id), { signal })
  if (![400, 401, 404].includes(response.status)) return bodyOf(response)
  await response.body?.cancel()
  return undefined
}
/** What is sent when the page is being left arrives too, but nobody will read what is answered. */
export const saveAttempt = (
  id: string,
  answers: Sent<AttemptAnswers>,
  { isLeaving = false }: { isLeaving?: boolean } = {},
) => sendAnswers<SavedAttempt>('PUT', attemptAddress(id), answers, { keepalive: isLeaving })
export const finishAttempt = (id: string, answers: Sent<AttemptAnswers>) =>
  sendAnswers<SentAttempt>('POST', `${attemptAddress(id)}/finish`, answers)

/** What somebody attaches: to the form, to the one that is being answered or to what was sent. */
export const filesOfForm = (slug: string) => `/api/forms/${encodeURIComponent(slug)}/files`
export const filesOfAttempt = (id: string) => `${attemptAddress(id)}/files`
export const submissionAt = (number: string) => `/api/submissions/${encodeURIComponent(number)}`
export const filesOfSubmission = (number: string) => `${submissionAt(number)}/files`
export const filesOfReply = (code: string) => `${replyAt(code)}/files`
/** The same, for who receives it. */
export const filesReceived = (slug: string, number: string) =>
  `${addressOf(slug)}/submissions/${encodeURIComponent(number)}/files`

/** A file can take a long time, but not without anything moving. */
const longestSilence = 90_000

export interface SendOptions {
  /** From 0 to 1. */
  onProgress: (part: number) => void
  signal: AbortSignal
}

/** `fetch` does not say how much has already gone. It fails if there is no answer. */
const sendContent = <Arrived>(address: string, content: Blob, { onProgress, signal }: SendOptions) =>
  new Promise<Arrived | Refusal>((resolve, reject) => {
    const request = new XMLHttpRequest()
    const stop = () => request.abort()
    let silence: ReturnType<typeof setTimeout> | undefined
    const listen = () => {
      clearTimeout(silence)
      silence = setTimeout(stop, longestSilence)
    }
    signal.addEventListener('abort', stop)
    request.upload.addEventListener('progress', ({ loaded, total }) => {
      listen()
      onProgress(loaded / total)
    })
    request.addEventListener('loadend', () => {
      clearTimeout(silence)
      signal.removeEventListener('abort', stop)
      const { status, response } = request
      if (status === 0) reject(new Error('There was no answer.'))
      else if (status === 201 && response) resolve(response as Arrived)
      else resolve({ status, error: (response as { error?: string } | null)?.error })
    })
    request.open('POST', address)
    request.setRequestHeader('content-type', 'application/octet-stream')
    request.responseType = 'json'
    listen()
    request.send(content)
  })

export const sendFile = (address: string, query: Record<string, string>, file: File, options: SendOptions) =>
  sendContent<ArrivedFile>(`${address}?${new URLSearchParams({ ...query, name: file.name })}`, file, options)

/** The one of a form. Then the form only says which one it is. */
export const sendImage = (image: Blob, options: SendOptions) =>
  sendContent<KeptImage>('/api/manage/images', image, options)
/** One that a form gives to download. */
export const sendDocument = (document: Blob, name: string, options: SendOptions) =>
  sendContent<KeptDocument>(`/api/manage/documents?${new URLSearchParams({ name })}`, document, options)
export const getContent = async (address: string): Promise<Blob> => {
  const response = await fetch(address, { signal: AbortSignal.timeout(longestWait) })
  if (!response.ok) throw data(null, { status: response.status })
  return response.blob()
}

/** Nobody waits for it: if it does not arrive, the file goes by itself some days later. */
export const forgetFile = (id: string): void =>
  void fetch(`/api/files/${encodeURIComponent(id)}`, { method: 'DELETE', keepalive: true }).catch(
    () => undefined,
  )

async function sendAnswers<Body>(
  method: string,
  path: string,
  body: object,
  options?: RequestInit,
): Promise<Body | Refusal> {
  const response = await send(method, path, body, options)
  if (response.ok) return (await response.json()) as Body
  const { error } = (await response.json().catch(() => ({}))) as { error?: string }
  return { status: response.status, error }
}
