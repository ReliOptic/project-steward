import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const workflowPath = '.github/workflows/ci.yml';

describe('project CI workflow', () => {
  it('runs install, typecheck, test, and build for pull requests', () => {
    const workflow = readFileSync(workflowPath, 'utf8');

    expect(workflow).toContain('pull_request:');
    expect(workflow).toContain('pnpm install --frozen-lockfile');
    expect(workflow).toContain('pnpm typecheck');
    expect(workflow).toContain('pnpm test');
    expect(workflow).toContain('pnpm build');
  });

  it('documents CI status and local verification commands', () => {
    const readme = readFileSync('README.md', 'utf8');

    expect(readme).toContain('actions/workflows/ci.yml/badge.svg');
    expect(readme).toContain('pnpm typecheck');
    expect(readme).toContain('pnpm test');
    expect(readme).toContain('pnpm build');
  });
});
