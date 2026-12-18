/**
 * Admin's copy catalog (shared UX guidelines § 4): every string Admin shows
 * lives under `lib/ui-copy/admin/`, never in component markup. English is the
 * reference catalog and Korean the second language (D1); each Korean area is
 * typed as `Messages<typeof englishArea>`, so a missing, extra or re-typed key
 * fails `tsc`. The shape:
 *
 * - a leaf is a string, or a function that returns one when the text carries a
 *   value (`runCount(3)`), so components never concatenate copy;
 * - a branch is an object of leaves and branches, keyed in camelCase by where
 *   the text appears (`area.surface.element`).
 *
 * Conventions and the guard test: docs/ui/admin-copy-catalog.md.
 */
export type CopyLeaf = string | ((...args: never[]) => string);

export type CopyTree = {
  readonly [key: string]: CopyLeaf | CopyTree;
};

/** Checks an area's copy against the catalog shape and keeps its exact type. */
export function defineCopy<const T extends CopyTree>(copy: T): T {
  return copy;
}

/**
 * A translation of `T`: the same keys, string leaves stay strings (English
 * literal types widen), and function leaves keep their exact parameter list.
 */
export type Messages<T> = {
  readonly [K in keyof T]: T[K] extends (...args: infer A) => string
    ? (...args: A) => string
    : T[K] extends string
      ? string
      : Messages<T[K]>;
};
