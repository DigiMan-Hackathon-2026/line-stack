# Upstream

line-stack forks **pstack** from the [`cursor/plugins`](https://github.com/cursor/plugins) monorepo. Only two paths are taken, at the same paths as upstream, so the harness generator runs unchanged and diffs against upstream stay readable:

- `pstack/` (whole folder)
- `scripts/generate-pstack-harness-trees.mjs`

| | |
|---|---|
| Upstream commit | `b7b93c3` (2026-11-26, "Merge pull request #1349"); last pstack change `9e278fe` |
| pstack version | 0.15.48 |
| License | MIT, © Lauren Tan (`pstack/LICENSE`, kept unchanged) |

## Branches

- `upstream`: upstream files exactly as published. Never edit it by hand; only the sync below writes to it. Its first commit lost the executable bits on a Windows commit (`core.filemode=false`); the second commit restores the 5 files that are `100755` upstream.
- `main`: `upstream` merged in, plus line-stack's changes.

## Upstream files changed on `main`

Keep this list short: every entry is a merge conflict waiting to happen.

| File | Change | Why |
|---|---|---|
| `pstack/plugin.json` | `name`: `pstack` → `line-stack` | the plugin is installed as line-stack |
| `pstack/docs/harness/claude-code.md` | `/pstack:<name>` → `/line-stack:<name>`, `pstack:poteto-agent` / `pstack:comment-sicko` → `line-stack:…` | Claude Code prefixes commands and agents with the plugin name |
| `scripts/generate-pstack-harness-trees.mjs` | posix relative paths; on win32 only, read and record executable bits through the git index | upstream crashed on Windows (`path.relative` gives backslashes, so `skills/<name>/SKILL.md` lookups missed) and Windows has no executable bit. Behavior elsewhere is unchanged. **Candidate for an upstream PR** |

Left unchanged on purpose (upstream text that is wrong for line-stack; the line-stack README explains installation instead):

- `pstack/skills/poteto-help/SKILL.md`, `pstack/README.md`, `pstack/docs/guide/01-setup.md` tell users to install `pstack@cursor-plugins` and type `/pstack:…`.
- The generator's `GITHUB` constant points links to files outside the tree at `cursor/plugins` `main`.

## Added by line-stack

| Path | What |
|---|---|
| `.claude-plugin/marketplace.json` | marketplace `line-stack`, plugin source `./harness/pstack/claude-code` |
| `.gitattributes` | LF in the working tree on every OS (the generator parses frontmatter assuming LF) |
| `harness/pstack/` | generated; differs from upstream's tree only by the two renames above and the added skills |
| `pstack/skills/create-line-verification-skill/` | verify-bot generator (Phase 5) |
| `pstack/skills/line-mode/` | LINE overlay on poteto-mode: playbooks, LINE principle index, third-party references (Phase 7) |
| `pstack/skills/principle-line-*/` | 9 LINE principles in the upstream principle format (Phase 7) |
| `pstack/skills/setup-line-stack/` | first-run checks and MCP setup, then `setup-pstack` (Phase 7) |
| `examples/hello-bot/` | sample bot used to prove the workflow |
| `LICENSE`, `NOTICE.md`, `UPSTREAM.md`, `README.md`, `CHANGELOG.md`, `docs/PLAN.md` | line-stack docs |
| `.github/ISSUE_TEMPLATE/` | team feedback forms (agent failure, setup problem, macOS first run) |

## Checked on Windows (Phase 6, 2026-11-27)

| Item | Result |
|---|---|
| Generator outside the monorepo | works after the fix above; `--check` passes |
| Generated tree vs upstream's `harness/pstack` | identical except the plugin name and adapter prefixes |
| `poteto-mode/scripts/worktree-audit.sh` (bash) | runs (exit 0) |
| `show-me-your-work/scripts/log.sh` (bash) | runs, appends a TSV row |
| `statechart/scripts/statechart` (sh wrapper) | wrapper runs; refuses Node 22.12 (needs Node ≥ 22.18, Bun ≥ 1.1.5 or Deno ≥ 2) |
| `poteto-mode/scripts/watch-pr/watch-pr` | not run: needs Bun, not installed |

## Syncing a new upstream version

Run from the repo root in Git Bash (macOS: same commands).

```bash
# 1. Get upstream.
git clone --filter=blob:none https://github.com/cursor/plugins.git ../cursor-plugins   # or: git -C ../cursor-plugins pull
UP=$(git -C ../cursor-plugins rev-parse --short HEAD)
VER=$(grep '"version"' ../cursor-plugins/pstack/plugin.json | cut -d'"' -f4)

# 2. Replace the files on the upstream branch (deleted upstream files disappear too).
git worktree add ../ls-upstream upstream
rm -rf ../ls-upstream/pstack
cp -r ../cursor-plugins/pstack ../ls-upstream/
cp ../cursor-plugins/scripts/generate-pstack-harness-trees.mjs ../ls-upstream/scripts/
git -C ../ls-upstream add -A
# Windows loses executable bits: copy them from upstream's index.
git -C ../cursor-plugins ls-files -s pstack scripts/generate-pstack-harness-trees.mjs \
  | awk '$1=="100755"{print $4}' | xargs -r git -C ../ls-upstream update-index --chmod=+x
git -C ../ls-upstream commit -m "upstream: cursor/plugins@$UP (pstack $VER)"
git worktree remove ../ls-upstream

# 3. Merge. Expect conflicts only in the three files listed above; keep line-stack's side of each change.
git merge upstream

# 4. Regenerate and check the Claude Code tree, then commit.
node scripts/generate-pstack-harness-trees.mjs
node scripts/generate-pstack-harness-trees.mjs --check
git add -A harness && git commit -m "chore: regenerate harness for pstack $VER"
```

Then update the table at the top of this file and re-check the Windows items.

To prove the `upstream` branch is byte-identical to upstream (contents and modes):

```bash
diff <(git ls-tree -r upstream) <(git -C ../cursor-plugins ls-tree -r HEAD pstack scripts/generate-pstack-harness-trees.mjs)
```
