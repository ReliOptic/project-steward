import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import YAML from 'yaml';

export type VerificationCommands = Partial<Record<'test' | 'lint' | 'typecheck' | 'build', string>>;

export interface RepoProfileDraft {
  repository: string;
  profile: {
    confirmed: false;
  };
  language: string;
  packageManager: string;
  commands: VerificationCommands;
}

const SCRIPT_TO_COMMAND = ['test', 'lint', 'typecheck', 'build'] as const;

export function createRepoProfileDraft(root: string, repository: string): RepoProfileDraft {
  const packageJsonPath = join(root, 'package.json');
  const makefilePath = join(root, 'Makefile');
  const commands: VerificationCommands = {};

  let language = 'unknown';
  let packageManager = 'unknown';

  if (existsSync(packageJsonPath)) {
    const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as {
      scripts?: Record<string, string>;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };
    language = dependencies.typescript || existsSync(join(root, 'tsconfig.json')) ? 'typescript' : 'javascript';
    packageManager = detectNodePackageManager(root);

    for (const script of SCRIPT_TO_COMMAND) {
      if (packageJson.scripts?.[script]) {
        commands[script] = `${packageManager} ${script}`;
      }
    }
  } else if (existsSync(join(root, 'pyproject.toml'))) {
    language = 'python';
    packageManager = existsSync(join(root, 'uv.lock')) ? 'uv' : existsSync(join(root, 'poetry.lock')) ? 'poetry' : 'python';
    commands.test = packageManager === 'uv' ? 'uv run pytest' : packageManager === 'poetry' ? 'poetry run pytest' : 'python -m pytest';
  } else if (existsSync(join(root, 'go.mod'))) {
    language = 'go';
    packageManager = 'go';
    commands.test = 'go test ./...';
    commands.build = 'go build ./...';
  }

  if (existsSync(makefilePath)) {
    for (const target of parseMakeTargets(readFileSync(makefilePath, 'utf8'))) {
      if (SCRIPT_TO_COMMAND.includes(target as (typeof SCRIPT_TO_COMMAND)[number])) {
        commands[target as keyof VerificationCommands] = `make ${target}`;
      }
    }
  }

  return {
    repository,
    profile: { confirmed: false },
    language,
    packageManager,
    commands,
  };
}

export function writeRepoProfileDraft(root: string, draft: RepoProfileDraft): string {
  const stewardDir = join(root, '.steward');
  mkdirSync(stewardDir, { recursive: true });
  const profilePath = join(stewardDir, 'repo-profile.yml');
  writeFileSync(profilePath, YAML.stringify(draft));
  return profilePath;
}

export function isProfileConfirmed(root: string): boolean {
  const profilePath = join(root, '.steward', 'repo-profile.yml');
  if (!existsSync(profilePath)) {
    return false;
  }

  const parsed = YAML.parse(readFileSync(profilePath, 'utf8')) as { profile?: { confirmed?: unknown } } | null;
  return parsed?.profile?.confirmed === true;
}

function detectNodePackageManager(root: string): string {
  if (existsSync(join(root, 'pnpm-lock.yaml'))) {
    return 'pnpm';
  }
  if (existsSync(join(root, 'yarn.lock'))) {
    return 'yarn';
  }
  if (existsSync(join(root, 'package-lock.json'))) {
    return 'npm';
  }
  return 'npm';
}

function parseMakeTargets(contents: string): string[] {
  return contents
    .split('\n')
    .map((line) => /^([A-Za-z0-9_-]+):(?:\s|$)/.exec(line)?.[1])
    .filter((target): target is string => Boolean(target));
}
