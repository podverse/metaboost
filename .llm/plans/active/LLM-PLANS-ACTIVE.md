# `.llm/plans/active/`

In-progress multi-step plan sets (one directory per feature or initiative). **Not** `.llm/templates/` — templates are blanks; this directory holds real plan instances.

- Past about 500 lines, check whether a plan is two changes. That is a check, not a stop.
- Use `00-EXECUTION-ORDER.md`, `COPY-PASTA.md`, and numbered plans per **plan-files-convention**.
- When executing a set, follow **plan-files-convention**: mark COPY-PASTA prompts done,
  move each finished `NN-*.md` to `completed/<set>/`, then move the whole set to `plans/completed/`
  when all prompts are complete.
- See [LLM.md](/.llm/LLM.md).
