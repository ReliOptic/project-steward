# Project Steward

[![CI](https://github.com/ReliOptic/project-steward/actions/workflows/ci.yml/badge.svg)](https://github.com/ReliOptic/project-steward/actions/workflows/ci.yml)

Project Steward is an open-source GitHub-first project operating agent that helps take a software idea from clarification to PRD, GitHub issues, implementation, review, CI repair, and ongoing maintenance.

It is designed around a simple operating loop:

```text
Idea → Clarify → PRD → Vertical Slice Issues → TDD Implementation → Review → QA → Maintenance
```

## Goals

- Turn vague product ideas into structured PRDs.
- Break PRDs into small, testable GitHub issues.
- Prefer vertical slices over horizontal implementation phases.
- Run safe AFK implementation in isolated branches or worktrees.
- Use tests, typechecks, lint, CI, and review as feedback loops.
- Keep humans in control of direction, QA, merge, release, and high-risk decisions.
- Provide a runtime-agnostic architecture so different coding agents can be connected.

## Initial Scope

The first MVP focuses on GitHub repositories:

- GitHub Issues
- GitHub Pull Requests
- GitHub Actions failures
- labels and workflow summaries
- draft PR creation for low-risk changes

## Documentation

- [PRD](docs/PRD.md)

## Safety Posture

Project Steward does not automatically merge, release, publish packages, access secrets, change licenses, or perform destructive operations.


## Local Verification

Run the same checks as CI before opening a pull request:

```bash
pnpm typecheck
pnpm test
pnpm build
```
