# Studio production release

Use this procedure for a separately approved Studio production release. Agree
on the full main commit SHA, the exact Vercel deployment and the change scope
before switching the production domains. Review effects on runtime
environment, cron and any data change, including whether the previous
deployment can still run.

A source-only merge can carry the exact `Studio-Release: source-only` line in
its final commit message. The Git integration's existing ignored-build
command uses that hold to skip build and domain assignment for that commit,
including when previous deployment Git metadata is missing. Review the
actual serving-to-target diff before a held merge and release its runtime
changes only with separate authorization. The marker is a hold, and it does
not approve a later release.

## Prepare and promote

The repository command is an operator-controlled promotion path. Vercel's
existing Git integration can still assign production domains automatically.
Before using this path as the production gate, obtain separate authorization
to configure staged production builds with automatic domain assignment
disabled. A source merge does not change this setting. Keep default Git
preview policy and existing monitors as configured.

Use an authorized Vercel CLI session for the Studio team and an authenticated
GitHub CLI. Check that the session can promote and roll back this project.
Stage a production build for the approved main commit without assigning the
custom production domains. Record its immutable `dpl_…` ID. The command will
accept only a Ready production build with GitHub source metadata for Studio
main and a successful main push run of the repository's CI for that exact SHA.

```bash
export VERCEL_SCOPE=jack-h-parks-projects
node scripts/ops/studio-production-release.mjs promote "$approved_sha" "$staged_deployment_id" "$receipt_file"
```

Use a new receipt file in the operator's private release records. The command
checks the live alias and writes its deployment ID and SHA, the candidate's ID
and SHA, the project and the CI run before requesting promotion. It refuses
to overwrite a receipt and rechecks the live alias just before promotion. If
the candidate already serves production, it runs verification and skips the
switch. Serialize promotions and rollbacks for this project.

## Verify and roll back

Both operations check the canonical HTTPS hostname on both sides of a
targeted smoke. Alias identity comes from the Vercel API. The HTTPS smoke
checks the production user path during that alias observation. It checks the homepage and sitemap and uses the
existing public API contract check. Capture the verified deployment ID, SHA
and check result. The normal deployment API check and sitemap workflow remain
in place. A standalone check can verify the current alias and HTTPS without
changing production:

```bash
node scripts/ops/studio-production-release.mjs verify "$expected_deployment_id"
```

If the switch or live checks fail, keep the receipt and inspect which
deployment currently owns the canonical domain. Follow the approved recovery
procedure using the same receipt:

```bash
node scripts/ops/studio-production-release.mjs rollback "$receipt_file"
```

Rollback checks the recorded previous deployment and refuses to replace an
unrelated active release. It verifies the restored alias and repeats the
HTTPS smoke. If verification fails, record the observed alias and the
remaining recovery action before reporting restoration.

Vercel rollback can restore earlier environment and cron configuration and
change future automatic domain assignment. Review those effects before rollback
and confirm the intended assignment setting before resuming normal releases.
See [staged production promotion](https://vercel.com/docs/deployments/promoting-a-deployment)
and [Instant Rollback](https://vercel.com/docs/instant-rollback).
