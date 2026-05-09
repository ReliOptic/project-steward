export type SliceDecision = 'pass' | 'warn' | 'fail';

export interface IssueContractInput {
  title: string;
  body: string;
}

export interface SliceCheck {
  name: 'observable_outcome' | 'acceptance_criteria' | 'verification' | 'scope' | 'non_goals';
  passed: boolean;
  reason: string;
}

export interface SliceValidationResult {
  decision: SliceDecision;
  checks: SliceCheck[];
  warnings: string[];
}

const HORIZONTAL_TITLE_PATTERN = /\b(create|add|build)\s+(service layer|api layer|database layer|schema|models?|components?)\b/i;

export function validateIssueContract(issue: IssueContractInput): SliceValidationResult {
  const checks: SliceCheck[] = [
    {
      name: 'observable_outcome',
      passed: hasSection(issue.body, 'What to build') && sectionText(issue.body, 'What to build').length > 0,
      reason: hasSection(issue.body, 'What to build') ? 'Observable outcome is described.' : 'Missing observable outcome section.',
    },
    {
      name: 'acceptance_criteria',
      passed: hasSection(issue.body, 'Acceptance criteria') && /- \[[ xX]\]/.test(sectionText(issue.body, 'Acceptance criteria')),
      reason: hasSection(issue.body, 'Acceptance criteria') && /- \[[ xX]\]/.test(sectionText(issue.body, 'Acceptance criteria'))
        ? 'Acceptance criteria checklist is present.'
        : 'Missing acceptance criteria section with checklist items.',
    },
    {
      name: 'verification',
      passed: hasSection(issue.body, 'Verification'),
      reason: hasSection(issue.body, 'Verification') ? 'Verification section is present.' : 'Missing verification section.',
    },
    {
      name: 'scope',
      passed: hasSection(issue.body, 'Scope'),
      reason: hasSection(issue.body, 'Scope') ? 'Scope section is present.' : 'Missing scope section.',
    },
    {
      name: 'non_goals',
      passed: hasAnySection(issue.body, ['Out of scope', 'Non-goals', 'Non goals']),
      reason: hasAnySection(issue.body, ['Out of scope', 'Non-goals', 'Non goals']) ? 'Non-goals are present.' : 'Missing non-goals or out-of-scope section.',
    },
  ];

  const warnings: string[] = [];
  if (HORIZONTAL_TITLE_PATTERN.test(issue.title)) {
    warnings.push('Title looks like a horizontal phase rather than a vertical slice.');
  }

  if (checks.some((check) => !check.passed)) {
    return { decision: 'fail', checks, warnings };
  }

  return { decision: warnings.length > 0 ? 'warn' : 'pass', checks, warnings };
}

function hasAnySection(body: string, headings: string[]): boolean {
  return headings.some((heading) => hasSection(body, heading));
}

function hasSection(body: string, heading: string): boolean {
  return new RegExp(`^##\\s+${escapeRegExp(heading)}\\s*$`, 'im').test(body);
}

function sectionText(body: string, heading: string): string {
  const pattern = new RegExp(`^##\\s+${escapeRegExp(heading)}\\s*$([\\s\\S]*?)(?=^##\\s+|\\z)`, 'im');
  return pattern.exec(body)?.[1]?.trim() ?? '';
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
