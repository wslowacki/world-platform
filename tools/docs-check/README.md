# @platform/docs-check

Checks that relative links and heading anchors in the repository's Markdown files resolve, so links from ADRs into the PRDs keep working when headings change. Anchors follow GitHub's rules (lowercase, punctuation removed, spaces as hyphens, `-1` suffixes for repeated headings).

The test runs whenever any `.md` file in the repository changes (`inputs` in `package.json`): `pnpm nx test @platform/docs-check`.
