## Containerized org-sandbox dev flow

- Surfaces: api, web, management-api, management-web, ui, docs
- Change: The web and management-web dev servers read slot ports (`WEB_PORT`,
  `MANAGEMENT_WEB_PORT`) and bind `0.0.0.0` inside `org-sandbox`; the web dev proxy uses
  `API_PORT`; `@metaboost/ui` Storybook honors `STORYBOOK_PORT` (slot 0 `6006`, linked
  slots `+80`) and binds `0.0.0.0` in-container. Local env setup and DB init scripts support
  container mode (backing Docker DNS in app env, browser URLs on `localhost:<slot-port>`,
  in-container `psql` for slot DBs) while host mode keeps `docker exec`. New Make targets wrap
  `org-sandbox deps`/`dev` and container-side env/DB setup, and Phase 1 docs describe the flow.
- Who notices: Developers running MetaBoost dev servers or Storybook inside `org-sandbox` on
  slot-isolated ports; linked worktrees get slot-isolated web/API/Storybook ports and slot DBs.
- Operator steps: Requires an `org-shared` submodule with the `org-sandbox deps`/`dev` flow
  (`podverse/org-shared#315` or later) and live Docker verification; Phase 2 host-npm cleanup
  remains gated on the feature-parity matrix.
