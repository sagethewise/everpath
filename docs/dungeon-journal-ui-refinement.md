# Dungeon Journal UI refinement (development only)

Scope: Everpath dungeon/raid journal and shared QuestGraphPanel. No database, API, instance/wing association, progression or navigation changes. No remote push or deployment.

- Retain the page's existing theme and design-system spacing/radius/glass tokens. Use glass subtly on the workspace and selected controls; content uses rows, dividers, and typography instead of repeated bordered surfaces. No per-row blur or animation.
- Quest details load on the existing expansion. The chain is immediately visible inside that expansion; earlier/following use a compact segmented control. Direct links appear as fallback while the graph is loading, unavailable, or missing an exact relationship.
- Strictly unbranched, connected, acyclic recorded paths are rendered chronologically (earliest → selected, or selected → latest), once per node. All other graphs retain grouped directed edges, and alternatives stay distinct. The selected quest and relation labels remain explicit. The view does not infer quest eligibility/order.
- Wing/raid access, loot, boss strategy, and record navigation are retained; selected tabs, quest rows, access and preparation sections receive the same reduced-container treatment.
- EN/TR/DE UI copy, keyboard focus and responsive layouts retained. Existing character/progress controls outside the dungeon journal are not removed.
- Validation: 402 automated tests, TypeScript, Vite local build. Live database is unchanged. Actual responsive browser validation pending: local Chromium executable is missing in this environment.
