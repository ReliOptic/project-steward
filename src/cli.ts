import { readFileSync, realpathSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Command } from 'commander';
import { z } from 'zod';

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
    .action(() => {
      console.log('steward init is not implemented yet.');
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
