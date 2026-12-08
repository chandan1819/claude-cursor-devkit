#!/usr/bin/env node
'use strict';
/**
 * claude-cursor-devkit installer.
 *
 *   node scripts/install.js <claude|cursor|all> [options]
 *   node scripts/install.js uninstall [--project <dir>] [--dry-run]
 *   node scripts/install.js status
 *
 * Options:
 *   --project <dir>   install into a project (.claude/ or .cursor/ inside <dir>) instead of your home dir
 *   --mode <m>        claude only: "plugin" (default; installs rules, the plugin provides the rest)
 *                     or "copy" (copies agents/commands/skills and merges hooks into settings.json)
 *   --only <list>     comma list of rules,agents,commands,skills,hooks
 *   --dry-run         show what would change without writing anything
 *   --force           overwrite files the installer did not create (a backup is kept)
 */

const path = require('path');
const fs = require('fs');
const installer = require('./lib/installer');

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') args.dryRun = true;
    else if (a === '--force') args.force = true;
    else if (a === '-h' || a === '--help') args.help = true;
    else if (['--project', '--mode', '--only'].includes(a)) {
      const v = argv[++i];
      if (!v || v.startsWith('--')) throw new Error(`${a} needs a value`);
      args[a.slice(2)] = v;
    } else if (a.startsWith('--')) throw new Error(`unknown option ${a}`);
    else args._.push(a);
  }
  return args;
}

function usage() {
  const src = fs.readFileSync(__filename, 'utf8');
  return src.slice(src.indexOf('/**') + 3, src.indexOf('*/')).replace(/^ \* ?/gm, '').trim();
}

const rel = p => p.replace(require('os').homedir(), '~');

function printReport(label, report, dryRun) {
  const verb = dryRun ? 'would write' : 'wrote';
  console.log(`\n${label}`);
  console.log(`  ${verb}: ${report.written.length} file(s), unchanged: ${report.unchanged.length}, merged configs: ${report.merged.length}`);
  report.merged.forEach(f => console.log(`  merged hooks into ${rel(f)}`));
  report.backedUp.forEach(f => console.log(`  backup: ${rel(f)}`));
  if (report.skipped.length) {
    console.log(`  skipped ${report.skipped.length} existing file(s) not created by devkit (use --force to replace, a backup is kept):`);
    report.skipped.slice(0, 10).forEach(f => console.log(`    - ${rel(f)}`));
    if (report.skipped.length > 10) console.log(`    … and ${report.skipped.length - 10} more`);
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];
  if (args.help || !cmd) {
    console.log(usage());
    return cmd ? 0 : 1;
  }

  const project = args.project ? path.resolve(args.project) : null;
  if (project && !fs.existsSync(project)) throw new Error(`project directory not found: ${project}`);

  if (cmd === 'status') {
    const m = JSON.parse(fs.existsSync(installer.manifestPath()) ? fs.readFileSync(installer.manifestPath(), 'utf8') : '{"files":{},"merges":[]}');
    console.log(`manifest: ${rel(installer.manifestPath())}`);
    console.log(`installed files: ${Object.keys(m.files).length}`);
    m.merges.forEach(x => console.log(`hooks merged into: ${rel(x.dest)}`));
    return 0;
  }

  if (cmd === 'uninstall') {
    const r = installer.uninstall({ dryRun: args.dryRun, prefix: project || undefined });
    console.log(`${args.dryRun ? 'would remove' : 'removed'} ${r.removed.length} file(s); hook entries removed from ${r.unmerged.length} config(s).`);
    if (r.kept.length) {
      console.log(`kept ${r.kept.length} file(s) you modified:`);
      r.kept.forEach(f => console.log(`  - ${rel(f)}`));
    }
    return 0;
  }

  const targets = cmd === 'all' ? ['claude', 'cursor'] : [cmd];
  if (!targets.every(t => ['claude', 'cursor'].includes(t))) throw new Error(`unknown command "${cmd}" (use claude, cursor, all, uninstall or status)`);
  const mode = args.mode || 'plugin';
  if (!['plugin', 'copy'].includes(mode)) throw new Error('--mode must be plugin or copy');
  const only = args.only ? args.only.split(',').map(s => s.trim()).filter(Boolean) : undefined;

  for (const target of targets) {
    const p = installer.plan({ target, scope: project ? 'project' : 'user', project, mode, with: only });
    const report = installer.apply(p, { dryRun: args.dryRun, force: args.force });
    const where = project ? rel(project) : '~';
    printReport(`${target === 'claude' ? 'Claude Code' : 'Cursor'} → ${where}${target === 'claude' ? ` (mode: ${mode})` : ''}`, report, args.dryRun);
    p.notes.forEach(n => console.log(`  ${n}`));
  }
  if (args.dryRun) console.log('\nDry run: nothing was written.');
  else console.log('\nDone. Restart Claude Code / reload Cursor to pick up the changes.');
  return 0;
}

try {
  process.exitCode = main();
} catch (err) {
  console.error(`error: ${err.message}`);
  process.exitCode = 1;
}
