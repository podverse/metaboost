## metaboost-signing publishes with a trusted publisher

- Surfaces: metaboost-signing, GitHub Actions
- Change: `publish-metaboost-signing.yml` asks npm for a short-lived token through GitHub's OIDC
  provider and publishes with provenance. It no longer reads `NPM_TOKEN`. Image promotion on
  Publish (main) reads the GHCR tokens from the environment and does not write them into the
  script.
- Who notices: whoever publishes `metaboost-signing`
- Operator steps: on the npm package, register GitHub Actions publisher `podverse` /
  `metaboost` / `publish-metaboost-signing.yml`, leave the environment empty, and turn on Allow
  npm publish. Do that before the next signing tag. After one publish succeeds, `NPM_TOKEN` can
  be removed from the repo's Actions secrets.
