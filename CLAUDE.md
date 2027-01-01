# Manifested Studios

Read [STATUS.md](STATUS.md) first: what is live, what needs fixing, what has been decided and how to go live. How everything is built is in [README.md](README.md).

- v5.1 (the files in the root folder that the shop loads) never changes. New things go into `v5.2/`, `v6/` and `v7/`.
- `v5.2/engine.js`, `v5.2/ui.js`, `v5.2/index.html`, `v6/live.js`, `v6/models.js` and `v6/worn.js` are written by scripts. Don't edit them.
- Nothing goes to `main` (that is the live site) without the owner saying "push".
- When something from STATUS.md is fixed or a new flaw turns up, update STATUS.md in the same commit.
