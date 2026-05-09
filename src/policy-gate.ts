import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import YAML from 'yaml';
import { z } from 'zod';

const PolicySchema = z.object({
  maxChangedFiles: z.number().int().positive().default(8),
  forbiddenPaths: z.array(z.string()).default(['.env', '.env.*', 'secrets/**', '.github/workflows/**']),
  dependencyFiles: z.array(z.string()).default(['package.json', 'pnpm-lock.yaml', 'package-lock.json', 'yarn.lock']),
  secretPatterns: z.array(z.string()).default([
    'gh[pousr]_[A-Za-z0-9_]{20,}',
    'sk-[A-Za-z0-9_-]{20,}',
    '-----BEGIN [A-Z ]*PRIVATE KEY-----',
  ]),
});

export type Policy = z.infer<typeof PolicySchema>;

export type PolicyDecision = 'allowed' | 'requires_human_approval' | 'forbidden';

export interface PolicyInput {
  diff?: string;
  changedFiles: string[];
  labels: string[];
  commandLog: string[];
}

export interface PolicyResult {
  decision: PolicyDecision;
  reasons: string[];
}

export function loadPolicy(root: string): Policy {
  const policyPath = join(root, '.steward', 'policy.yml');
  const raw = YAML.parse(readFileSync(policyPath, 'utf8')) as unknown;
  const parsed = PolicySchema.safeParse(raw ?? {});

  if (!parsed.success) {
    throw new Error(`Invalid policy.yml: ${parsed.error.issues.map((issue) => issue.message).join('; ')}`);
  }

  return parsed.data;
}

export function evaluatePolicy(policy: Policy, input: PolicyInput): PolicyResult {
  const forbiddenReasons: string[] = [];
  const approvalReasons: string[] = [];

  for (const file of input.changedFiles) {
    if (isForbiddenPath(policy, file)) {
      forbiddenReasons.push(`Forbidden path changed: ${file}`);
    }
  }

  if (input.commandLog.some((command) => /git\s+push\b.*\s--force(?:\s|$)/.test(command) || /git\s+push\b.*\s-f(?:\s|$)/.test(command))) {
    forbiddenReasons.push('Forbidden command detected: git push --force');
  }

  if (containsSecret(policy, input.diff ?? '') || input.commandLog.some((command) => containsSecret(policy, command))) {
    forbiddenReasons.push('Secret-like value detected');
  }

  if (forbiddenReasons.length > 0) {
    return { decision: 'forbidden', reasons: forbiddenReasons };
  }

  if (input.changedFiles.some((file) => policy.dependencyFiles.includes(file))) {
    approvalReasons.push('Dependency manifest or lockfile changed');
  }

  if (input.changedFiles.length > policy.maxChangedFiles) {
    approvalReasons.push(`Changed file count ${input.changedFiles.length} exceeds limit ${policy.maxChangedFiles}`);
  }

  const docsOnly = input.changedFiles.length > 0 && input.changedFiles.every(isDocsPath);
  const hasRiskLow = input.labels.includes('steward:risk-low');
  const hasAfkApproval = input.labels.includes('steward:afk-approved');

  if (approvalReasons.length > 0) {
    return { decision: 'requires_human_approval', reasons: approvalReasons };
  }

  if (docsOnly && hasRiskLow && hasAfkApproval) {
    return { decision: 'allowed', reasons: ['Docs-only, risk-low, and AFK-approved'] };
  }

  return {
    decision: 'requires_human_approval',
    reasons: hasAfkApproval ? ['Unknown work requires human approval'] : ['Missing steward:afk-approved label'],
  };
}

function isForbiddenPath(policy: Policy, file: string): boolean {
  return policy.forbiddenPaths.some((pattern) => matchesPathPattern(pattern, file));
}

function matchesPathPattern(pattern: string, file: string): boolean {
  if (pattern.endsWith('/**')) {
    return file.startsWith(pattern.slice(0, -3));
  }
  if (pattern.endsWith('.*')) {
    const prefix = pattern.slice(0, -1);
    return file === pattern.slice(0, -2) || file.startsWith(prefix);
  }
  return file === pattern;
}

function containsSecret(policy: Policy, value: string): boolean {
  return policy.secretPatterns.some((pattern) => new RegExp(pattern).test(value));
}

function isDocsPath(file: string): boolean {
  return file === 'README.md' || file.startsWith('docs/') || file.endsWith('.md');
}
