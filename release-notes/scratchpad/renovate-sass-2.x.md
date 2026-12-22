## Sass 2 compiler

- Surfaces: web, management-web
- Change: The Sass compiler used to build web and management-web stylesheets moves from 1.x to 2.1.0. Next.js still declares a Sass 1 peer range, so the repo hoists Sass 2 and overrides that peer in order to install one compiler. Stylesheets already use `@use`/`@forward` and modern color syntax.
- Who notices: Anyone comparing compiled CSS. Sass 2 can omit repeated module comments. Layout and tokens are otherwise the same.
- Operator steps: none
