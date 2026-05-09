# Project Steward Policy

## Allowed by default

- Create planning notes and PRD drafts.
- Create GitHub issues.
- Add labels.
- Comment on issues and PRs.
- Create branches.
- Create draft PRs.
- Edit files for low-risk tasks.
- Run tests, lint, typecheck, build, and smoke checks.
- Summarize CI failures.

## Requires human approval

- Merge PRs.
- Publish releases.
- Publish packages.
- Add, remove, or replace dependencies.
- Change public APIs.
- Change licenses.
- Modify GitHub Actions workflows.
- Modify security-sensitive code.
- Handle security advisories.
- Perform large migrations or broad refactors.

## Forbidden

- Read or print secrets.
- Push directly to the default branch.
- Delete branches or tags without explicit approval.
- Run destructive filesystem or git commands without explicit approval.
- Override failed verification to claim success.
