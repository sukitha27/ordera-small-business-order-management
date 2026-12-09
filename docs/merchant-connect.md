# Merchant Connect: staging checklist

Initial migration is additive and disabled by default. No existing tables or policies are modified. Uses existing has_role and current_business_id helpers; verify these match deployed schema before applying. RPCs replace a separate Edge Function for atomic authorization and broadcast writes. Broadcast creates independent threads per tenant, maximum 500 recipients. Read receipts are per recipient side, not per individual administrator.

Before production: verify database backup and restore, record Cloudflare deployment, test migration on separate staging database. Test anonymous access, two unrelated tenants, admin role removal, disabled flag, invalid recipients, reply spoofing, read receipts, realtime, existing order and payment workflows. Verify account deletion cascade and retention. No production migration or deployment until approval. UI and generated database types still pending.

Emergency rollback: run docs/merchant-connect-disable.sql and restore previous frontend deployment. Preserve messages; do not restore full database unless necessary.
