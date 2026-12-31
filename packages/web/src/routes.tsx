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
import { moveDraft } from './fill/draft.ts'
import { FormPage, TrialPage } from './fill/form-page.tsx'
import { SentPage, TrialSentPage } from './fill/sent-page.tsx'
import type * as ManagePages from './manage/pages.ts'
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

const page = (name: keyof typeof ManagePages) => async () => (await import('./manage/pages.ts'))[name]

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
            lazy: { Component: page('ManageLayout'), ErrorBoundary: page('SignInProblem') },
            children: [
              {
                index: true,
                loader: ({ request }) => getManagedForms(request),
                lazy: { Component: page('MyForms') },
              },
              {
                path: 'new',
                loader: ({ request }) => getManagedForms(request),
                lazy: { Component: page('NewForm') },
              },
              {
                id: 'managed-form',
                path: ':slug',
                loader: ({ params, request }) => openManagedForm(params.slug!, request),
                // To search does not change the form, and what is done in another of its pages can.
                shouldRevalidate: ({ currentUrl, nextUrl }) =>
                  currentUrl.pathname !== nextUrl.pathname || currentUrl.search === nextUrl.search,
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
                            loader: ({ params, request }) => getSubmissions(params.slug!, request),
                            lazy: { Component: page('Submissions') },
                          },
                          {
                            path: 'submissions/:number',
                            loader: ({ params, request }) =>
                              getSubmission(params.slug!, params.number!, request),
                            lazy: { Component: page('SubmissionPage') },
                          },
                          { path: 'preview', lazy: { Component: page('PreviewPage') } },
                          {
                            path: 'publish',
                            loader: ({ params, request }) => getDraft(params.slug!, request),
                            lazy: { Component: page('PublishPage') },
                          },
                          {
                            path: 'members',
                            loader: ({ params, request }) => getMembers(params.slug!, request),
                            lazy: { Component: page('Members') },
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
          // It goes inside its preview, without what is around the other ones.
          {
            path: 'manage/:slug/preview/form',
            loader: ({ params, request }) => getDraft(params.slug!, request),
            shouldRevalidate: () => false,
            Component: TrialPage,
          },
          {
            path: 'manage/:slug/preview/form/sent',
            loader: ({ params, request }) => getDraft(params.slug!, request),
            Component: TrialSentPage,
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
