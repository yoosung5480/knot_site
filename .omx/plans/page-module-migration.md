# Page Module v1.0 migration plan

User's latest architecture supersedes behavior/design separation. Preserve all routes, localStorage, documented ShopApi business logic, editor, price gates, dark styles and keyed remounts. No new dependencies or user-deleted old docs restoration.

1. Lock baseline: existing suite plus pre-migration View output + style fixtures. Save exact API/data source hash evidence.
2. Create src/pages/{landing,product-detail,seller,checkout,order-result,not-found}. Each has index.ts, types.ts, Page.tsx, View.tsx, usePage.ts, CSS; seller may keep private editor subview/CSS and page-local tests.
3. Move common API/domain/data/hooks/utilities into src/shared; common rendering components/styles/config into shared/ui. No shared -> page dependency.
4. Move explicit per-page contracts into each types.ts; keep only genuinely shared contracts in shared/types.ts. No old global page-contract reexports or path wrappers.
5. App imports page indexes only. Page composes own hook/View; move keyed-route reads into own hook file helpers to retain route behavior without Page knowing router details. Separate order-result hook/View/CSS, create minimal NotFound module from existing inline fallback.
6. Page View uses own types/CSS + shared UI/display helpers; hook uses own types + shared API/state/utilities. Types use only common types. Private seller subview is UI-only and follows same View restrictions.
7. Put tests that read private Views inside their page module; common test utilities do not import page implementations. Existing shared tests cover shared API/UI. Add enforceable R01-R11 import tests plus negative graph cases; npm test discovers colocated tests.
8. Rewrite src/AGENTS.md and root ARCHITECTURE.md to exact new rules, update README and DESIGN references. Do not resurrect deleted markdowns.
9. Verify regression fixtures, route remounts, rule enforcement, lint/typecheck/build, docs links. Independent review before/after. Scoped code migration, no UI redesign.

Fallback inventory: seed-on-absent, corrupted-storage preservation, image rejection and idempotent payments are grounded existing safety behavior and remain unchanged. No new fallback layers or duplicate old/new paths.
