# Git / work tree targets (included from root Makefile).
# Run from repository root.

.PHONY: start_feature_worktree

# Interactive: creates a sibling worktree named metaboost_<branch_slug>, inits llm-guidance,
# links home env overrides, and runs local_env_setup plus npm install.
start_feature_worktree:
	bash scripts/start-feature-worktree.sh
