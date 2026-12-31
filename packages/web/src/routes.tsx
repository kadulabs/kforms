import { Outlet, type RouteObject, ScrollRestoration } from 'react-router'
import {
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
import { FormPage } from './fill/form-page.tsx'
import { SentPage } from './fill/sent-page.tsx'
import { FormLayout } from './manage/form-layout.tsx'
import { ManageLayout, SignInProblem } from './manage/layout.tsx'
import { Members } from './manage/members.tsx'
import { MyForms } from './manage/my-forms.tsx'
import { ManageProblem, SubmissionNotFound } from './manage/problem.tsx'
import { SubmissionPage } from './manage/submission-page.tsx'
import { Submissions } from './manage/submissions.tsx'
import { Home } from './pages/home.tsx'
import { Loading, LoadError, NotFound, Problem } from './pages/problem.tsx'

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
              {
                id: 'managed-form',
                path: ':slug',
                loader: ({ params, request }) => getManagedForm(params.slug!, request),
                // Neither to search nor to go from an answer to another changes the form.
                shouldRevalidate: ({ currentParams, nextParams }) => currentParams.slug !== nextParams.slug,
                Component: FormLayout,
                ErrorBoundary: ManageProblem,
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
                        loader: ({ params, request }) => getSubmission(params.slug!, params.number!, request),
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
          {
            path: ':slug',
            loader: ({ params, request }) => getForm(params.slug!, request.signal),
            // To go from a step to another does not ask for the form again.
            shouldRevalidate: ({ currentParams, nextParams }) => currentParams.slug !== nextParams.slug,
            Component: FormPage,
          },
          {
            path: ':slug/sent',
            loader: ({ params, request }) => getForm(params.slug!, request.signal),
            Component: SentPage,
          },
          { path: '*', Component: NotFound },
        ],
      },
    ],
  },
]
