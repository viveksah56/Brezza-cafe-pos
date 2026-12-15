# Authoritative Feature Registry

Source: `backend/src/modules/subscription/domain/entitlements.ts`

| Feature Key | Implemented | Dependencies |
|---|---|---|
| `kds` | Yes | — |
| `tableManagement` | Yes | — |
| `inventory` | Yes | — |
| `multiOutlet` | Yes | `inventory` |
| `auditViewer` | Yes | — |
| `auditExport` | Yes | `auditViewer` |
| `supportAccessLog` | Yes | — |
| `tamperVerify` | Yes | `auditViewer` |
| `loyaltyUdharo` | No (`isImplemented: false`) | — |
| `publicApi` | No (`isImplemented: false`) | — |

Enabling an unimplemented feature or enabling a feature without its declared `dependsOn` prerequisites returns `422 INVALID_PLAN_FEATURES` on plan draft creation, draft update, or publish.
