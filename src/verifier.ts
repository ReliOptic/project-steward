import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execaCommand } from 'execa';
import YAML from 'yaml';

export type VerifierCommandName = 'test' | 'lint' | 'typecheck' | 'build';

export interface VerifierCommandResult {
  name: VerifierCommandName;
  command: string;
  exitCode: number | null;
  passed: boolean;
  output: string;
}

export interface VerifierResult {
  blocked: boolean;
  passed: boolean;
  commands: VerifierCommandResult[];
}

interface RepoProfile {
  commands?: Partial<Record<VerifierCommandName, string>>;
}

export async function runVerifier(input: { cwd: string; requiredCommands: VerifierCommandName[] }): Promise<VerifierResult> {
  const profile = loadRepoProfile(input.cwd);
  const missing = input.requiredCommands.filter((name) => !profile.commands?.[name]);

  if (missing.length > 0) {
    return {
      blocked: true,
      passed: false,
      commands: missing.map((name) => ({
        name,
        command: '',
        exitCode: null,
        passed: false,
        output: `Missing required verifier command: ${name}`,
      })),
    };
  }

  const commands: VerifierCommandResult[] = [];
  for (const name of input.requiredCommands) {
    const command = profile.commands?.[name];
    if (!command) {
      continue;
    }
    const result = await execaCommand(command, { cwd: input.cwd, shell: true, reject: false });
    commands.push({
      name,
      command,
      exitCode: result.exitCode ?? null,
      passed: result.exitCode === 0,
      output: excerpt([result.stdout, result.stderr].filter(Boolean).join('\n')),
    });
  }

  return {
    blocked: false,
    passed: commands.every((command) => command.passed),
    commands,
  };
}

function loadRepoProfile(cwd: string): RepoProfile {
  return YAML.parse(readFileSync(join(cwd, '.steward', 'repo-profile.yml'), 'utf8')) as RepoProfile;
}

function excerpt(output: string): string {
  return output.length > 4000 ? output.slice(0, 4000) : output;
}
