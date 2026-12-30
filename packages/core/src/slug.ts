/** The first part of the addresses of the application. `manage` is for the pages of who creates forms. */
const reserved = new Set(['api', 'assets', 'auth', 'healthz', 'manage'])

/** The address of a form: what goes after the name of the server. */
export const isSlug = (value: string) =>
  /^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?$/.test(value) && !reserved.has(value)
