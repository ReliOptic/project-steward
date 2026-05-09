import { Octokit } from '@octokit/rest';

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

export interface StewardError {
  code: 'github_error' | 'rate_limited' | 'label_not_found';
  message: string;
}

export interface IssueContract {
  number: number;
  title: string;
  body: string;
  state: string;
  labels: string[];
  url: string;
}

export interface PullRequestContract {
  number: number;
  url: string;
}

interface GitHubClientOptions {
  repository: string;
  octokit?: MinimalOctokit;
}

interface MinimalOctokit {
  rest: {
    issues?: {
      get?: (input: Record<string, unknown>) => Promise<{ data: RawIssue }>;
      listForRepo?: (input: Record<string, unknown>) => Promise<{ data: RawIssue[] }>;
      addLabels?: (input: Record<string, unknown>) => Promise<unknown>;
      removeLabel?: (input: Record<string, unknown>) => Promise<unknown>;
      createComment?: (input: Record<string, unknown>) => Promise<{ data: { id: number; html_url: string } }>;
    };
    pulls?: {
      create?: (input: Record<string, unknown>) => Promise<{ data: { number: number; html_url: string } }>;
    };
    actions?: {
      getWorkflowRun?: (input: Record<string, unknown>) => Promise<{ data: Record<string, unknown> }>;
      downloadWorkflowRunLogs?: (input: Record<string, unknown>) => Promise<{ url?: string; data?: unknown }>;
    };
  };
}

interface RawIssue {
  number: number;
  title: string;
  body?: string | null;
  state: string;
  labels: Array<string | { name?: string | null }>;
  html_url: string;
}

export function createGitHubClient(options: GitHubClientOptions) {
  const [owner, repo] = parseRepository(options.repository);
  const octokit = options.octokit ?? (new Octokit() as unknown as MinimalOctokit);

  return {
    getIssue: (issueNumber: number): Promise<Result<IssueContract, StewardError>> =>
      wrap(async () => toIssueContract(await required(octokit.rest.issues?.get)({ owner, repo, issue_number: issueNumber }).then((response) => response.data))),

    listIssues: (): Promise<Result<IssueContract[], StewardError>> =>
      wrap(async () => (await required(octokit.rest.issues?.listForRepo)({ owner, repo, state: 'open' })).data.map(toIssueContract)),

    addLabel: (input: { issueNumber: number; label: string }): Promise<Result<void, StewardError>> =>
      wrapVoid(async () => {
        await required(octokit.rest.issues?.addLabels)({ owner, repo, issue_number: input.issueNumber, labels: [input.label] });
      }),

    removeLabel: (input: { issueNumber: number; label: string }): Promise<Result<void, StewardError>> =>
      wrapVoid(async () => {
        await required(octokit.rest.issues?.removeLabel)({ owner, repo, issue_number: input.issueNumber, name: input.label });
      }),

    createComment: (input: { issueNumber: number; body: string }): Promise<Result<{ id: number; url: string }, StewardError>> =>
      wrap(async () => {
        const response = await required(octokit.rest.issues?.createComment)({ owner, repo, issue_number: input.issueNumber, body: input.body });
        return { id: response.data.id, url: response.data.html_url };
      }),

    createDraftPR: (input: { title: string; head: string; base: string; body: string }): Promise<Result<PullRequestContract, StewardError>> =>
      wrap(async () => {
        const response = await required(octokit.rest.pulls?.create)({ owner, repo, title: input.title, head: input.head, base: input.base, body: input.body, draft: true });
        return { number: response.data.number, url: response.data.html_url };
      }),

    getWorkflowRun: (runId: number): Promise<Result<Record<string, unknown>, StewardError>> =>
      wrap(async () => (await required(octokit.rest.actions?.getWorkflowRun)({ owner, repo, run_id: runId })).data),

    getWorkflowRunLogs: (runId: number): Promise<Result<{ url?: string; data?: unknown }, StewardError>> =>
      wrap(async () => await required(octokit.rest.actions?.downloadWorkflowRunLogs)({ owner, repo, run_id: runId })),
  };
}

function parseRepository(repository: string): [string, string] {
  const [owner, repo] = repository.split('/');
  if (!owner || !repo) {
    throw new Error(`Invalid repository: ${repository}`);
  }
  return [owner, repo];
}

function toIssueContract(issue: RawIssue): IssueContract {
  return {
    number: issue.number,
    title: issue.title,
    body: issue.body ?? '',
    state: issue.state,
    labels: issue.labels.map((label) => (typeof label === 'string' ? label : label.name ?? '')).filter(Boolean),
    url: issue.html_url,
  };
}

async function wrap<T>(operation: () => Promise<T>): Promise<Result<T, StewardError>> {
  try {
    return { ok: true, value: await operation() };
  } catch (error) {
    return { ok: false, error: toStewardError(error) };
  }
}

async function wrapVoid(operation: () => Promise<void>): Promise<Result<void, StewardError>> {
  return wrap(operation);
}

function required<T>(method: T | undefined): T {
  if (!method) {
    throw new Error('GitHub operation is not available');
  }
  return method;
}

function toStewardError(error: unknown): StewardError {
  const status = readStatus(error);
  const message = error instanceof Error ? error.message : 'Unknown GitHub error';

  if (status === 403 && readHeader(error, 'x-ratelimit-remaining') === '0') {
    return { code: 'rate_limited', message };
  }

  if (status === 404 && /label/i.test(message)) {
    return { code: 'label_not_found', message };
  }

  return { code: 'github_error', message };
}

function readStatus(error: unknown): number | undefined {
  return typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number' ? error.status : undefined;
}

function readHeader(error: unknown, header: string): string | undefined {
  if (typeof error !== 'object' || error === null || !('response' in error)) {
    return undefined;
  }
  const response = error.response;
  if (typeof response !== 'object' || response === null || !('headers' in response)) {
    return undefined;
  }
  const headers = response.headers;
  if (typeof headers !== 'object' || headers === null || !(header in headers)) {
    return undefined;
  }
  const value = (headers as Record<string, unknown>)[header];
  return typeof value === 'string' ? value : undefined;
}
