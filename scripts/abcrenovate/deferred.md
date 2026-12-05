# abcrenovate deferred branches

Each `##` heading is a Renovate branch name. While that heading is present,
`./scripts/abcrenovate/run.sh` skips that pull request: no agent, no comment, no
close. The open pull request is the tracking. Delete the heading when the
blocker is gone so the next run can pick the pull request up again.

## renovate/typescript-7.x

typescript-eslint has no release whose peer range accepts TypeScript 7 (current
peer is `>=4.8.4 <6.1.0`), and TypeScript 7.0 ships no compiler API that
typescript-eslint can load. Keep [#103](https://github.com/podverse/metaboost/pull/103)
open. Delete this heading when `npm view typescript-eslint@latest peerDependencies`
allows `7`.
