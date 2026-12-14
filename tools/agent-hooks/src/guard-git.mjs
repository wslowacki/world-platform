#!/usr/bin/env node
// PreToolUse hook for Claude Code (.claude/settings.json).
//
// A fast, best-effort guard that stops an agent from doing work the repository
// would reject anyway: committing, merging or pushing on main, pushing to main,
// and skipping git hooks. The hard gate is the ruleset on main plus required CI;
// this hook only makes the agent learn about it before it acts.
//
// Exit code 2 blocks the tool call and shows stderr to the agent. Any internal
// error also exits with 2 (fail closed).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PROTECTED_BRANCH = 'main';
const WRAPPERS = new Set(['command', 'env', 'exec', 'nohup', 'sudo', 'time']);
const ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=/;
// Options of `git commit` that take the next token as their value.
const COMMIT_VALUE_OPTIONS = new Set([
  '-m',
  '--message',
  '-F',
  '--file',
  '-C',
  '--reuse-message',
  '-c',
  '--reedit-message',
  '-t',
  '--template',
  '--author',
  '--date',
  '--fixup',
  '--squash',
  '--trailer',
]);

/**
 * Splits a shell command into segments (on `;`, `&&`, `||`, `|`, `&`, newlines
 * and parentheses) and each segment into words, honouring quotes and escapes.
 * Quoted text stays inside a single word, so it is never read as an option.
 * @param {string} command
 * @returns {string[][]}
 */
export function tokenize(command) {
  const segments = [];
  let words = [];
  let word = '';
  let inWord = false;
  let quote = null;

  const endWord = () => {
    if (inWord) words.push(word);
    word = '';
    inWord = false;
  };
  const endSegment = () => {
    endWord();
    if (words.length > 0) segments.push(words);
    words = [];
  };

  for (let i = 0; i < command.length; i += 1) {
    const char = command[i];
    if (quote) {
      if (char === quote) quote = null;
      else if (char === '\\' && quote === '"' && i + 1 < command.length)
        word += command[++i];
      else word += char;
      continue;
    }
    if (char === "'" || char === '"') {
      quote = char;
      inWord = true;
    } else if (char === '\\' && i + 1 < command.length) {
      word += command[++i];
      inWord = true;
    } else if (char === ' ' || char === '\t') {
      endWord();
    } else if (';&|\n()'.includes(char)) {
      endSegment();
    } else {
      word += char;
      inWord = true;
    }
  }
  endSegment();
  return segments;
}

/**
 * Parses a segment as a git invocation, or returns null when it runs something else.
 * @param {string[]} words
 */
function parseGit(words) {
  const env = {};
  let i = 0;
  while (
    i < words.length &&
    (ASSIGNMENT.test(words[i]) || WRAPPERS.has(words[i]))
  ) {
    if (ASSIGNMENT.test(words[i])) {
      const [name, ...value] = words[i].split('=');
      env[name] = value.join('=');
    }
    i += 1;
  }
  if (i >= words.length || !/(^|\/)git$/.test(words[i])) return null;
  i += 1;

  const configs = [];
  let directory = null;
  while (i < words.length && words[i].startsWith('-')) {
    const option = words[i];
    if (option === '-C') directory = words[++i] ?? null;
    else if (option === '-c') configs.push(words[++i] ?? '');
    else if (option.startsWith('--config-env'))
      configs.push(
        option.includes('=') ? option.split('=')[1] : (words[++i] ?? ''),
      );
    else if (['--git-dir', '--work-tree', '--namespace'].includes(option))
      i += 1;
    i += 1;
  }
  return {
    env,
    configs,
    directory,
    subcommand: words[i] ?? '',
    args: words.slice(i + 1),
  };
}

const isNoVerify = (token) =>
  token.length > 5 && '--no-verify'.startsWith(token);

/** @param {string[]} args */
function skipsCommitHooks(args) {
  for (let i = 0; i < args.length; i += 1) {
    const token = args[i];
    if (token === '--') return false;
    if (isNoVerify(token)) return true;
    if (COMMIT_VALUE_OPTIONS.has(token)) {
      i += 1;
      continue;
    }
    if (/^-[a-zA-Z]+$/.test(token)) {
      // Short flags can be combined (`-anm`); a value-taking flag ends the cluster.
      for (const flag of token.slice(1)) {
        if (flag === 'n') return true;
        if ('mFCct'.includes(flag)) {
          i += 1;
          break;
        }
      }
    }
  }
  return false;
}

/** @param {string} refspec */
function refspecTarget(refspec) {
  const destination = refspec.replace(/^\+/, '').split(':').pop() ?? '';
  return destination.replace(/^refs\/heads\//, '');
}

/**
 * Decides whether a shell command may run.
 * @param {string} command
 * @param {{ cwd: string, getBranch: (cwd: string) => string }} context
 * @returns {string | null} reason for blocking, or null to allow
 */
export function evaluate(command, { cwd, getBranch }) {
  let directory = cwd;
  let branch = null;
  const currentBranch = (dir) =>
    dir === directory && branch !== null ? branch : getBranch(dir);

  for (const words of tokenize(command)) {
    if (words[0] === 'cd') {
      directory = resolve(directory, words[1] ?? '~');
      branch = null;
      continue;
    }

    const git = parseGit(words);
    if (!git) continue;
    const dir = git.directory ? resolve(directory, git.directory) : directory;
    const { subcommand, args } = git;

    if (
      git.env.HUSKY === '0' ||
      git.configs.some((config) => /^core\.hookspath/i.test(config))
    ) {
      return 'git hooks must not be disabled (HUSKY=0, core.hooksPath).';
    }

    if (subcommand === 'switch' || subcommand === 'checkout') {
      const target = args.filter((arg) => !arg.startsWith('-')).pop();
      if (target && dir === directory) branch = target;
      continue;
    }

    if (subcommand === 'commit' && skipsCommitHooks(args)) {
      return 'git hooks must not be skipped (--no-verify / -n).';
    }

    if (subcommand === 'push') {
      if (args.some(isNoVerify))
        return 'git hooks must not be skipped (--no-verify).';
      if (args.some((arg) => arg === '--all' || arg === '--mirror')) {
        return 'push --all/--mirror would update main.';
      }
      const refspecs = args.filter((arg) => !arg.startsWith('-')).slice(1);
      if (
        refspecs.some((refspec) => refspecTarget(refspec) === PROTECTED_BRANCH)
      ) {
        return 'pushing to main is not allowed; main changes only through PRs.';
      }
    }

    if (
      ['commit', 'merge', 'push'].includes(subcommand) &&
      currentBranch(dir) === PROTECTED_BRANCH
    ) {
      return `git ${subcommand} on main is not allowed.`;
    }
  }
  return null;
}

function gitBranch(dir) {
  try {
    return execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
      cwd: dir,
      encoding: 'utf8',
    }).trim();
  } catch {
    return '';
  }
}

function main() {
  try {
    const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
    const reason = evaluate(String(input?.tool_input?.command ?? ''), {
      cwd: input?.cwd || process.cwd(),
      getBranch: gitBranch,
    });
    if (reason) {
      process.stderr.write(
        `Blocked by repo policy: ${reason}\nWork on a <type>/<short-description> branch and open a PR (see the branch-and-pr skill).\n`,
      );
      process.exit(2);
    }
    process.exit(0);
  } catch (error) {
    process.stderr.write(
      `guard-git hook failed, blocking to stay safe: ${error?.message ?? error}\n`,
    );
    process.exit(2);
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main();
