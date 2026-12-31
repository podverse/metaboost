# Release note destinations

One formal version (`X.Y.Z` from root `package.json`, suffix removed). Update
`release-notes/X.Y.Z.md` in place until that version ships. The next version starts a new
file. Do not copy the previous version forward.

**GitHub** — `release-notes/X.Y.Z.md`. At most six bullets. User-facing changes for web and
management-web come first, in plain words. Notes for api, management-api, and
`metaboost-signing` are technical: breaking changes, then added, changed, fixed, and short
operator steps. Each staging cut publishes this file as the `X.Y.Z-staging.N` prerelease
body. The production release uses the same file from the `staging` commit.
`sync-develop-to-staging.sh`, Publish (staging) validate, Publish (main), and
`sync-staging-to-main.sh` refuse when it is missing, empty, or uncommitted.

There are no store notes. This repo has no mobile app.

Structured scratchpad fragments are stitched by the operator-only host script
`org-shared/scripts/alpha-deploy/run-alpha-deploy.sh` during an alpha deploy; see
`org-shared/docs/ALPHA-DEPLOY.md#release-notes-fragment-format`. **abcreleasenotes** is the
manual fallback for legacy/free-form fragments or drafting notes. Agents never run the alpha
deploy or ship script, staging sync, or alpha pin; hand off to the operator.

When the file exists, quote it. Otherwise run **abcreleasenotes**. With no entries it drafts
from the commits since the last staging tag of this version, or since the last formal tag
when there is none:

```bash
LAST_TAG="$(git tag --list --sort=-v:refname | rg '^[0-9]+\.[0-9]+\.[0-9]+(-staging\.[0-9]+)?$' | head -1)"
git log --no-merges --format='%s' "$LAST_TAG"..HEAD
```

Formal tags have no suffix (`0.1.15`). Prerelease tags (`0.1.16-staging.2`) mark intermediate
builds. Read the diff when a subject line is too vague. Never describe a change the commits
do not show. Leave out refactors, tests, tooling, CI, docs, and dependency bumps without a
visible effect.

For an npm publish of `metaboost-signing`, quote the signing bullets from that file when this
monorepo version is what is shipping. When the package publishes on its own tag, draft those
bullets from scratchpad entries whose surface is `metaboost-signing`.

Web and management-web notes are plain words, benefit first. API, management-api, and
metaboost-signing notes are technical. Put an unsaved draft in a fenced `text` block and say
it is a suggestion to edit before they commit it.
