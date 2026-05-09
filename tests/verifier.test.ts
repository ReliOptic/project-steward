import { mkdirSync, writeFileSync } from 'node:fs';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { execaCommand } from 'execa';
import { runVerifier } from '../src/verifier.js';

vi.mock('execa', () => ({
  execaCommand: vi.fn(),
}));

const mockedExecaCommand = vi.mocked(execaCommand);

function repoWithProfile(commands: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'steward-verifier-'));
  mkdirSync(join(root, '.steward'));
  writeFileSync(join(root, '.steward', 'repo-profile.yml'), [
    'profile:',
    '  confirmed: true',
    'commands:',
    ...Object.entries(commands).map(([name, command]) => `  ${name}: ${command}`),
    '',
  ].join('\n'));
  return root;
}

describe('Verifier', () => {
  beforeEach(() => {
    mockedExecaCommand.mockReset();
  });

  it('resolves profile commands and returns per-command pass results', async () => {
    const cwd = repoWithProfile({ test: 'pnpm test', typecheck: 'pnpm typecheck' });
    mockedExecaCommand.mockResolvedValue({ exitCode: 0, stdout: 'ok', stderr: '' } as never);

    const result = await runVerifier({ cwd, requiredCommands: ['test', 'typecheck'] });

    expect(result).toEqual({
      blocked: false,
      passed: true,
      commands: [
        { name: 'test', command: 'pnpm test', exitCode: 0, passed: true, output: 'ok' },
        { name: 'typecheck', command: 'pnpm typecheck', exitCode: 0, passed: true, output: 'ok' },
      ],
    });
    expect(mockedExecaCommand).toHaveBeenCalledWith('pnpm test', { cwd, shell: true, reject: false });
    expect(mockedExecaCommand).toHaveBeenCalledWith('pnpm typecheck', { cwd, shell: true, reject: false });
  });

  it('returns failed results with stdout and stderr excerpts', async () => {
    const cwd = repoWithProfile({ test: 'pnpm test' });
    mockedExecaCommand.mockResolvedValue({ exitCode: 1, stdout: 'test failed', stderr: 'stack trace' } as never);

    await expect(runVerifier({ cwd, requiredCommands: ['test'] })).resolves.toEqual({
      blocked: false,
      passed: false,
      commands: [{ name: 'test', command: 'pnpm test', exitCode: 1, passed: false, output: 'test failed\nstack trace' }],
    });
  });

  it('blocks implementation when a required command is missing', async () => {
    const cwd = repoWithProfile({ test: 'pnpm test' });

    await expect(runVerifier({ cwd, requiredCommands: ['test', 'lint'] })).resolves.toEqual({
      blocked: true,
      passed: false,
      commands: [{ name: 'lint', command: '', exitCode: null, passed: false, output: 'Missing required verifier command: lint' }],
    });
    expect(mockedExecaCommand).not.toHaveBeenCalled();
  });
});
