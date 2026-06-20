-- Run these queries as User B (authenticated, not service role) to verify isolation.
-- Set the JWT claim to User B's session before executing, or use scripts/test-rls.js.

-- set local role authenticated;
-- set local request.jwt.claims = '{"sub": "<user_b_uuid>", "role": "authenticated"}';

-- Should return only the shared workspace profile (1 row).
select
  bp.workspace_id,
  bp.business_name,
  w.name as workspace_name
from business_profile bp
join workspaces w on w.id = bp.workspace_id;

-- Should return 0 rows — RLS blocks access to the private workspace.
select *
from business_profile
where workspace_id = 'PRIVATE_WORKSPACE_ID';

-- Should return 1 row — User B is a member of the shared workspace.
select *
from business_profile
where workspace_id = 'SHARED_WORKSPACE_ID';

-- Expected results:
-- | Test                                 | Result         |
-- |--------------------------------------|----------------|
-- | User B reads all profiles            | 1 row (shared) |
-- | User B reads private workspace by ID | 0 rows         |
-- | User B reads shared workspace by ID  | 1 row          |
-- | User A reads private workspace by ID | 1 row          |
-- | User A reads shared workspace by ID  | 1 row          |
