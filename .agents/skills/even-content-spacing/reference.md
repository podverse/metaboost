
# Even content spacing

When a layout puts space around content, the spaces that belong together are equal. This applies
on web, management-web, and in `packages/ui`.

A row's padding above an image matches the padding below it. A column of siblings uses one gap.
The inset on the left of a block matches the inset on the right when those edges are the same
kind of margin.

## Do

- Use one token, or one shared helper, for both sides of a seam that should match: top and bottom
  padding, left and right inset, or the gap between every sibling in a stack.
- Prefer a column or row `gap` so a missing sibling does not leave a stray margin behind.
- Keep a flush edge flush. A hairline, a full-bleed image, or a control that sits on the screen
  edge stays there. Do not add padding so the other side has a partner.

## Don't

- Don't add a few pixels on one side of a padding, margin, or gap to correct font metrics, line
  boxes, or icon weight. The measured gap stays even.
- Don't mix two spacing tokens on opposite sides of the same seam (`$space-4` above and `$space-6`
  below).
- Don't invent padding, margin, or gap where the layout has none.

Aligning a label's ink with a neighboring control is alignment. It is not a reason to pad one
side of the row more than the other.

## Stacked blocks

`h1`–`h6` and `p` have `margin: 0` in `packages/ui/src/styles/_reset.scss`. A column of those
tags, plus buttons, lists, and other blocks, gets its space from the parent.

- Use `Stack` from `@metaboost/ui`. It sets one column gap (`$gap-standard`).
- `Form` already wraps its fields in `Stack`. A nested `Stack` is for a nested group.
- A button row is `FormActions` (`$gap-button-row`) and is one child of the stack.
- One block alone does not need a stack. A child of the stack does not add its own vertical
  margin. The gap is the space, and a margin stays behind when a sibling is absent.
- A label and the sentence that describes it are one unit, not two stack siblings.

## Dividers

A divider has the same space above the line as below it. `Divider` sets `margin: 0`. Place it in
the same `Stack` as its neighbors so the stack gap is that space on both sides. Use a different
rhythm only when the operator asks for one.

## Related

- **styles-source-of-truth** — spacing tokens live in `@metaboost/ui`
