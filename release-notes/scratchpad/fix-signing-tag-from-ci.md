## Signing publish pushes its tag from CI

- Surfaces: metaboost-signing, GitHub Actions
- Change: The pre-push hook allows a push that only updates tags. The signing
  publish job can push `metaboost-signing-vX.Y.Z` while checked out on `develop`.
  When that tag is missing and npm is already ahead of `package.json`, the job
  pushes the tag for the version on npm and does not publish another version.
- Who notices: the git tag for a signing release
- Operator steps: none
