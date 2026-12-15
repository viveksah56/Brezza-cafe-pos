# Phase 3 Issue Tracker

| ID | Severity | Area | Finding | Resolution | Status |
|---|---|---|---|---|---|
| P3-ISS-01 | P1 | Refund State Machine | `approveAndExecuteRefund` transitioned `requested -> processing` while `REFUND_TRANSITIONS.requested` only allowed `approved \| rejected` | Updated `REFUND_TRANSITIONS.requested` to allow `processing` | Resolved |
| P3-ISS-02 | P2 | External Gateways | Official Fonepay & NEPALPAY merchant/NCHL sandbox credentials unavailable in local env | Implemented capability-gated adapters returning `503 BLOCKED_EXTERNAL` | Tracked (`BLOCKED_EXTERNAL`) |
