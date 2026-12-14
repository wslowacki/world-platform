import { resolve } from 'node:path';
import {
  extractLinks,
  findBrokenLinks,
  headingAnchors,
  slugify,
  trackedMarkdownFiles,
} from './check-links.mjs';

const root = resolve(import.meta.dirname, '../../..');

describe('documentation links', () => {
  it('has no broken relative links or anchors in the repository', () => {
    const problems = findBrokenLinks(root, trackedMarkdownFiles(root));
    expect(problems.map((p) => `${p.file}: ${p.link} (${p.problem})`)).toEqual(
      [],
    );
  });
});

describe('slugify', () => {
  it.each([
    [
      '3.20. Proces, praca z AI i decyzje architektoniczne',
      '320-proces-praca-z-ai-i-decyzje-architektoniczne',
    ],
    [
      'A7. Lint: ESLint czy Oxlint (P1) [Decyzja]',
      'a7-lint-eslint-czy-oxlint-p1-decyzja',
    ],
    ['3.16. Pipeline treści i build', '316-pipeline-treści-i-build'],
    ['0014. `AGENTS.md` and Agent Skills', '0014-agentsmd-and-agent-skills'],
    ['Guardrails', 'guardrails'],
    ['See [the docs](docs/x.md) here', 'see-the-docs-here'],
  ])('%s → %s', (heading, slug) => {
    expect(slugify(heading)).toBe(slug);
  });
});

describe('headingAnchors', () => {
  it('numbers repeated headings and ignores headings in code blocks', () => {
    const markdown = [
      '# Title',
      '## Notes',
      '## Notes',
      '```',
      '## Not a heading',
      '```',
    ].join('\n');
    expect([...headingAnchors(markdown)]).toEqual([
      'title',
      'notes',
      'notes-1',
    ]);
  });
});

describe('extractLinks', () => {
  it('returns relative links and images, skipping external links and code', () => {
    const markdown = [
      '[a](docs/a.md) ![img](img/x.png) [web](https://example.com) [mail](mailto:x@y.z)',
      '`[code](not/a/link.md)`',
      '```',
      '[fenced](not/a/link.md)',
      '```',
      '[anchor](#guardrails)',
    ].join('\n');
    expect(extractLinks(markdown)).toEqual([
      'docs/a.md',
      'img/x.png',
      '#guardrails',
    ]);
  });
});
