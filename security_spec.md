# Security Specification — Finance Flow

## 1. Data Invariants
1. **Strict Tenant Isolation**: Every document (`users/{userId}`, `contacts`, `invoices`, `bills`, `transactions`) belongs strictly to `userId` (`ownerId == request.auth.uid`) and is unreadable and unwritable by any other user.
2. **Verified Email Mandate**: All authenticated reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Ownership & Temporal Integrity**: `ownerId` and `createdAt` can never be changed after creation; `createdAt == request.time` on create and `updatedAt == request.time` on both create and update.
4. **Terminal State Locking**: Once an `Invoice` or `Bill` transitions to `status == 'paid'`, its financial amounts, line items, and status cannot be mutated to prevent ledger tampering.
5. **Strict Key & Size Enforcement**: Every entity enforces `hasAll` + `hasOnly` on creation, `affectedKeys().hasOnly(...)` per action on update, regex-validated IDs (`^[a-zA-Z0-9_\-]+$`), bounded string sizes, and bounded `lineItems` arrays (`1..25`).
6. **Parent Reference Integrity**: Creating an invoice verifies the referenced `contactId` exists under `/users/{userId}/contacts/{contactId}` via `exists()`.

## 2. The "Dirty Dozen" Payloads (Must Return PERMISSION_DENIED)
1. **Cross-Tenant Read**: User B (`uid: "user-b"`) reads `/users/user-a/invoices/inv-1`.
2. **Cross-Tenant List**: User B queries `/users/user-a/transactions` without matching `uid`.
3. **Unverified Email Write**: User A with `email_verified: false` attempts to create a `Contact`.
4. **Identity Spoofing on Create**: User A writes `/users/user-a/contacts/c1` with `ownerId: "user-b"`.
5. **Shadow / Ghost Field Injection**: User A creates a `Transaction` with extra field `isVerified: true`.
6. **ID Poisoning**: User A creates a `Bill` with document ID `bill_..//1500_chars...` failing `isValidId()`.
7. **Timestamp Forgery**: User A creates an `Invoice` with client-supplied `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
8. **Immutable Field Mutation**: User A updates `Transaction` changing `ownerId` or `createdAt`.
9. **Paid Invoice Tampering (Terminal State Lock)**: User A updates an already `paid` `Invoice` to alter `total` or revert `status` to `due`.
10. **Paid Bill Tampering (Terminal State Lock)**: User A updates an already `paid` `Bill` to inflate `amount`.
11. **Unbounded / Invalid Line Items Array**: User A creates an `Invoice` with 0 items, 26 items, or a negative `qty` / `rate`.
12. **Orphaned Invoice Contact**: User A creates an `Invoice` referencing a non-existent `contactId` (`missing-contact`).
