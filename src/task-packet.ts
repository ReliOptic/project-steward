import { validateIssueContract } from './slice-validator.js';
import type { VerificationCommands } from './repository-profiler.js';

export interface TaskPacketIssue {
  title: string;
  body: string;
}

export interface TaskPacketProfile {
  repository: string;
  profile: { confirmed: boolean };
  language: string;
  packageManager: string;
  commands: VerificationCommands;
}

export function buildTaskPacketMarkdown(input: { issue: TaskPacketIssue; repoProfile: TaskPacketProfile }): string {
  const validation = validateIssueContract(input.issue);
  if (validation.decision === 'fail') {
    throw new Error(`Slice validation failed: ${validation.checks.filter((check) => !check.passed).map((check) => check.reason).join('; ')}`);
  }

  const allowedPaths = parseListSection(input.issue.body, 'Expected files');
  const acceptanceCriteria = sectionText(input.issue.body, 'Acceptance criteria');
  const nonGoals = firstSectionText(input.issue.body, ['Out of scope', 'Non-goals', 'Non goals']);
  const verificationCommands = Object.entries(input.repoProfile.commands);

  return [
    '# Steward Task Packet',
    '',
    '## Role',
    'Implementation Steward. Follow the issue contract, keep changes narrow, and verify before reporting completion.',
    '',
    '## Objective',
    input.issue.title,
    '',
    '## Issue Context',
    sectionText(input.issue.body, 'What to build'),
    '',
    '## Acceptance Criteria',
    acceptanceCriteria,
    '',
    '## Non-goals',
    nonGoals || '- No scope beyond the issue contract.',
    '',
    '## Repo Profile',
    `- repository: ${input.repoProfile.repository}`,
    `- language: ${input.repoProfile.language}`,
    `- packageManager: ${input.repoProfile.packageManager}`,
    `- confirmed: ${String(input.repoProfile.profile.confirmed)}`,
    '',
    '## Relevant File Hints',
    ...(allowedPaths.length > 0 ? allowedPaths.map((path) => `- ${path}`) : ['- No explicit file hints provided.']),
    '',
    '## Allowed Scope',
    ...(allowedPaths.length > 0 ? allowedPaths.map((path) => `- ${path}`) : ['- Files necessary to satisfy the issue acceptance criteria.']),
    '',
    '## Forbidden Actions',
    '- Do not merge pull requests',
    '- Do not publish packages or releases',
    '- Do not read or print secrets',
    '- Do not change licenses',
    '- Do not perform destructive git or filesystem operations',
    '',
    '## Verification Commands',
    ...(verificationCommands.length > 0 ? verificationCommands.map(([name, command]) => `- ${name}: ${command}`) : ['- No verification commands resolved.']),
    '',
    '## Output Contract',
    '- Summarize files changed, acceptance criteria satisfied, verification commands run, and remaining risks.',
    '',
  ].join('\n');
}

function parseListSection(body: string, heading: string): string[] {
  return sectionText(body, heading)
    .split('\n')
    .map((line) => /^-\s+(.*)$/.exec(line)?.[1]?.trim())
    .filter((value): value is string => Boolean(value));
}

function firstSectionText(body: string, headings: string[]): string {
  for (const heading of headings) {
    const value = sectionText(body, heading);
    if (value) {
      return value;
    }
  }
  return '';
}

function sectionText(body: string, heading: string): string {
  const pattern = new RegExp(`^##\\s+${escapeRegExp(heading)}\\s*$([\\s\\S]*?)(?=^##\\s+|\\z)`, 'im');
  return pattern.exec(body)?.[1]?.trim() ?? '';
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
