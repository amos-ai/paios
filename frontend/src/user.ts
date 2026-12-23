/**
 * Who to greet, from frontend/.env.local. Git ignores that file, so no name reaches the repository.
 * Both are undefined without it. Functions, so that tests can set the values.
 */
export function userName(): string | undefined {
  return import.meta.env.VITE_USER_NAME?.trim() || undefined
}

export function userInitials(): string | undefined {
  return import.meta.env.VITE_USER_INITIALS?.trim() || userName()?.charAt(0).toUpperCase()
}
