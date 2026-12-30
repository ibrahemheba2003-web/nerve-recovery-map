// Release only the reviewed, committed HTML to the fork. Never write to main or upstream.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const repo = 'ibrahemheba2003-web/nerve-recovery-map';
function run(name, args, input) {
  return execFileSync(name, args, { encoding: 'utf8', input }).trim();
}
function api(path, data, method = 'POST') {
  const args = ['api', 'repos/' + repo + '/' + path];
  if (data) args.push('--method', method, '--input', '-');
  return JSON.parse(run('gh', args, data ? JSON.stringify(data) : undefined));
}
const source = run('git', ['rev-parse', 'HEAD']);
run('node', ['build.js', '--check']);
run('git', ['diff', '--exit-code', 'HEAD', '--', 'index.html', 'src', 'build.js']);
const html = readFileSync('index.html', 'utf8');
if (!html.includes('nrm_synthetic_v3') || !html.includes('عرض تجريبي'))
  throw Error('Expected synthetic demo build');
const branch = 'gh-pages';
const prior = api('git/matching-refs/heads/gh-pages').find((r) => r.ref === 'refs/heads/' + branch);
const entry = (path, content) => ({ path, mode: '100644', type: 'blob', content });
const tree = api('git/trees', { tree: [entry('index.html', html), entry('.nojekyll', '')] });
if (
  tree.tree.find((f) => f.path === 'index.html').sha !==
    run('git', ['rev-parse', 'HEAD:index.html']) ||
  tree.tree.length !== 2
)
  throw Error('Unexpected release contents');
if (prior && api('git/commits/' + prior.object.sha).tree.sha === tree.sha) {
  console.log('The release branch already matches this build.');
} else {
  const release = api('git/commits', {
    tree: tree.sha,
    parents: prior ? [prior.object.sha] : [],
    message: 'Publish synthetic Nerve Recovery Map demo from ' + source,
  });
  if (prior) api('git/refs/heads/' + branch, { sha: release.sha, force: false }, 'PATCH');
  else api('git/refs', { ref: 'refs/heads/' + branch, sha: release.sha });
  console.log('Release commit', release.sha);
}
console.log('Pages publishing source: gh-pages, / (root). Verify Settings → Pages separately.');
