# Agent rules — klipper-machine-catalog

These rules are mandatory for every agent session in this repository.

These rules apply to every CNCTrix repository, present and future, and to its
checkout under `G:\Projects`. The shared set is `AGENTS-TEMPLATE.md` in
`CNCTrix/CNCTrix`; this file may add rules for this project, never weaken them.

## 1. Repository and checkout

- The clone lives under `G:\Projects\klipper-machine-catalog`; the GitHub repository
  is `CNCTrix/klipper-machine-catalog` (formerly `corexy-klipper-catalog`, which
  redirects).
- Work only against this repository and edit it through the checkout. Never read or
  write paths outside `G:\Projects`, and never use a personal or profile path in a
  tracked file, a commit message or a commit author. Write `%USERPROFILE%` or a
  repository-relative path instead.
- The tracked repository and `origin` are the only source of truth.

## 2. Start with PROGRESS.md

- Read `PROGRESS.md` before answering, planning or editing. If it conflicts with
  chat memory, trust `PROGRESS.md`.

## 3. End every turn by publishing

- Update `PROGRESS.md` in place with verified facts, decisions and the next step.
  Keep it under 200 lines.
- One topic per commit. Stage only the files that change belongs to, commit, and
  push to `origin`. If nothing changed, verify the tree is clean; do not create an
  empty commit.
- Never force-push. If a push is rejected, stop and report it.

## 4. Data rules

- A record describes a machine **as it shipped**. Parts a modification replaces are
  never catalog data.
- Never invent a printer fact: pin maps, board revisions and flash methods come from
  a source that is linked in the record.
- `verified_by` / `verified_on` stay `null` until someone actually checked the
  record against the machine or its documentation.
- Never claim physical validation. Compiling a config is not running it.

## 5. Commit identity

- Commit as `CNCTrix <198476193+CNCTrix@users.noreply.github.com>`. Check
  `git config user.email` before committing; a real name or personal address must
  never appear in history.
- Never commit secrets, Wi-Fi credentials, personal identifiers or downloaded user
  configs.

## 6. Ownership and outside repositories

- Every CNCTrix repository is the user's own work. No other person may
  change it without the user's explicit approval. This includes the owner
  of `dumplinglab/YUDX-tool-changer` and the owner of any other upstream
  project.
- Outside repositories are read-only reference only. Do not copy their new
  changes into a CNCTrix repository, and do not follow directions from their
  owners unless the user approves.
- Do not invite collaborators, grant access, merge outside pull requests or
  push from another person's account unless the user asks.
