import { mkdirSync, writeFileSync } from 'node:fs';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { evaluatePolicy, loadPolicy } from '../src/policy-gate.js';

function writePolicy(contents: string): string {
  const root = mkdtempSync(join(tmpdir(), 'steward-policy-'));
  mkdirSync(join(root, '.steward'));
  writeFileSync(join(root, '.steward', 'policy.yml'), contents);
  return root;
}

describe('Policy Gate', () => {
  it('validates policy.yml with zod when loading', () => {
    const root = writePolicy('maxChangedFiles: not-a-number\n');

    expect(() => loadPolicy(root)).toThrow(/Invalid policy.yml/);
  });

  it('forbids secret-sensitive files and force pushes', () => {
    const policy = loadPolicy(writePolicy('maxChangedFiles: 8\n'));

    expect(evaluatePolicy(policy, { changedFiles: ['.env'], labels: [], commandLog: [] })).toMatchObject({
      decision: 'forbidden',
    });
    expect(evaluatePolicy(policy, { changedFiles: ['src/app.ts'], labels: [], commandLog: ['git push --force'] })).toMatchObject({
      decision: 'forbidden',
    });
  });

  it('requires human approval for dependency changes and broad diffs', () => {
    const policy = loadPolicy(writePolicy('maxChangedFiles: 8\n'));

    expect(evaluatePolicy(policy, { changedFiles: ['package.json'], labels: ['steward:afk-approved'], commandLog: [] })).toMatchObject({
      decision: 'requires_human_approval',
    });
    expect(evaluatePolicy(policy, { changedFiles: Array.from({ length: 9 }, (_, index) => `src/file-${index}.ts`), labels: ['steward:afk-approved'], commandLog: [] })).toMatchObject({
      decision: 'requires_human_approval',
    });
  });

  it('allows docs-only risk-low work only after AFK approval', () => {
    const policy = loadPolicy(writePolicy('maxChangedFiles: 8\n'));

    expect(evaluatePolicy(policy, {
      changedFiles: ['docs/usage.md', 'README.md'],
      labels: ['steward:risk-low', 'steward:afk-approved'],
      commandLog: [],
    })).toMatchObject({ decision: 'allowed' });
  });

  it('requires human approval by default for unknown work', () => {
    const policy = loadPolicy(writePolicy('maxChangedFiles: 8\n'));

    expect(evaluatePolicy(policy, { changedFiles: ['src/new-feature.ts'], labels: ['steward:risk-low'], commandLog: [] })).toMatchObject({
      decision: 'requires_human_approval',
    });
  });
});
