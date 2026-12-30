## npm non-major tooling and Sass 2.3

- Surfaces: web, management-web
- Change: The Sass compiler moves from 2.1.0 to 2.3.0, and the root Sass override now
  references the root dependency (`$sass`) so npm accepts the lockfile update. The
  Storybook ESLint plugin moves from 11.0.7 to 11.1.0 in `@metaboost/ui`, and
  typescript-eslint with its packages moves from 8.76.0 to 8.77.0. Existing stylesheets
  compile without the Sass 2.3 adjacent-compound-selector error.
- Who notices: No visual change in the built styles; the updated Sass compiler still
  produces the same web and management-web CSS.
- Operator steps: none
