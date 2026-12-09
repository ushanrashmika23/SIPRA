# Graph Report - graphify-out  (2026-12-02)

## Corpus Check
- 17 files · ~44,962 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 2)

## Summary
- 49 nodes · 47 edges · 3 communities
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5842bba4`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- manifest.json
- Graph Report - SIPRA  (2026-11-29)
- Communities (11 total, 3 thin omitted)

## God Nodes (most connected - your core abstractions)
1. `Graph Report - SIPRA  (2026-11-29)` - 10 edges
2. `Communities (11 total, 3 thin omitted)` - 9 edges
3. `E:\\SIPRA\\sipra-backend\\bruno\\bruno.json` - 1 edges
4. `E:\\SIPRA\\sipra-backend\\controller\\authController.js` - 1 edges
5. `E:\\SIPRA\\sipra-backend\\controller\\classController.js` - 1 edges
6. `E:\\SIPRA\\sipra-backend\\controller\\teacherController.js` - 1 edges
7. `E:\\SIPRA\\sipra-backend\\controller\\tenentsController.js` - 1 edges
8. `E:\\SIPRA\\sipra-backend\\middleware\\authMiddleware.js` - 1 edges
9. `E:\\SIPRA\\sipra-backend\\middleware\\tenantAvailabilityMiddleware.js` - 1 edges
10. `E:\\SIPRA\\sipra-backend\\package.json` - 1 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Import Cycles
- None detected.

## Communities (3 total, 0 thin omitted)

### Community 0 - "manifest.json"
Cohesion: 0.07
Nodes (29): E:\\SIPRA\\sipra-backend\\bruno\\bruno.json, E:\\SIPRA\\sipra-backend\\controller\\authController.js, E:\\SIPRA\\sipra-backend\\controller\\classController.js, E:\\SIPRA\\sipra-backend\\controller\\teacherController.js, E:\\SIPRA\\sipra-backend\\controller\\tenentsController.js, E:\\SIPRA\\sipra-backend\\middleware\\authMiddleware.js, E:\\SIPRA\\sipra-backend\\middleware\\tenantAvailabilityMiddleware.js, E:\\SIPRA\\sipra-backend\\package.json (+21 more)

### Community 1 - "Graph Report - SIPRA  (2026-11-29)"
Cohesion: 0.20
Nodes (9): Community Hubs (Navigation), Corpus Check, God Nodes (most connected - your core abstractions), Graph Report - SIPRA  (2026-11-29), Import Cycles, Knowledge Gaps, Suggested Questions, Summary (+1 more)

### Community 2 - "Communities (11 total, 3 thin omitted)"
Cohesion: 0.22
Nodes (9): Communities (11 total, 3 thin omitted), Community 0 - "Community 0", Community 1 - "Community 1", Community 2 - "Community 2", Community 3 - "Community 3", Community 4 - "Community 4", Community 5 - "Community 5", Community 6 - "Community 6" (+1 more)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Graph Report - SIPRA  (2026-11-29)` connect `Graph Report - SIPRA  (2026-11-29)` to `Communities (11 total, 3 thin omitted)`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **Should `manifest.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._
- **Why does `Communities (11 total, 3 thin omitted)` connect `Communities (11 total, 3 thin omitted)` to `Graph Report - SIPRA  (2026-11-29)`?**
  _High betweenness centrality (0.096) - this node is a cross-community bridge._