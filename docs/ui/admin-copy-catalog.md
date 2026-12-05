# Admin copy catalog

Admin (`/admin/*`) keeps every string it shows in one typed catalog,
`lib/ui-copy/admin/`, never in component markup. This is the shared UX
guidelines' language rule (§ 4) applied to the Console profile. Admin is
English only (D1), so the catalog has one locale.

## Shape

- `adminCopy` (from `@/lib/ui-copy/admin`) is the only entry point. Areas are
  the Admin sections plus three cross-cutting ones:
  `shell`, `signIn`, `states`, `ingestion`, `documents`, `interviewBank`,
  `chatConfig`. One file per area; `ingestion` is assembled from
  `ingestion-overview.ts` and `ingestion-runs.ts`.
- Keys are camelCase and read `area.surface.element`, for example
  `adminCopy.ingestion.systemHealth.title` or
  `adminCopy.states.readFailure.partialHint`.
- A leaf is a string, or a function when the text carries a value
  (`adminCopy.states.readFailure.errorTitle(subject)`). Components never
  concatenate copy around a value; the function returns the whole sentence.
- Each area is wrapped in `defineCopy()`, which rejects any leaf that is not a
  string or a string-returning function and keeps the exact key types, so a
  mistyped key fails `tsc`.

## Writing copy

- Sentence case for titles, buttons, labels and status words; Title Case only
  for page names. Product and service names stay as named.
- `·` between items, `—` only as the empty-value mark (`EMPTY_VALUE` in
  `lib/admin/format.ts`).
- Use the shared state vocabulary (§ 5). Shared state copy (Retry, Technical
  details, read failures) lives in `adminCopy.states`.

## The guard

`test/admin-copy-catalog.test.ts` scans `components/admin/`, `pages/admin/`
and the Admin hooks with the TypeScript parser and fails on user-visible text
written in place: JSX text, string children, visible attributes (`aria-label`,
`title`, `placeholder`, …), visible object keys (`label`, `title`, …),
`confirm()` messages, message setters and `new Error()` messages. A literal that
is not copy, such as a code token rendered as data, can stay with a
`copy-exempt: <reason>` comment on the line above it.

The scan is syntactic: a string held in a constant with a neutral name and
rendered later is not caught. Review new Admin code for that case.

Out of scope: server API responses under `pages/api/` and the run-log lines the
server ingestor streams to the manual run log.
