import { describe, expect, it } from 'vitest';
import { validateIssueContract } from '../src/slice-validator.js';

describe('Steward Issue Contract validator', () => {
  it('passes vertical slices with outcome, scope, non-goals, acceptance criteria, and verification', () => {
    expect(validateIssueContract({
      title: 'steward init — Repository Profiler + repo-profile.yml draft',
      body: `## What to build\nGenerate an inspectable repo profile draft.\n\n## Scope\nCLI init path.\n\n## Out of scope\nRunning agents.\n\n## Acceptance criteria\n- [ ] Creates .steward/repo-profile.yml\n\n## Verification\n- pnpm test\n`,
    })).toMatchObject({ decision: 'pass' });
  });

  it('warns on horizontal phase titles', () => {
    const result = validateIssueContract({
      title: 'Create service layer',
      body: `## What to build\nAdd service layer files.\n\n## Scope\nServices.\n\n## Out of scope\nUI.\n\n## Acceptance criteria\n- [ ] Service exists\n\n## Verification\n- pnpm test\n`,
    });

    expect(result.decision).toBe('warn');
    expect(result.warnings).toContain('Title looks like a horizontal phase rather than a vertical slice.');
  });

  it('fails when acceptance criteria or verification are missing', () => {
    expect(validateIssueContract({
      title: 'Add CLI command',
      body: `## What to build\nAdd a command.\n\n## Scope\nCLI.\n\n## Out of scope\nAPI.\n`,
    })).toMatchObject({
      decision: 'fail',
      checks: expect.arrayContaining([
        { name: 'acceptance_criteria', passed: false, reason: 'Missing acceptance criteria section with checklist items.' },
        { name: 'verification', passed: false, reason: 'Missing verification section.' },
      ]),
    });
  });
});
