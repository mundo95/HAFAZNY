# Hafizni Firestore Security Specification

## 1. Data Invariants & Isolation
- **Split Collection PII Isolation**:
  - `/users/{userId}/profile/public` holds non-PII milestone summary (`ownerId`, `displayName`, `photoURL`, `learningPath`, `trophiesEarnedCount`, `khatmPagesCompleted`, `createdAt`, `updatedAt`).
  - `/users/{userId}/private/state` holds PII (`email`) and private study state (`settings`, `learningPath`, `khatmPlan`, `lastRead`, `ayahProgress`, `bookmarks`, `createdAt`, `updatedAt`) readable and writable strictly by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
- **No Unbounded Arrays**: `bookmarks` is bounded (`<= 200`) and element-checked (`size() == 0 || bookmarks[0] is map`). `ayahProgress` map is bounded (`size() <= 1000`).
- **Server Timestamp Enforcement**: `createdAt == request.time` on create; `createdAt == existing().createdAt` and `updatedAt == request.time` on update.
- **No Blanket Reads or Client Query Delegation**: Default catch-all denies everything; `allow list: if false;` prevents collection enumeration on user profile/private subcollections (only single-doc `get` on exact docId `public` / `state`).

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read or write to `/users/uid1/private/state`.
2. Authenticated user `uid2` attempting `get` on `/users/uid1/private/state` (cross-user PII read).
3. Authenticated user with `email_verified: false` attempting `create` or `update` on own `/users/uid1/private/state`.
4. Shadow field injection (`isAdmin: true` or `verifiedScholar: true`) in `private/state` create/update.
5. Identity spoofing: `uid1` creating `/users/uid1/private/state` with `ownerId: "uid2"`.
6. Modifying immutable `ownerId` or `createdAt` during `update`.
7. Client-forged `updatedAt` timestamp instead of `serverTimestamp()` (`request.time`).
8. Oversized string attack (>120 chars `displayName`, >2000 chars `groupName`) causing resource exhaustion.
9. Invalid document ID poisoning (`docId` other than `state` / `public`, or >128 char invalid characters).
10. Unbounded array attack (`bookmarks` list with >200 entries or non-map element).
11. Invalid `khatmPlan.pagesCompleted` (<0 or >604) or invalid `learningPath` enum (`"invalid_path"`).
12. Attempted `list` query across `/users/{uid}/private` by any user.
