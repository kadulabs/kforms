import { Outlet, replace, type RouteObject, ScrollRestoration } from 'react-router'
import {
  getDraft,
  getForm,
  getForms,
  getInstallation,
  getManagedForm,
  getManagedForms,
  getMembers,
  getSession,
  getSubmission,
  getSubmissions,
} from './api.ts'
import { EditPage } from './edit/edit-page.tsx'
import { moveDraft } from './fill/draft.ts'
import { FormPage } from './fill/form-page.tsx'
import { SentPage } from './fill/sent-page.tsx'
import { FormLayout } from './manage/form-layout.tsx'
import { ManageLayout, SignInProblem } from './manage/layout.tsx'
import { Members } from './manage/members.tsx'
import { MyForms } from './manage/my-forms.tsx'
import { NewForm } from './manage/new-form.tsx'
import { ManageProblem, SubmissionNotFound } from './manage/problem.tsx'
import { SubmissionPage } from './manage/submission-page.tsx'
import { Submissions } from './manage/submissions.tsx'
import { Home } from './pages/home.tsx'
import { Loading, LoadError, NotFound, Problem } from './pages/problem.tsx'

/** A form can be asked for with an address that it had before. Then the browser goes to the one that it has now. */
async function openForm(slug: string, signal: AbortSignal) {
  const form = await getForm(slug, signal)
  if (form.slug === slug) return form
  moveDraft(slug, form.slug)
  throw replace(`/${form.slug}`)
}
async function openManagedForm(slug: string, request: Request) {
  const form = await getManagedForm(slug, request)
  if (form.slug !== slug) throw replace(`/manage/${form.slug}`)
  return form
}

export const routes: RouteObject[] = [
  {
    id: 'installation',
    loader: ({ request }) => getInstallation(request.signal),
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
          { index: true, loader: ({ request }) => getForms(request.signal), Component: Home },
          {
            id: 'session',
            path: 'manage',
            loader: ({ request }) => getSession(request),
            Component: ManageLayout,
            ErrorBoundary: SignInProblem,
            children: [
              { index: true, loader: ({ request }) => getManagedForms(request), Component: MyForms },
              { path: 'new', Component: NewForm },
              {
                id: 'managed-form',
                path: ':slug',
                loader: ({ params, request }) => openManagedForm(params.slug!, request),
                // Neither to search nor to go from an answer to another changes the form.
                shouldRevalidate: ({ currentParams, nextParams }) => currentParams.slug !== nextParams.slug,
                ErrorBoundary: ManageProblem,
                children: [
                  {
                    path: 'edit',
                    loader: ({ params, request }) => getDraft(params.slug!, request),
                    Component: EditPage,
                  },
                  {
                    Component: FormLayout,
                    children: [
                      {
                        ErrorBoundary: ManageProblem,
                        children: [
                          {
                            index: true,
                            loader: ({ params, request }) => getSubmissions(params.slug!, request),
                            Component: Submissions,
                          },
                          {
                            path: 'submissions/:number',
                            loader: ({ params, request }) =>
                              getSubmission(params.slug!, params.number!, request),
                            Component: SubmissionPage,
                          },
                          {
                            path: 'members',
                            loader: ({ params, request }) => getMembers(params.slug!, request),
                            Component: Members,
                          },
                          { path: '*', Component: SubmissionNotFound },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
          {
            path: ':slug',
            loader: ({ params, request }) => openForm(params.slug!, request.signal),
            // To go from a step to another does not ask for the form again.
            shouldRevalidate: ({ currentParams, nextParams }) => currentParams.slug !== nextParams.slug,
            Component: FormPage,
          },
          {
            path: ':slug/sent',
            loader: ({ params, request }) => openForm(params.slug!, request.signal),
            Component: SentPage,
          },
          { path: '*', Component: NotFound },
        ],
      },
    ],
  },
]
