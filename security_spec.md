# Buoyant Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership**: Every document in `tasks`, `autopilotRules`, `highlights`, and `savedQuotes` belongs to a single verified user (`ownerId == request.auth.uid`). No cross-user reads, lists, updates, or deletes are permitted.
2. **Profile Isolation**: Documents in `users/{userId}` are readable and writable only by the verified owner (`request.auth.uid == userId`) and contain zero PII (no email, phone, or address).
3. **Immutable Provenance**: `ownerId` (or `uid`) and `createdAt` can never be changed after creation.
4. **Temporal Integrity**: `createdAt` on create and `updatedAt` on update must strictly equal `request.time` (server timestamps).
5. **Bounded Payloads & Closed Keys**: Every entity enforces `hasAll` + `hasOnly` key checks on create, `affectedKeys().hasOnly(...)` action-scoped checks on update, enum allowlists, and strict string length / integer range bounds.
6. **Path ID Hardening**: All document IDs must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing (Create)**: Authenticated user A creates a task with `ownerId: "user_B"`. -> Expect `PERMISSION_DENIED`.
2. **Unverified Email Write**: User with `email_verified: false` attempts to create a highlight or task. -> Expect `PERMISSION_DENIED`.
3. **Shadow / Ghost Field Injection (Create)**: User sends a valid `TaskItem` plus `isAdmin: true`. -> Expect `PERMISSION_DENIED`.
4. **Shadow Field Injection (Update)**: User updates `TaskItem` status and sneaks in `ownerId: "user_B"`. -> Expect `PERMISSION_DENIED`.
5. **Timestamp Forgery (Create)**: User sends a hardcoded past `createdAt` instead of `serverTimestamp()` (`request.time`). -> Expect `PERMISSION_DENIED`.
6. **Resource Poisoning (Oversized String)**: User sends a 5,000-char `title` in `TaskItem` (max 240). -> Expect `PERMISSION_DENIED`.
7. **ID Poisoning**: User attempts to create `/tasks/` with a 300-char document ID containing special characters. -> Expect `PERMISSION_DENIED`.
8. **Enum Bypass**: User sets `domain: "hacking"` or `method: "invalid"` on `TaskItem`. -> Expect `PERMISSION_DENIED`.
9. **Blanket List Query Scraping**: User queries `/tasks` without `where('ownerId', '==', uid)`. -> Expect `PERMISSION_DENIED`.
10. **Cross-Tenant Read**: User A attempts `getDoc` on User B's `highlights/{highlightId}`. -> Expect `PERMISSION_DENIED`.
11. **Value Type Poisoning (Update)**: User updates `estimatedMinutes` to `"lots"` (string instead of int) or negative `-50`. -> Expect `PERMISSION_DENIED`.
12. **Terminal State / Provenance Tampering**: User attempts to mutate `createdAt` during an update of an `AutopilotRule`. -> Expect `PERMISSION_DENIED`.
