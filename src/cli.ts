import { readFileSync, realpathSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Command } from 'commander';
import { z } from 'zod';
import { createRepoProfileDraft, isProfileConfirmed, writeRepoProfileDraft } from './repository-profiler.js';

const PackageJsonSchema = z.object({
  version: z.string().min(1),
});

function readVersion(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = [resolve(here, '../package.json'), resolve(here, '../../package.json')];

  for (const candidate of candidates) {
    try {
      const parsed: unknown = JSON.parse(readFileSync(candidate, 'utf8'));
      return PackageJsonSchema.parse(parsed).version;
    } catch (error) {
      if (error instanceof SyntaxError || error instanceof Error) {
        continue;
      }
    }
  }

  return '0.0.0';
}

export function createProgram(): Command {
  const program = new Command();

  program
    .name('steward')
    .description('GitHub-first project operating agent CLI')
    .version(readVersion(), '-v, --version', 'print the steward CLI version')
    .showHelpAfterError()
    .showSuggestionAfterError();

  program
    .command('init')
    .description('create a Project Steward profile draft for a repository')
    .requiredOption('--repo <owner/repo>', 'GitHub repository in owner/repo format')
    .action((options: { repo: string }) => {
      const profilePath = writeRepoProfileDraft(process.cwd(), createRepoProfileDraft(process.cwd(), options.repo));
      console.log(`Created ${profilePath}`);
    });

  program
    .command('profile')
    .description('inspect repository facts and validation commands')
    .action(() => {
      console.log('steward profile is not implemented yet.');
    });

  program
    .command('verify')
    .description('run configured verification commands for the current task')
    .action(() => {
      console.log('steward verify is not implemented yet.');
    });

  program
    .command('implement')
    .description('run an approved implementation task')
    .action(() => {
      if (!isProfileConfirmed(process.cwd())) {
        console.error('Cannot implement: profile.confirmed is false in .steward/repo-profile.yml.');
        process.exitCode = 1;
        return;
      }

      console.log('steward implement is not implemented yet.');
    });

  program
    .command('run')
    .description('select and execute the next approved low-risk task')
    .action(() => {
      console.log('steward run is not implemented yet.');
    });

  return program;
}

export async function main(argv = process.argv): Promise<void> {
  await createProgram().parseAsync(argv);
}

function isCliEntrypoint(): boolean {
  const invokedPath = process.argv[1];

  if (!invokedPath) {
    return false;
  }

  return realpathSync(invokedPath) === fileURLToPath(import.meta.url);
}

if (isCliEntrypoint()) {
  await main();
}
