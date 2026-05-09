import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import YAML from 'yaml';
import { main } from '../src/cli.js';

const originalCwd = process.cwd();

function tempRepo(): string {
  return mkdtempSync(join(tmpdir(), 'steward-profiler-'));
}

async function runCli(argv: string[]): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  const stdoutWrite = process.stdout.write;
  const stderrWrite = process.stderr.write;
  let stdout = '';
  let stderr = '';
  process.stdout.write = ((chunk: string | Uint8Array) => {
    stdout += String(chunk);
    return true;
  }) as typeof process.stdout.write;
  process.stderr.write = ((chunk: string | Uint8Array) => {
    stderr += String(chunk);
    return true;
  }) as typeof process.stderr.write;

  const previousExitCode = process.exitCode;
  process.exitCode = undefined;
  try {
    await main(['node', 'steward', ...argv]);
    return { stdout, stderr, exitCode: typeof process.exitCode === 'number' ? process.exitCode : 0 };
  } finally {
    process.stdout.write = stdoutWrite;
    process.stderr.write = stderrWrite;
    process.exitCode = previousExitCode;
  }
}

afterEach(() => {
  process.chdir(originalCwd);
});

describe('steward init repository profiling', () => {
  it('creates an unconfirmed Node pnpm profile with verification commands', async () => {
    const root = tempRepo();
    process.chdir(root);
    writeFileSync('package.json', JSON.stringify({ scripts: { test: 'vitest run', typecheck: 'tsc --noEmit', build: 'tsup' } }));
    writeFileSync('pnpm-lock.yaml', 'lockfileVersion: 9.0\n');
    writeFileSync('tsconfig.json', '{}\n');

    const result = await runCli(['init', '--repo', 'owner/repo']);

    expect(result.exitCode).toBe(0);
    const profile = YAML.parse(readFileSync('.steward/repo-profile.yml', 'utf8'));
    expect(profile).toMatchObject({
      repository: 'owner/repo',
      profile: { confirmed: false },
      language: 'typescript',
      packageManager: 'pnpm',
      commands: {
        test: 'pnpm test',
        typecheck: 'pnpm typecheck',
        build: 'pnpm build',
      },
    });
  });

  it('detects Python, Go, and Makefile command conventions', async () => {
    const pythonRoot = tempRepo();
    process.chdir(pythonRoot);
    writeFileSync('pyproject.toml', '[project]\nname = "demo"\n');
    await runCli(['init', '--repo', 'owner/python']);
    expect(YAML.parse(readFileSync('.steward/repo-profile.yml', 'utf8'))).toMatchObject({
      language: 'python',
      commands: { test: 'python -m pytest' },
    });

    const goRoot = tempRepo();
    process.chdir(goRoot);
    writeFileSync('go.mod', 'module example.com/demo\n');
    await runCli(['init', '--repo', 'owner/go']);
    expect(YAML.parse(readFileSync('.steward/repo-profile.yml', 'utf8'))).toMatchObject({
      language: 'go',
      commands: { test: 'go test ./...', build: 'go build ./...' },
    });

    const makeRoot = tempRepo();
    process.chdir(makeRoot);
    writeFileSync('Makefile', 'test:\n\techo test\nlint:\n\techo lint\n');
    await runCli(['init', '--repo', 'owner/make']);
    expect(YAML.parse(readFileSync('.steward/repo-profile.yml', 'utf8'))).toMatchObject({
      commands: { test: 'make test', lint: 'make lint' },
    });
  });

  it('refuses implementation while the repository profile is unconfirmed', async () => {
    const root = tempRepo();
    process.chdir(root);
    await mkdir('.steward');
    await writeFile('.steward/repo-profile.yml', 'profile:\n  confirmed: false\n');

    const result = await runCli(['implement']);

    expect(result.exitCode).toBe(1);
  });
});
