## metaboost-signing publishes from develop

- Surfaces: metaboost-signing, GitHub Actions
- Change: A merge to `develop` that changes a shippable file under
  `packages/metaboost-signing` publishes the package. The job publishes the next patch of
  the version on npm, or the `package.json` version when that version is above npm. It
  pushes `metaboost-signing-vX.Y.Z` and does not commit the patch bump. The committed
  version is `0.2.1`, matching the version already on npm, so the first run publishes
  `0.2.2`. Node engines are `>=26`. `jose` stays on `^6.2.12`. The AppAssertion exports
  are unchanged. `scripts/publish/bump-version.sh` leaves this package's version alone.
- Who notices: whoever publishes `metaboost-signing`; npm consumers after `0.2.2`
- Operator steps: merge the pull request to `develop`. The workflow publishes and tags.
  The trusted publisher on npm must still be `podverse` / `metaboost` /
  `publish-metaboost-signing.yml` with Allow npm publish on.
