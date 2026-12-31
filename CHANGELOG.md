# Changelog

## Unreleased
- READMEs reordered around the visitor's questions: what it changes, where to start (one recommended path), trying it, trust and limits side by side, five tools to start with, then the full catalogue (unchanged, reordered) and the story. Old anchors still work. Root `CLAUDE.md` now recommends the base kit first.

## 0.3.2 — 2026-12-31
- **Security fix, please update** if you use the control centre (`assistant-complet/applis/centre`): the one-time login code made by `outils/liens/centre-code.sh` had only 6 digits, and the centre does not limit attempts, so it could be guessed during its one-hour life if the centre is reachable from the internet. It is now 32 random characters. Nothing else to change; the link works as before.

## 0.3.1 — 2026-12-31
- **Security fix, please update**: the unattended jobs (audit, self-tooling, radar, radar install, morning brief) also loaded your personal Claude Code settings, which could silently widen their `--allowedTools` list. They now ignore them (`--setting-sources project`) and refuse anything not listed (`--permission-mode dontAsk`). If your sign-in or environment variables come from `~/.claude/settings.json` (`apiKeyHelper`, `env`), set them in the cron environment instead.
- The two install jobs no longer run what they prepare: the next interactive session tests it, then asks you. They work in a temporary folder that is always removed.
- Changes to `.claude/` are staged under `claude/` (no dot), since Claude Code also refuses unattended writes to a staged `.claude/`.

## 0.3.0 — 2026-12-31
- New `assistant-complet/` folder (in French): cleaned copy of the full assistant, with its rules, 24 skills, 3 agents, guards, night jobs, 9 apps, remote access, PC wake-up, backups and how-to notes. Separate installer (`installe.sh`), credits and third-party licenses included.
- READMEs: full tool catalogue sorted by use, with every agent gathered in one theme. New root `CLAUDE.md`: guide for the Claude of anyone opening this repository.
- New `assistant-complet/outils/equipe/`: a template for a team of agents, one per role, working in turn and handing you a single report.
- `filter.sh`: fixed for bash 3.2 (macOS). Base kit install and hooks tested on a Mac.

## 0.2.0 — 2026-11-24
- Skills: project-lead, interview-me, call-the-sages, test-my-idea, resume, check-render, print-pdf, presentation-method, image-enhancer, image-prompt-series, place-logo.
- Agents: reader, writer, checker.
- Scripts and hooks: resume, guard-artifact, guard-pptx + pptx-check.py, booklet.py, ssh-hosts, session-trace, public-link.
- docs/tools.md: what each tool does, optional dependencies, third-party skills I use (with source and license).

## 0.1.0 — 2026-11-23
- First public release: memory template, startup / autosave / filter hooks, guards (secret, injection, reply, cost), pre/post-compact, ntfy alerts.
- Optional night jobs: nightly audit, self-tooling with rollback, morning radar with one-command install.
- Portable scripts (no GNU-only `date -d`, `find -printf`, `timeout`, `setsid`); shellcheck clean.
