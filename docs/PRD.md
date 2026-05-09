# Project Steward PRD

## Problem Statement

오픈소스 프로젝트를 운영하거나 새 제품을 만들 때, 개발자는 아이디어 정리, 요구사항 구체화, 이슈 분해, 구현, 테스트, 리뷰, CI 실패 대응, 릴리즈 준비, 커뮤니티 응답을 모두 직접 관리해야 한다. AI 코딩 도구는 코드 작성에는 도움이 되지만, 모호한 아이디어를 검증 가능한 작업 단위로 바꾸고, GitHub 운영 흐름과 CI/CD 품질 게이트까지 일관되게 관리하는 데에는 한계가 있다.

특히 다음 문제가 반복된다.

- 아이디어가 바로 코드 생성으로 이어져 요구사항 불일치가 발생한다.
- 큰 작업이 수평적 단계로 쪼개져 뒤늦게 통합 문제가 드러난다.
- AI가 긴 세션 안에서 맥락이 흐려져 품질이 떨어진다.
- PRD, 계획 문서, 구현 코드가 시간이 지나며 서로 어긋난다.
- AI가 만든 코드가 테스트하기 어려운 얕은 모듈을 늘린다.
- 메인테이너는 AI가 만든 PR까지 추가로 리뷰해야 하므로 부담이 커진다.
- CI 실패, 이슈 분류, 반복 답변 같은 운영 업무가 계속 사람에게 돌아온다.

Project Steward는 GitHub 기반 오픈소스 프로젝트를 대상으로, 아이디어에서 운영까지 이어지는 반복 가능한 제품 개발·유지보수 워크플로를 제공한다.

## Solution

Project Steward는 GitHub 저장소에 연결되는 범용 프로젝트 운영 에이전트이다. 사용자의 초기 아이디어를 받아 질문을 통해 의도를 정렬하고, PRD를 만들고, PRD를 검증 가능한 vertical slice 이슈로 분해하고, 안전한 작업은 구현 에이전트에게 맡기며, 테스트·리뷰·CI·QA 결과를 다시 이슈와 운영 지식으로 환류한다.

Project Steward는 단일 AI 코딩 도구가 아니라 다음 역할을 조합한 운영 시스템이다.

- Product Steward: 아이디어를 구체화하고 PRD를 작성한다.
- Architecture Steward: 테스트 가능한 깊은 모듈과 경계를 설계한다.
- Issue Steward: PRD를 GitHub 이슈와 작업 보드로 분해한다.
- Implementation Steward: 작은 이슈 단위로 TDD 구현을 수행한다.
- Review Steward: fresh context에서 구현 결과를 리뷰한다.
- CI Steward: GitHub Actions 실패를 분석하고 낮은 위험의 수정 PR을 만든다.
- Maintenance Steward: 이슈, PR, 문서, 릴리즈 준비, 커뮤니티 응답을 관리한다.

핵심 원칙은 다음과 같다.

1. 사람은 방향, 범위, 제품 감각, 최종 품질 판단을 맡는다.
2. 에이전트는 작고 검증 가능한 작업을 반복 처리한다.
3. 모든 구현은 테스트 가능한 vertical slice 단위로 진행한다.
4. AI 세션은 작게 유지하고, 필요한 맥락만 당겨 쓰게 한다.
5. 구현자와 리뷰자는 가능한 한 분리된 맥락에서 작동한다.
6. 오래된 계획 문서는 현재 사실로 오해되지 않도록 GitHub 이슈 흐름에서 닫히고 추적된다.
7. 위험한 작업은 자동화하지 않고 사람 승인으로 에스컬레이션한다.

## User Stories

1. As a solo maintainer, I want to turn a rough product idea into a structured PRD, so that I can start building without losing the original intent.
2. As a solo maintainer, I want the agent to ask clarifying questions before writing code, so that hidden assumptions are surfaced early.
3. As a product owner, I want to define goals and non-goals, so that the project does not expand uncontrollably.
4. As a developer, I want the PRD to include user stories, so that implementation work remains user-centered.
5. As a developer, I want the PRD to include testing decisions, so that quality expectations are explicit before coding begins.
6. As a tech lead, I want the system to identify deep modules, so that the codebase remains testable and understandable.
7. As a tech lead, I want module boundaries to be considered before implementation, so that AI-generated code does not fragment the architecture.
8. As a maintainer, I want PRDs to become GitHub issues, so that planning artifacts enter the same workflow as implementation work.
9. As a maintainer, I want large features broken into vertical slice issues, so that each issue produces end-to-end feedback.
10. As a maintainer, I want issues to declare blocking relationships, so that agents can safely parallelize work.
11. As a maintainer, I want issues labeled as human-in-loop or AFK, so that only safe work is delegated autonomously.
12. As a developer, I want each implementation task to start with a failing test when practical, so that the agent has a concrete feedback loop.
13. As a developer, I want the agent to run lint, typecheck, tests, and build checks, so that changes are verified before review.
14. As a reviewer, I want implementation summaries to include verification evidence, so that I can review quickly.
15. As a reviewer, I want a separate review agent to inspect the diff, so that implementation blind spots are caught before human review.
16. As a maintainer, I want the agent to create draft PRs rather than merge directly, so that I retain final control.
17. As a maintainer, I want CI failures classified by type, so that repeated failures can be handled with playbooks.
18. As a maintainer, I want low-risk CI failures such as lint, formatting, docs, and simple type errors to be repaired automatically, so that I spend less time on repetitive work.
19. As a maintainer, I want high-risk changes escalated, so that the agent does not make product, security, release, or architecture decisions alone.
20. As an open-source contributor, I want fast, useful feedback on my PR, so that I know what to fix.
21. As an open-source contributor, I want the agent to distinguish real contributions from low-quality generated PRs, so that maintainer attention is protected.
22. As a project owner, I want repeated decisions captured as playbooks, so that future agent runs improve over time.
23. As a project owner, I want old PRDs and completed implementation plans to be visibly closed, so that stale documents do not mislead future agents.
24. As a team member, I want QA findings to create new issues, so that manual review feeds the backlog instead of being lost in chat.
25. As a release manager, I want release readiness checks summarized, so that I know what remains before publishing.
26. As a security-conscious maintainer, I want secrets, releases, dependency additions, and destructive operations blocked by policy, so that automation cannot cause irreversible damage.
27. As a platform builder, I want Project Steward to support different agent runtimes, so that the project is not tied to one AI vendor or coding tool.
28. As a platform builder, I want GitHub to be the first adapter but not the only possible adapter, so that the system can later support GitLab or other trackers.
29. As a developer, I want repository profiling to discover commands and conventions, so that the agent adapts to each project.
30. As a maintainer, I want a local-first open-source setup, so that teams can inspect, customize, and self-host the system.

## Implementation Decisions

- Project Steward will be GitHub-first and runtime-agnostic.
- The core system will not depend on a single agent framework. Agent runtimes will be connected through adapters.
- The first supported source of truth will be GitHub Issues, Pull Requests, GitHub Actions, labels, and project boards.
- Planning artifacts will be represented as GitHub issues or issue-linked records rather than permanent source-code documentation by default.
- Completed PRDs and implementation issues will be closed instead of treated as always-current repository documentation.
- The system will distinguish human-in-loop work from AFK work.
- Product direction, scope decisions, QA taste, merge, release, security decisions, dependency additions, and public API changes require human approval.
- Low-risk work may be delegated: docs fixes, lint fixes, formatting, simple typecheck fixes, test additions, reproduction scripts, CI log analysis, and draft PR creation.
- The implementation flow will prefer vertical slices over horizontal phases.
- Each issue should produce observable, testable progress through the system.
- The system will maintain a repository profile containing language, package manager, common commands, CI workflows, test commands, release mechanism, and project conventions.
- A policy gate will evaluate every proposed action before execution.
- Action execution will happen through typed action objects rather than free-form direct tool use where possible.
- The initial action set will include issue creation, label management, comment creation, branch creation, draft PR creation, check summary creation, and workflow log retrieval.
- The first autonomous implementation target will be low-risk CI repair and small issue implementation.
- Implementation agents will work in isolated branches or worktrees.
- Parallel agents will operate only on independent issues whose blocking relationships allow concurrent work.
- Reviewer agents will run in fresh context and will receive coding standards and policy explicitly.
- Implementer agents may pull coding standards and playbooks as needed, while reviewer agents receive them as mandatory review criteria.
- The system will prefer deep modules with small public interfaces and strong external behavior tests.
- The system will avoid creating many shallow files or tightly coupled helpers without a clear test boundary.
- QA findings will be converted into new issues with labels, priority, reproduction steps, and acceptance criteria.
- CI failure repair will use playbooks classified by failure type.
- The memory system will be a map of pointers to current policies and playbooks, not an unbounded transcript dump.

### Proposed Core Modules

- Event Intake: receives GitHub events and normalizes them.
- Repository Profiler: detects project language, commands, package manager, CI workflows, and conventions.
- Context Builder: gathers issue, PR, diff, logs, relevant files, repository rules, and playbooks.
- Clarification Engine: turns vague ideas into focused questions and alignment notes.
- PRD Writer: converts aligned intent into a product requirements document.
- Issue Decomposer: converts PRDs into vertical slice GitHub issues with dependencies and labels.
- Policy Gate: evaluates whether proposed actions are allowed, require approval, or are forbidden.
- Planner: selects the next safe task based on labels, dependencies, risk, and project state.
- Implementer Runtime Adapter: runs an external coding agent in an isolated workspace.
- Verifier: runs tests, lint, typecheck, build, smoke checks, or configured validation commands.
- Reviewer: reviews commits and PRs against standards, architecture, tests, and policy.
- GitHub Adapter: performs GitHub issue, PR, comment, label, workflow, and check operations.
- Playbook Registry: stores repeatable operational recipes for issue triage, CI repair, PR review, TDD, release checks, and QA.
- Memory Map: points agents to current policies, playbooks, profiles, and active project state.

### Suggested Action Contract

Every agent-proposed action should be represented as a structured command with risk metadata.

Required fields:

- action type
- target repository
- target issue or PR
- branch name when applicable
- files affected when known
- risk level
- required verification
- rollback or stop condition
- human approval requirement

## Testing Decisions

- Tests should focus on external behavior, not implementation details.
- Deep modules should be tested through their public interface.
- The system should avoid tests that merely lock in internal helper function behavior.
- Policy Gate tests should prove that forbidden actions cannot execute even if an agent proposes them.
- Context Builder tests should verify that the right repository facts, issue data, PR diff, and CI logs are gathered for a given event.
- Repository Profiler tests should cover common project types such as Node, Python, Go, Rust, and documentation-only repositories.
- Issue Decomposer tests should verify that generated issues are vertical slices rather than purely database/API/UI phases.
- Planner tests should verify dependency ordering and parallel work selection.
- CI Steward tests should cover lint, formatting, typecheck, test failure, install failure, flaky test, and infrastructure failure classification.
- Verifier tests should check command execution, failure capture, summary generation, and stop conditions.
- Reviewer tests should check that missing tests, unrelated changes, risky dependency additions, public API changes, and architecture violations are flagged.
- GitHub Adapter tests should use mocked GitHub API responses for unit tests and a sandbox repository for integration tests.
- End-to-end tests should simulate an idea becoming a PRD, PRD becoming issues, one issue becoming a draft PR, and CI feedback becoming a follow-up issue.
- Human approval flows should be tested so that merge, release, dependency addition, and secret-sensitive actions cannot bypass review.

## Out of Scope

- Automatic merge to the default branch.
- Automatic release publishing.
- Automatic package publishing.
- Secret access or secret rotation.
- Security vulnerability remediation without human review.
- License changes.
- Destructive Git operations.
- Broad dependency migrations without approval.
- Full multi-platform support beyond GitHub in the first version.
- Fully automated product ideation without human alignment.
- Fully automated visual or UX taste decisions.
- Replacing human code review for high-risk changes.
- Treating generated PRDs as permanent source-of-truth documentation after implementation is complete.

## Further Notes

Project Steward should be built as an open-source, self-hostable system. The first version should optimize for a narrow but complete loop:

1. Take a feature idea.
2. Ask clarification questions.
3. Generate a PRD.
4. Break it into vertical slice GitHub issues.
5. Select one low-risk issue.
6. Implement it with tests in an isolated branch.
7. Open a draft PR.
8. Run automated review and verification.
9. Escalate to a human for QA and merge.

The project should treat maintainability as a product feature. The system is successful only if it reduces maintainer burden without lowering project quality.
