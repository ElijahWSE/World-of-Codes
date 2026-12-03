# Town redesign — v1 source files (2026-11-26)

Original standalone files from the Codex town redesign, kept as a reference copy.
They are NOT used by the game; the live game is built from `src/`.

| File | What it is |
|---|---|
| `town-square-sample-v1.html` | Standalone playable sample (open directly in a browser). Art, traffic, minimap guide, fake local claims. |
| `townSquareLayout-v1.js` | The layout file that came with it (identical to the one inlined in the HTML). |

These were ported into the game in commit `b3ebce8` (merged as `12319d9`).

- To compare: open the HTML in a browser and compare it with the live town.
- To go back to the town *before* this redesign: git tag `before-town-redesign`
  (`git revert -m 1 12319d9`, then push + `npm run deploy`).
