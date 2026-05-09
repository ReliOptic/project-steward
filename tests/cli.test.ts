import { describe, expect, it } from 'vitest';
import { createProgram } from '../src/cli.js';

function runCli(args: string[]): { output: string; errorCode?: string } {
  let output = '';
  const program = createProgram();

  program.configureOutput({
    writeOut: (text) => {
      output += text;
    },
    writeErr: (text) => {
      output += text;
    },
  });
  program.exitOverride((error) => {
    throw error;
  });

  try {
    program.parse(['node', 'steward', ...args]);
    return { output };
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error) {
      return { output, errorCode: String(error.code) };
    }
    throw error;
  }
}

describe('steward CLI scaffold', () => {
  it('prints command list in help output', () => {
    const result = runCli(['--help']);

    expect(result.errorCode).toBe('commander.helpDisplayed');
    expect(result.output).toContain('Usage: steward [options] [command]');
    expect(result.output).toContain('Commands:');
    expect(result.output).toContain('init');
    expect(result.output).toContain('verify');
  });

  it('prints the package version', () => {
    const result = runCli(['--version']);

    expect(result.errorCode).toBe('commander.version');
    expect(result.output.trim()).toBe('0.1.0');
  });
});
