import { describe, expect, it } from 'vitest';
import { createGitHubClient } from '../src/github-client.js';

describe('GitHub API client', () => {
  it('returns a typed issue contract without exposing raw Octokit responses', async () => {
    const client = createGitHubClient({
      repository: 'owner/repo',
      octokit: {
        rest: {
          issues: {
            get: async () => ({ data: { number: 7, title: 'Fix bug', body: 'Body', state: 'open', labels: [{ name: 'afk' }], html_url: 'https://github.test/7' } }),
          },
        },
      },
    });

    await expect(client.getIssue(7)).resolves.toEqual({
      ok: true,
      value: { number: 7, title: 'Fix bug', body: 'Body', state: 'open', labels: ['afk'], url: 'https://github.test/7' },
    });
  });

  it('creates draft pull requests and returns the PR number and URL', async () => {
    const calls: unknown[] = [];
    const client = createGitHubClient({
      repository: 'owner/repo',
      octokit: {
        rest: {
          pulls: {
            create: async (input: unknown) => {
              calls.push(input);
              return { data: { number: 12, html_url: 'https://github.test/pull/12' } };
            },
          },
        },
      },
    });

    await expect(client.createDraftPR({ title: 'Change', head: 'feature', base: 'main', body: 'Body' })).resolves.toEqual({
      ok: true,
      value: { number: 12, url: 'https://github.test/pull/12' },
    });
    expect(calls).toEqual([{ owner: 'owner', repo: 'repo', title: 'Change', head: 'feature', base: 'main', body: 'Body', draft: true }]);
  });

  it('maps rate limit failures to typed StewardError results', async () => {
    const client = createGitHubClient({
      repository: 'owner/repo',
      octokit: {
        rest: {
          issues: {
            listForRepo: async () => {
              throw Object.assign(new Error('API rate limit exceeded'), { status: 403, response: { headers: { 'x-ratelimit-remaining': '0' } } });
            },
          },
        },
      },
    });

    await expect(client.listIssues()).resolves.toMatchObject({
      ok: false,
      error: { code: 'rate_limited', message: 'API rate limit exceeded' },
    });
  });

  it('maps missing labels to typed errors instead of throwing', async () => {
    const client = createGitHubClient({
      repository: 'owner/repo',
      octokit: {
        rest: {
          issues: {
            removeLabel: async () => {
              throw Object.assign(new Error('Label does not exist'), { status: 404 });
            },
          },
        },
      },
    });

    await expect(client.removeLabel({ issueNumber: 4, label: 'missing' })).resolves.toEqual({
      ok: false,
      error: { code: 'label_not_found', message: 'Label does not exist' },
    });
  });
});
