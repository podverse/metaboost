## Shared divider and loading spinner

- Surfaces: web, management-web
- Change: Divider, LoadingSpinner, and the shared button variants (`primary`, `secondary`,
  `danger`, `link`) render `@podverse/org-react-web`. The divider uses the shared border
  token (`--border-color-opaque`). The loading spinner uses the shared CSS spinner. Button
  defaults stay `secondary`, and `ButtonLink` looks the same.
- Who notices: people using web and management-web see the shared divider line and the CSS
  loading spinner
- Operator steps: none
