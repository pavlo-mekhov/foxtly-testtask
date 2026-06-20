import express from 'express';
import { createClient } from '@supabase/supabase-js';

const app = express();
app.use(express.json());

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, PORT = 3001 } = process.env;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment');
  process.exit(1);
}

const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

app.post('/api/analyze', async (req, res) => {
  const authHeader = req.headers.authorization ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Missing authorization token' });

  const { data: { user }, error: authError } = await adminClient.auth.getUser(token);
  if (authError || !user) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  const { workspaceId } = req.body;
  if (!workspaceId) return res.status(400).json({ error: 'workspaceId is required' });

  const { data: membership } = await adminClient
    .from('workspace_members')
    .select('id')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!membership) {
    return res.status(403).json({ error: 'You are not a member of this workspace' });
  }

  const { data: profile, error: profileError } = await adminClient
    .from('business_profile')
    .select('*')
    .eq('workspace_id', workspaceId)
    .single();

  if (profileError || !profile) {
    return res.status(404).json({ error: 'Business profile not found for this workspace' });
  }

  await adminClient
    .from('business_profile')
    .update({ report_status: 'processing' })
    .eq('workspace_id', workspaceId);

  const systemPrompt = buildSystemPrompt(profile);
  const report = await mockLlmCall(systemPrompt, profile);

  const { error: saveError } = await adminClient
    .from('business_profile')
    .update({ report, report_status: 'done' })
    .eq('workspace_id', workspaceId);

  if (saveError) {
    console.error('Failed to save report:', saveError);
    return res.status(500).json({ error: 'Failed to save analysis report' });
  }

  return res.status(200).json({ report });
});

function buildSystemPrompt(profile) {
  const industry = profile.industry === 'Other'
    ? profile.other_industry ?? 'Other'
    : profile.industry;

  return `You are a senior digital marketing strategist specialising in local service businesses.

BUSINESS CONTEXT
---------------
Business name : ${profile.business_name ?? 'Unknown'}
Industry      : ${industry}
Team size     : ${profile.team_size ?? 'Unknown'}
Primary goal  : ${profile.main_goal ?? 'Unknown'}
Target CPL    : ${profile.target_cpl != null ? `$${profile.target_cpl}` : 'Not set — recommend one'}

TASK
----
Produce a structured marketing strategy report in valid JSON with the following keys:
{
  "executive_summary": "<2-3 sentence summary>",
  "recommended_channels": ["<channel 1>", "<channel 2>", ...],
  "channel_rationale": {
    "<channel>": "<why this channel fits the business>"
  },
  "recommended_cpl": <number | null>,
  "quick_wins": ["<actionable tactic>", ...],
  "kpis": ["<metric to track>", ...]
}

Base your recommendations on the industry, team size, and stated goal.
If a target CPL was provided, use it; otherwise recommend a realistic CPL for this market.
Output ONLY the JSON object — no surrounding prose.`;
}

function mockLlmCall(systemPrompt, profile) {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve({
        executive_summary: `${profile.business_name ?? 'Your business'} operates in the ${profile.industry ?? 'service'} industry and wants to "${profile.main_goal ?? 'grow'}". The recommended strategy focuses on high-intent local search and review-based trust signals.`,
        recommended_channels: ['Google Local Services Ads', 'Google Search Ads', 'Google Business Profile'],
        channel_rationale: {
          'Google Local Services Ads': 'Pay-per-lead format de-risks spend for service businesses; strong for high-intent local queries.',
          'Google Search Ads': 'Captures bottom-funnel demand when someone actively searches for the service.',
          'Google Business Profile': 'Free; reviews directly impact local pack ranking and conversion rate.',
        },
        recommended_cpl: profile.target_cpl ?? 45,
        quick_wins: [
          'Complete Google Business Profile with photos and service list',
          'Enable Google Local Services Ads and get verified',
          'Request reviews from the last 10 completed jobs',
        ],
        kpis: ['Cost per Lead (CPL)', 'Lead-to-job conversion rate', 'Google review count & average rating'],
      });
    }, 3000);
  });
}

app.listen(PORT, () => {
  console.log(`Foxtly backend running on http://localhost:${PORT}`);
});
