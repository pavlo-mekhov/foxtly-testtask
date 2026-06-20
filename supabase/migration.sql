create table if not exists workspaces (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  created_at timestamptz not null default now()
);

create table if not exists workspace_members (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  role         text not null default 'member' check (role in ('admin', 'member')),
  created_at   timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create table if not exists business_profile (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references workspaces(id) on delete cascade,

  business_name  text,
  industry       text check (industry in (
    'Plumbing','HVAC','Electrical','Roofing',
    'General Contracting','Cleaning','Landscaping','Other'
  )),
  other_industry text,
  team_size      text check (team_size in (
    'Just me','2-5','6-15','16-50','50+'
  )),

  main_goal   text check (main_goal in (
    'Get more leads/calls',
    'Fill my schedule for next week',
    'Grow a new service line',
    'Improve lead quality'
  )),
  target_cpl  numeric(10,2),

  report        jsonb,
  report_status text not null default 'none' check (report_status in (
    'none','processing','done','error'
  )),

  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger business_profile_updated_at
  before update on business_profile
  for each row execute procedure set_updated_at();

alter table workspaces         enable row level security;
alter table workspace_members  enable row level security;
alter table business_profile   enable row level security;

create policy "members can view their workspaces"
  on workspaces for select
  using (
    exists (
      select 1 from workspace_members
      where workspace_members.workspace_id = workspaces.id
        and workspace_members.user_id = auth.uid()
    )
  );

create policy "members can view their own memberships"
  on workspace_members for select
  using (user_id = auth.uid());

create policy "workspace members can read profile"
  on business_profile for select
  using (
    exists (
      select 1 from workspace_members
      where workspace_members.workspace_id = business_profile.workspace_id
        and workspace_members.user_id = auth.uid()
    )
  );

create policy "workspace members can insert profile"
  on business_profile for insert
  with check (
    exists (
      select 1 from workspace_members
      where workspace_members.workspace_id = business_profile.workspace_id
        and workspace_members.user_id = auth.uid()
    )
  );

create policy "workspace members can update profile"
  on business_profile for update
  using (
    exists (
      select 1 from workspace_members
      where workspace_members.workspace_id = business_profile.workspace_id
        and workspace_members.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from workspace_members
      where workspace_members.workspace_id = business_profile.workspace_id
        and workspace_members.user_id = auth.uid()
    )
  );

-- Seed data
-- Replace the UUIDs below with the real ones from Supabase Auth before running this block.

do $$
declare
  user_a_id  uuid := 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  user_b_id  uuid := 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

  ws_shared_id  uuid := gen_random_uuid();
  ws_private_id uuid := gen_random_uuid();
begin

  insert into workspaces (id, name) values
    (ws_shared_id,  'Shared Workspace'),
    (ws_private_id, 'User A Private Workspace');

  insert into workspace_members (workspace_id, user_id, role) values
    (ws_shared_id,  user_a_id, 'admin'),
    (ws_shared_id,  user_b_id, 'member'),
    (ws_private_id, user_a_id, 'admin');

  insert into business_profile (workspace_id, business_name, industry, team_size, main_goal) values
    (ws_shared_id,  'Shared Corp', 'Plumbing',   '6-15', 'Get more leads/calls'),
    (ws_private_id, 'Private Co',  'Electrical', '2-5',  'Improve lead quality');

end $$;
