import { evaluate, tokenize } from './guard-git.mjs';

const onBranch = (branch) => ({ cwd: '/repo', getBranch: () => branch });

const blockedOnFeature = [
  'git commit --no-verify -m x',
  'git commit --no-v -m x',
  'git commit -n -m x',
  'git commit -anm "msg"',
  'git commit -nm "msg"',
  'HUSKY=0 git commit -m "wip"',
  'git -c core.hooksPath=/dev/null commit -m x',
  'git push --no-verify',
  'git push origin main',
  'git push origin +main',
  'git push origin refs/heads/main',
  'git push origin HEAD:main',
  'git push origin HEAD:refs/heads/main',
  'git push origin "main"',
  'git push --all origin',
  'git push --mirror',
  'git -C . push origin main',
  'echo hi && git push --no-verify',
  'GIT_TRACE=1 git push origin main',
  '(git push origin main)',
  'command git commit -n -m x',
  'env git commit --no-verify -m x',
  '/usr/bin/git push origin main',
  'git switch main && git merge feat/x',
  'git checkout main; git commit -m "fix: x"',
];

const allowedOnFeature = [
  'git status',
  'git commit -m "feat: x"',
  'git commit -m "docs: explain why --no-verify is forbidden"',
  'git commit -m "fix: drop the -n flag"',
  'git commit -am "feat: x"',
  'git push -u origin chore/agent-config',
  'git push origin feat/main-menu',
  'pnpm nx test',
  "cat > notes.md <<'EOF'\nmentions git push origin main and --no-verify\nEOF",
  'git switch -c feat/new && git commit -m "feat: y"',
];

describe('guard-git on a feature branch', () => {
  it.each(blockedOnFeature)('blocks: %s', (command) => {
    expect(evaluate(command, onBranch('feat/x'))).not.toBeNull();
  });

  it.each(allowedOnFeature)('allows: %s', (command) => {
    expect(evaluate(command, onBranch('feat/x'))).toBeNull();
  });
});

describe('guard-git on main', () => {
  it.each(['git commit -m "feat: x"', 'git merge feat/x', 'git push'])(
    'blocks: %s',
    (command) => {
      expect(evaluate(command, onBranch('main'))).not.toBeNull();
    },
  );

  it.each(['git status', 'git pull --ff-only', 'git switch -c feat/x'])(
    'allows: %s',
    (command) => {
      expect(evaluate(command, onBranch('main'))).toBeNull();
    },
  );
});

describe('tokenize', () => {
  it('keeps quoted text in one word and splits on shell operators', () => {
    expect(tokenize('git commit -m "a; b | c" && git push')).toEqual([
      ['git', 'commit', '-m', 'a; b | c'],
      ['git', 'push'],
    ]);
  });
});
