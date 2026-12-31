# Security Specification: Kejaran Pocong: Jalan Terakhir

## 1. Data Invariants
- Every document in `users/{userId}` belongs strictly to `request.auth.uid == userId` and cannot be read or listed by other users.
- No PII (email, phone, address) is ever stored in `leaderboard/{userId}`.
- Every `leaderboard/{userId}` entry is keyed strictly by the owner's Auth UID (1 best record per player to prevent spam).
- Realistic minimum escape time floor: `clearTimeSec >= 18` seconds (since road is 210m and max sprint speed is ~7.85 m/s -> theoretical floor ~26s).
- `coins` stays bounded within `[0, 999999]`, `ownedSkins` is bounded (`size() <= 5`), upgrade levels stay in `[1, 4]`, and timestamps use server `request.time`.

## 2. Adversarial Payloads Covered ("Dirty Dozen")
1. Reading another player's `users/{otherUid}` profile -> DENIED.
2. Listing `users` collection -> DENIED.
3. Creating `users/{uid}` with `uid` set to someone else -> DENIED.
4. Adding shadow field `isAdmin: true` on `users/{uid}` create/update -> DENIED (`hasOnly`).
5. Setting `coins: 999999999` or negative coins `-50` -> DENIED.
6. Setting `flashlightLevel: 99` or `staminaLevel: 0` -> DENIED.
7. Mutating `createdAt` on update -> DENIED (immutable).
8. Submitting client-forged `updatedAt` timestamp -> DENIED (`request.time`).
9. Creating `leaderboard/{uid}` with impossible `clearTimeSec: 1.5` -> DENIED (`>= 18`).
10. Updating another user's `leaderboard/{otherUid}` -> DENIED.
11. Injecting 1KB junk string into `displayName` or `userId` -> DENIED (`maxLength` / `isValidId`).
12. Unverified email account writing to `users` or `leaderboard` -> DENIED (`email_verified == true`).
