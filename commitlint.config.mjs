/**
 * Conventional Commits for commit messages and pull request titles.
 * Squash merge turns the PR title into the commit on main, so CI checks the title too.
 */
export default {
  extends: ['@commitlint/config-conventional'],
};
