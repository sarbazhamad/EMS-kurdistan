# Security Specification — Multi-School Isolated Student Hall Lookup

## 1. Data Invariants
1. **Complete Cross-School Isolation**: Every school account (`school_accounts/{userId}`) and published lookup (`/published_lookups/{shareId}`) is strictly bound to its creator (`ownerId == request.auth.uid` with `email_verified == true`). School A can never read, list, overwrite, or delete School B's account or published lookup.
2. **Unguessable Share Links**: Every `shareId` must be 10–64 characters matching `^[a-zA-Z0-9_\-]+$`. Public listing (`allow list`) of `/published_lookups` or `/school_accounts` is denied to non-owners so no third party can enumerate or scrape other schools.
3. **Master Gate Sync**: Subcollections `/published_lookups/{shareId}/batches/{batchId}`, `/published_lookups/{shareId}/schedule/{docId}`, and `/published_lookups/{shareId}/assets/{docId}` validate both parent ownership (`get(.../published_lookups/$(shareId)).data.ownerId == request.auth.uid`) and matching `ownerId`/`shareId` fields on write.
4. **No PII Exposure**: `/published_lookups` stores only student display names, grade/branch labels, hall name, and row/column numbers—never emails, phone numbers, addresses, or owner credentials.
5. **Bounded Arrays & Strict Keys**: Every write validates exact key allowlists (`hasAll` + `hasOnly`), string length limits, immutable `ownerId`/`shareId`/`createdAt` on update, and `request.time` server timestamps.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Identity Spoofing on Create**: School B sends `ownerId: schoolA_uid` when creating `/published_lookups/{shareId}` -> **PERMISSION_DENIED**.
2. **Unverified Email Write**: User with `email_verified: false` tries to create `/school_accounts/{uid}` -> **PERMISSION_DENIED**.
3. **Cross-School Overwrite**: School B attempts to update `/published_lookups/{schoolA_shareId}` -> **PERMISSION_DENIED**.
4. **Cross-School Subcollection Injection**: School B tries to write `/published_lookups/{schoolA_shareId}/batches/batch_0` -> **PERMISSION_DENIED**.
5. **Global Scrape (`list`)**: Unauthenticated user or School B runs `list` on `/published_lookups` or `/school_accounts` -> **PERMISSION_DENIED**.
6. **Shadow Field Injection**: Owner includes extra field `isAdmin: true` in `/published_lookups/{shareId}` -> **PERMISSION_DENIED**.
7. **Short / Predictable Share ID**: Client tries to write `/published_lookups/school1` (`size < 10`) -> **PERMISSION_DENIED**.
8. **ID Poisoning**: Client tries 500-char `batchId` or invalid characters in `shareId` -> **PERMISSION_DENIED**.
9. **Unbounded Array / DoW Attack**: Owner sends `items` array of 500 elements (`> 100`) in `/batches/{batchId}` -> **PERMISSION_DENIED**.
10. **Type Poisoning**: Client sends `items: [123]` instead of map elements or string for `studentCount` -> **PERMISSION_DENIED**.
11. **Immutable Field Mutation**: Owner tries to alter `createdAt`, `ownerId`, or `shareId` during an update -> **PERMISSION_DENIED**.
12. **Client-Forged Timestamp**: Client sends a past `Date` for `createdAt` or `updatedAt` instead of `request.time` -> **PERMISSION_DENIED**.
