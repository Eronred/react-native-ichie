// Makes sure CHANGELOG.md has a section for a version and prints that section's text.
//
//   node .github/scripts/changelog.mjs 0.2.0            writes the section if it is missing
//   node .github/scripts/changelog.mjs 0.2.0 --dry-run  only prints what it would write
//
// A section written by hand is kept. A missing one is made from what reached main since
// the last tag: the title of each merged pull request, and the subject of each commit
// pushed directly.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const [version, flag] = process.argv.slice(2);
if (!/^\d+\.\d+\.\d+/.test(version ?? '')) {
  console.error('Usage: changelog.mjs <version> [--dry-run]');
  process.exit(1);
}

const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

/** The text under "## <version>", up to the next "## ", or null when there is none. */
function sectionOf(changelog) {
  const lines = changelog.split('\n');
  const start = lines.findIndex((line) => line.trim() === `## ${version}`);
  if (start < 0) return null;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith('## '));
  return (end < 0 ? rest : rest.slice(0, end)).join('\n').trim();
}

function changesSinceLastTag() {
  let range = 'HEAD';
  try {
    range = `${git('describe', '--tags', '--abbrev=0')}..HEAD`;
  } catch {
    // No tag yet: everything on main.
  }
  const log = git('log', '--first-parent', '--pretty=%s%x1f%b%x1e', range);
  const entries = [];
  for (const record of log.split('\x1e')) {
    const [subject = '', body = ''] = record.trim().split('\x1f');
    if (subject === '' || /^Release v\d/.test(subject)) continue;
    const merge = /^Merge pull request #(\d+)/.exec(subject);
    if (merge) {
      const title = body.split('\n').find((line) => line.trim() !== '');
      entries.push(`- ${(title ?? subject).trim()} (#${merge[1]})`);
    } else {
      entries.push(`- ${subject}`);
    }
  }
  return entries.length > 0 ? entries.join('\n') : '- Maintenance.';
}

const changelog = readFileSync('CHANGELOG.md', 'utf8');
let section = sectionOf(changelog);

if (section === null || section === '') {
  section = changesSinceLastTag();
  if (flag !== '--dry-run') {
    const block = `## ${version}\n\n${section}\n\n`;
    const first = changelog.search(/^## /m);
    writeFileSync(
      'CHANGELOG.md',
      first < 0
        ? `${changelog.trimEnd()}\n\n${block}`
        : changelog.slice(0, first) + block + changelog.slice(first)
    );
  }
}

console.log(section);
