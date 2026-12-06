## Local development can seed MetaBoost from the shared org-dev-env corpus

- Surfaces: api, ops (local env setup, tools/generate-data)
- Change: new local-only `API_RSS_ALLOW_LOOPBACK=true` lets the API's RSS fetch guard reach loopback addresses so feeds served by org-dev-env on localhost verify and sync. Private and link-local ranges stay blocked, and the flag is ignored when `NODE_ENV` is `production`. It reaches only `apps/api/.env` through the new `dev-env.env` home override that org-dev-env writes. `tools/generate-data` gains `--manifest <path>` and `--manifestOnly`: one public `rss-channel` bucket per corpus feed (bucket id, feed URL, podcast GUID, and item GUIDs from the manifest) with item buckets and messages, owned by `localdev@example.com`; re-runs skip existing buckets. New `make local_generate_data ARGS='...'` runs the generator from the repo root.
- Who notices: developers running MetaBoost with Podverse locally; nothing changes in deployed environments
- Operator steps: none for deployments
