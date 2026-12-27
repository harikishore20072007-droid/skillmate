# SkillMate Security Specification & Invariants

## 1. Core Data Invariants
1. **PII Isolation**: Private student fields (`email`, `phoneNumber`, `registerNumber`) live strictly inside `users/{userId}/private/info` and are readable/writable only by `request.auth.uid == userId`.
2. **Unique Username Reservation**: Every public student profile reserves a lowercase username inside `usernames/{username}` bound to `request.auth.uid` in the same atomic batch.
3. **Author Integrity**: Posts, comments, likes, follows, teammate calls, applications, and opportunities must match `request.auth.uid` on creation and can never transfer ownership on update.
4. **Bounded Payloads**: All string fields have explicit `.size()` ceilings matching `firebase-blueprint.json`, and all array fields (`skills`, `neededSkills`) are strictly capped (<= 15 for profiles, <= 8 for posts/calls/opportunities).
5. **Temporal & Schema Integrity**: `createdAt` and `updatedAt` must equal `request.time`. All creates enforce `hasAll` + `hasOnly`, and all updates wrap logic in `isValid[Entity](incoming())` plus action-scoped `affectedKeys().hasOnly(...)`.
6. **Terminal State Locking**: Closed `teammateCalls` (`status == 'closed'`) cannot be silently mutated except by reopening/editing metadata explicitly through allowed action branches; finalized applications (`accepted` / `declined`) cannot be rewritten by the applicant.
7. **Query-Enforced Listing**: Every `allow list` rule evaluates `resource.data` (e.g., `visibility == 'public'`, `followerId == request.auth.uid`, or `authorId == request.auth.uid`) rather than delegating filtering to the client.

## 2. Adversarial "Dirty Dozen" Payloads
1. **Cross-user PII Read**: `GET /users/victimUid/private/info` as `attackerUid` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on Profile Create**: `POST /users/u1` with `{ ..., isVerified: true }` -> `PERMISSION_DENIED` (`hasOnly` blocks unknown keys).
3. **Username Hijack**: `SET /usernames/taken_handle` with `{ uid: "attackerUid" }` where doc already exists -> `PERMISSION_DENIED`.
4. **Author Spoofing on Post Create**: `POST /posts/p1` with `{ authorId: "otherUid", ... }` -> `PERMISSION_DENIED`.
5. **Unbounded Array Poisoning**: `POST /posts/p2` with 25 items in `skills` -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: `POST /posts/p3` with `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: `SET /posts/<1500-char-invalid-id>` -> `PERMISSION_DENIED` (`isValidId`).
8. **Follower Spoofing**: `SET /follows/victim_target` as `attackerUid` -> `PERMISSION_DENIED` (`followerId != auth.uid`).
9. **Unauthorized Post Deletion**: `DELETE /posts/ownerPost` as `otherStudent` -> `PERMISSION_DENIED`.
10. **Like Counter Manipulation**: `UPDATE /posts/p1` with `{ likesCount: 99999 }` without atomic like delta `+/- 1` -> `PERMISSION_DENIED`.
11. **Self-Accepting Team Application**: `UPDATE /teammateCalls/c1/applications/applicantUid` with `{ status: "accepted" }` by `applicantUid` -> `PERMISSION_DENIED` (only call owner may change application status).
12. **Blanket List Without Visibility Constraint**: `LIST /posts` missing `where('visibility', '==', 'public')` -> `PERMISSION_DENIED`.
