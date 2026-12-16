# Hospital Assist Security Specification

## 1. Data Invariants
- All collections require an authenticated user with a verified email (`request.auth != null && request.auth.token.email_verified == true`).
- Every record in `/patients`, `/examinations`, `/medicalRecords`, `/investigations`, `/investigationCatalog`, and `/internTasks` must bind `ownerUid == request.auth.uid` on creation and preserve `ownerUid` immutably on update.
- Every document ID path variable must satisfy `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
- Relational records (`/examinations`, `/medicalRecords`, `/investigations`) must verify via `exists()` that their referenced `/patients/{patientId}` exists and belongs to the same `ownerUid` (or caller is admin).
- Investigation requests cannot enter `Completed` or `Cancelled` and then revert to `Pending Authorization`; terminal states (`Completed`, `Cancelled`) are locked except for admin overrides.
- All `createdAt` and `updatedAt` timestamps must match `request.time` on creation/update; `createdAt` is immutable on update.
- All list queries are enforced rule-side (`resource.data.ownerUid == request.auth.uid || isAdmin()`).

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read/write to `/patients/p1` -> `PERMISSION_DENIED`
2. Unverified email token writing to `/patients/p1` -> `PERMISSION_DENIED`
3. Identity spoofing (`ownerUid: "other_uid"`) creating `/patients/p1` -> `PERMISSION_DENIED`
4. Shadow/ghost field injection (`isAdmin: true` or `extraField: "x"`) on create -> `PERMISSION_DENIED`
5. Shadow field update on `/patients/p1` -> `PERMISSION_DENIED`
6. Oversized ID poisoning (`1500`-char document ID or invalid characters `../etc`) -> `PERMISSION_DENIED`
7. Oversized string DoS (`name` > 120 chars or `clinicalIndication` > 1000 chars) -> `PERMISSION_DENIED`
8. Orphaned examination referencing non-existent `patientId` -> `PERMISSION_DENIED`
9. Cross-tenant examination referencing another owner's `patientId` -> `PERMISSION_DENIED`
10. Forged server timestamp (`createdAt: "2020-01-01"`) -> `PERMISSION_DENIED`
11. Unbounded array injection (`tests` array with 50 items) on `/investigations/i1` -> `PERMISSION_DENIED`
12. Terminal state tampering (modifying a `Completed` investigation back to `Pending Authorization` as non-admin) -> `PERMISSION_DENIED`
