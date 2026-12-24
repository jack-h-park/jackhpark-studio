# Admin copy catalog

Admin (`/admin/*`) keeps every string it shows in one typed catalog,
`lib/ui-copy/admin/`, never in component markup. This is the shared UX
guidelines' language rule (§ 4) applied to the Console profile. Admin offers
English, the default, and Korean, the second language (D1, amended
2026-12-17). The public pages and the public chat stay English only.

## Shape

- English is the reference catalog: one file per area (`shell`, `signIn`,
  `states`, `ingestion`, `documents`, `interviewBank`, `chatConfig`);
  `ingestion` is assembled from `ingestion-overview.ts` and
  `ingestion-runs.ts`.
- Korean mirrors it under `lib/ui-copy/admin/ko/`, one file per English file.
  Each Korean area is typed `Messages<typeof englishArea>`, so a missing,
  extra or re-typed key fails `tsc`.
- Components and hooks read the copy with `useAdminCopy()` from
  `@/lib/ui-copy/admin/context`, inside the function, never at module scope.
  Plain helpers in `lib/admin/` take the copy (`AdminCopy`) as their last
  parameter. `getServerSideProps` gets it from `readAdminLocale(req)` in
  `lib/admin/request-locale.ts`, for text it builds on the server (read-failure
  summaries).
- Keys are camelCase and read `area.surface.element`, for example
  `copy.ingestion.systemHealth.title` or `copy.states.readFailure.partialHint`.
- A leaf is a string, or a function when the text carries a value
  (`copy.states.readFailure.errorTitle(subject)`). Components never
  concatenate copy around a value; the function returns the whole sentence.
- English areas are wrapped in `defineCopy()`, which rejects any leaf that is
  not a string or a string-returning function.

## The language preference

- On `jackhpark.com` Admin cannot read the `jhp_lang` cookie the
  `*.jackpark.me` apps share, so it keeps its own `jhp_lang` cookie on this
  host (through the private gateway it is on their domain and uses theirs), with the same values (`en`, `ko`); an absent or unknown value means
  English (D16). Its path is `/` because client-side navigation fetches page
  data from `/_next/data/…`; only Admin routes read it (`isAdminPath`).
- Every Admin page's `getServerSideProps` returns `adminLocale`; `_app` puts it
  in `AdminLocaleProvider`. Public pages return none and render in English.
- The language radio sits under the theme radio in Admin's display settings
  popover (§ 12, D18). Choosing a language writes the cookie and re-runs the
  page's `getServerSideProps` (`router.replace`), so server-built text changes
  too.
- `<html lang>` follows the choice on Admin routes only: `_document` reads the
  cookie for `/admin/*` requests, and `_app` keeps the attribute in step across
  client-side navigation into and out of Admin.
- Numbers keep the `en-US` formatter (`ADMIN_LOCALE` in `lib/admin/format.ts`)
  in both languages; dates and times are built from parts
  (`YYYY-MM-DD HH:mm`) and read the same in both.

## Writing copy

- Add every new key to the English file and its Korean mirror in the same
  change; `tsc` fails otherwise.
- English: sentence case for titles, buttons, labels and status words; Title
  Case only for page names. Product and service names stay as named.
- Korean: 합니다체 for sentences; labels and buttons end in a noun or a verb
  stem. Never put a particle directly after an interpolated value (write
  `{n}개`, `{name} 항목을`, or restructure). Product, service and tool names,
  environment variables, file names and code tokens stay in Latin script.
  "Admin" is the surface's name and stays "Admin".
- `·` between items, `—` only as the empty-value mark (`EMPTY_VALUE` in
  `lib/admin/format.ts`).
- Use the shared state vocabulary (§ 5) in both languages. Shared state copy
  (Retry, Technical details, read failures) lives in `states`.

## The guard

`test/admin-copy-catalog.test.ts` checks:

- that `components/admin/`, `pages/admin/` and the Admin hooks write no
  user-visible text in place (a TypeScript-parser scan of JSX text, string
  children, visible attributes such as `aria-label`, `title` and
  `placeholder`, visible object keys such as `label` and `title`, `confirm()`
  messages, message setters and `new Error()` messages). A literal that is not
  copy, such as a code token rendered as data, can stay with a
  `copy-exempt: <reason>` comment on the line above it;
- that every leaf in both catalogs is a non-empty, unpadded string or a
  function, that Korean has English's keys and function arities, that English
  holds no Hangul, and that no Korean particle follows an interpolated value;
- the cookie rules: absent or unknown means English, and only `/admin` routes
  count as Admin.

The scan is syntactic: a string held in a constant with a neutral name and
rendered later is not caught. Review new Admin code for that case.

Out of scope: server API responses under `pages/api/` and the run-log lines the
server ingestor streams to the manual run log; they stay English.
