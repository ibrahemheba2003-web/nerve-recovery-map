// Run the historical tests with their own source, without checking out another branch.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const revision = '1ef66afbca2488aebb5552984afcc72823c8a2cc';
const cwd = mkdtempSync(join(tmpdir(), 'nrm-baseline-'));
const archive = execFileSync('git', ['archive', revision]);
execFileSync('tar', ['-xf', '-'], { cwd, input: archive });
symlinkSync(resolve('node_modules'), join(cwd, 'node_modules'), 'junction');
execFileSync('npm', ['run', 'check'], { cwd, stdio: 'inherit' });
