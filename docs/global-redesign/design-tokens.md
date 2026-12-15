# Canonical Design Tokens

All tokens live in `frontend/src/styles/tokens.css` and are frozen in `DESIGN.md §15`:
- Brand: `--brand-teal: #007A87`, `--brand-amber: #E06A3B`, `--brand-cream: #FDFBF7`.
- Dimensions: desktop button/input/select `h-9` (`36px`), icon button `size-9`, standard icon `size-4`, sidebar icon `size-5`, badge min-height `24px`, table header `>= 40px`, table row `>= 52px`, touch target `>= 44px`, POS primary `48–56px`, sidebar `256px` / `64px`, sheets `50vw` / `75vw` / `100vw`.
- Contrast verified: `138/138` PASS via `cd frontend && node scripts/check-contrast.mjs --report`.
