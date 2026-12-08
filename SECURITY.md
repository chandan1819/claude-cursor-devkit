# Security

## Reporting

This is a personal repository. If you find a vulnerability, open a private security advisory
on GitHub (*Security → Report a vulnerability*) rather than a public issue.

## Design notes

- Hooks run locally with your user's permissions and make no network calls.
- Hooks read the payload the tool sends on stdin and never print file contents or secrets.
- Blocking checks are defence in depth, not a sandbox: a determined command can evade pattern
  matching. Keep Claude Code's permission rules and Cursor's command allow-list in place.
- On internal errors hooks fail open (the action proceeds, an error goes to stderr) so a bug
  cannot lock you out; the Claude adapter never returns an explicit "allow", so your own
  permission prompts still apply.
- Session notes and lessons live in `~/.devkit` (mode 600 files), outside any repository.
