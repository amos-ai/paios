export const BUTTON = 'rounded-lg border border-control px-3 py-1.5 text-sm hover:bg-raised disabled:opacity-50'
export const PRIMARY_BUTTON =
  'rounded-lg border border-transparent bg-accent px-3 py-1.5 text-sm font-medium text-on-accent hover:bg-accent/85 disabled:opacity-50'
export const INPUT = 'mt-1 w-full rounded-lg border border-control bg-canvas px-3 py-1.5'
/** A glass panel with a lit edge. Add the padding it needs. */
export const CARD = 'glass lit rounded-3xl'
/** The same panel for a list, with a line between the rows. */
export const LIST = `${CARD} divide-y divide-line`
/** A list inside a form. Solid, because glass must not be nested. */
export const INNER_LIST = 'divide-y divide-line rounded-xl border border-line bg-canvas'
/** The heading of a page. */
export const TITLE = 'text-2xl font-light md:text-3xl'
/** A page's loading or empty text. */
export const MESSAGE = `${CARD} p-5 text-muted`
