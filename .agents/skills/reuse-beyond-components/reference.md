
# Reuse is not only about components

Shared **components** already have skills pushing work toward them (**reusable-components**,
**ui-component-promotion**). The same instinct has to apply to the two kinds of code that are far
easier to duplicate without noticing, because neither leaves a visible mark on a screen:

- **Hooks** — data loading, subscriptions to a store, debounced input, mutate-and-refresh cycles.
- **Plain functions** — parsing, comparison, merging, formatting, bucketing, key derivation.

A duplicated component is obvious in review: two things look the same. A duplicated function is
invisible until the two copies disagree, and by then the disagreement is the bug.

## Search before you write

Before adding a hook or a helper, look for one that already does it. Grep the concept, not the
name you were about to give it. The existing copy is called something else, which is why it did
not turn up on its own.

- A date or duration calculation → `packages/helpers/src/time/`
- Formatting → `packages/helpers/src/format/`
- A hook for a load / refresh / mutate cycle → `apps/<app>/src/hooks/**`,
  `packages/ui/src/hooks/**`
- Anything already needed by two surfaces → it is probably in `@metaboost/helpers` already

## When you find the same logic twice, collapse it

Finding an existing near-copy is the point of looking, not an inconvenience. Extract the shared part
and route both callers through it in the same change. Adding a third copy because collapsing two
looked like scope creep is how a rule ends up implemented three ways and disagreeing three ways.

Split along the line where the surfaces genuinely differ, and share the rest:

- Share the **arithmetic, parsing, and decision**; leave **presentation and locale wiring** to each
  surface. Two screens share one relative-time formatter, and each passes the locale it renders in.
- Share the **shape and the key**; leave **storage** to each app. Web and management-web can agree
  on what identifies a list while each writes its own cookie.

## Where it goes

| The logic is…                          | Put it in                                          |
| -------------------------------------- | -------------------------------------------------- |
| Pure, and useful to more than one app  | `@metaboost/helpers` (or the fitting `helpers-*`)  |
| Stateful React, shared across web apps | `packages/ui/src/hooks/**`                         |
| Stateful React, one app                | `apps/<app>/src/hooks/**`                          |

Which package may depend on which is
[`architecture-tier-dependencies`](/.agents/skills/architecture-tier-dependencies/SKILL.md). The tier
table is in [`.llm/context/architecture.md`](/.llm/context/architecture.md).

## Don't

- Don't leave a private copy of something that exists in `@metaboost/helpers` because importing it
  felt like a bigger diff. The bigger diff is the one that reconciles them later.
- Don't extract for its own sake. A helper closing over one module's constants, used once, is that
  module's plumbing — see **unit-test-design-no-overgranularity** for the same instinct applied to
  tests.
- Don't add a file that only re-exports a package symbol — see
  [`avoid-reexport-wrappers`](/.cursor/rules/avoid-reexport-wrappers.mdc).
- Don't move a helper up a tier without checking the direction of the dependency
  ([`architecture-tier-dependencies`](/.agents/skills/architecture-tier-dependencies/SKILL.md)).

## Related

- **reusable-components** — the component half of this habit
- **ui-component-promotion** — steps for extracting between web and management-web
