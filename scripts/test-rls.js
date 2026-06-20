import { createClient } from '@supabase/supabase-js';

const {
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  USER_A_EMAIL, USER_A_PASSWORD,
  USER_B_EMAIL, USER_B_PASSWORD,
  PRIVATE_WORKSPACE_ID,
  SHARED_WORKSPACE_ID,
} = process.env;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_ANON_KEY');
  process.exit(1);
}

function client() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

async function signIn(email, password) {
  const sb = client();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Sign-in failed for ${email}: ${error.message}`);
  return sb;
}

function pass(label) { console.log(`  ✓  ${label}`); }
function fail(label, detail) { console.error(`  ✗  ${label}`, detail); process.exitCode = 1; }

async function run() {
  console.log('\n=== Foxtly RLS Isolation Proof ===\n');

  console.log('Signing in as User B…');
  const sbB = await signIn(USER_B_EMAIL, USER_B_PASSWORD);

  const { data: allProfiles } = await sbB
    .from('business_profile')
    .select('workspace_id, business_name');

  const privateInAll = allProfiles?.some(p => p.workspace_id === PRIVATE_WORKSPACE_ID);
  const sharedInAll  = allProfiles?.some(p => p.workspace_id === SHARED_WORKSPACE_ID);

  privateInAll
    ? fail('User B: SELECT all — private workspace must NOT appear', allProfiles)
    : pass('User B: SELECT all — private workspace correctly hidden');

  sharedInAll
    ? pass('User B: SELECT all — shared workspace correctly visible')
    : fail('User B: SELECT all — shared workspace should be visible', allProfiles);

  const { data: privateRow } = await sbB
    .from('business_profile')
    .select('*')
    .eq('workspace_id', PRIVATE_WORKSPACE_ID)
    .single();

  privateRow
    ? fail('User B: SELECT private by ID — should return 0 rows', privateRow)
    : pass('User B: SELECT private by ID — correctly blocked (0 rows)');

  const { data: sharedRow } = await sbB
    .from('business_profile')
    .select('*')
    .eq('workspace_id', SHARED_WORKSPACE_ID)
    .maybeSingle();

  sharedRow
    ? pass('User B: SELECT shared by ID — correctly returned 1 row')
    : fail('User B: SELECT shared by ID — should return 1 row', sharedRow);

  console.log('\nSigning in as User A…');
  const sbA = await signIn(USER_A_EMAIL, USER_A_PASSWORD);

  const { data: privateRowA } = await sbA
    .from('business_profile')
    .select('*')
    .eq('workspace_id', PRIVATE_WORKSPACE_ID)
    .maybeSingle();

  privateRowA
    ? pass('User A: SELECT private by ID — correctly returned 1 row')
    : fail('User A: SELECT private by ID — should return 1 row', privateRowA);

  const { data: sharedRowA } = await sbA
    .from('business_profile')
    .select('*')
    .eq('workspace_id', SHARED_WORKSPACE_ID)
    .maybeSingle();

  sharedRowA
    ? pass('User A: SELECT shared by ID — correctly returned 1 row')
    : fail('User A: SELECT shared by ID — should return 1 row', sharedRowA);

  console.log('\n=== Done ===\n');
}

run().catch(err => { console.error(err); process.exit(1); });
