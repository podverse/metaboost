## Themes use org tokens

- Surfaces: web, management-web
- Change: Web and management-web read theme colors from `@podverse/org-tokens`. The theme
  attribute is `data-ui-theme`. The choices are Graphite (default), Graphite Light, and Dracula.
  Graphite uses the same grays as the previous dark theme. A saved `dark` cookie opens as
  Graphite, and a saved `light` cookie opens as Graphite Light. Dracula stays available. Overlay
  scrims and the textarea row count stay MetaBoost values.
- Who notices: people choosing a theme in Settings, and anyone who already saved Dark or Light
- Operator steps: none
