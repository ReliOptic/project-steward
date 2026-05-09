import { describe, expect, it } from 'vitest';
import { buildTaskPacketMarkdown } from '../src/task-packet.js';

describe('Task Packet builder', () => {
  const validIssue = {
    title: 'Add docs smoke test',
    body: `## What to build\nCreate a docs smoke test.\n\n## Scope\nDocs verification.\n\n## Out of scope\nPublishing.\n\n## Expected files\n- docs/usage.md\n- tests/docs-smoke.test.ts\n\n## Acceptance criteria\n- [ ] Docs smoke test runs\n\n## Verification\n- pnpm test\n`,
  };

  const profile = {
    repository: 'owner/repo',
    profile: { confirmed: true },
    language: 'typescript',
    packageManager: 'pnpm',
    commands: { test: 'pnpm test', typecheck: 'pnpm typecheck' },
  };

  it('renders all required sections, allowed paths, forbidden actions, and verification commands', () => {
    const markdown = buildTaskPacketMarkdown({ issue: validIssue, repoProfile: profile });

    for (const heading of [
      '## Role',
      '## Objective',
      '## Issue Context',
      '## Acceptance Criteria',
      '## Non-goals',
      '## Repo Profile',
      '## Relevant File Hints',
      '## Allowed Scope',
      '## Forbidden Actions',
      '## Verification Commands',
      '## Output Contract',
    ]) {
      expect(markdown).toContain(heading);
    }
    expect(markdown).toContain('- docs/usage.md');
    expect(markdown).toContain('- tests/docs-smoke.test.ts');
    expect(markdown).toContain('- Do not merge pull requests');
    expect(markdown).toContain('- test: pnpm test');
    expect(markdown).toContain('- typecheck: pnpm typecheck');
  });

  it('rejects issues that fail the slice validator before generating a packet', () => {
    expect(() => buildTaskPacketMarkdown({
      issue: { title: 'Create service layer', body: '## What to build\nLayer only.\n' },
      repoProfile: profile,
    })).toThrow(/Slice validation failed/);
  });
});
