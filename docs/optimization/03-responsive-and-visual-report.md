# OPT-003 — Responsive & Visual Report

- Verified and resolved horizontal-squeeze / wrapping issues on:
  - `/settings/payments` (`Khalti` gateway card title wrapping prevented with `min-w-0 flex-1`, `flex-wrap`, `whitespace-nowrap`).
  - `/setup` (`Terminal Registration` heading wrapping prevented with `flex-wrap`, `whitespace-nowrap`, `max-w-full truncate`).
  - `/audit` (`Current Root Hash` row `flex-wrap` + `whitespace-nowrap`, `<TabsList>` `!h-auto` / `w-fit`).
  - `/hq` (`<TabsList>` `!h-auto` + concise tab labels preventing row overlap at 1029px).
