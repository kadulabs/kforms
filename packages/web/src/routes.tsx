import { Outlet, type RouteObject, ScrollRestoration } from 'react-router'
import { getForm, getForms, getInstallation } from './api.ts'
import { FormPage } from './fill/form-page.tsx'
import { SentPage } from './fill/sent-page.tsx'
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
