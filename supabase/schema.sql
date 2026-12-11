-- Northstar SaaS starter schema
create extension if not exists pgcrypto;
create table if not exists public.workspaces (
 id uuid primary key default gen_random_uuid(),
 name text not null,
 slug text not null unique,
 owner_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now()
);
create table if not exists public.workspace_members (
 workspace_id uuid not null references public.workspaces(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'member' check (role in ('owner','admin','member')),
 created_at timestamptz not null default now(),
 primary key(workspace_id,user_id)
);
create table if not exists public.projects (
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces(id) on delete cascade,
 name text not null,
 description text,
 status text not null default 'active' check (status in ('active','paused','completed','archived')),
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.tasks (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.projects(id) on delete cascade,
 title text not null,
 description text,
 status text not null default 'todo' check (status in ('todo','in_progress','done')),
 due_date date,
 assignee_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
create policy "members can read workspaces" on public.workspaces for select using (exists(select 1 from public.workspace_members m where m.workspace_id=id and m.user_id=auth.uid()));
create policy "owners create workspaces" on public.workspaces for insert with check (owner_id=auth.uid());
create policy "members can read membership" on public.workspace_members for select using (user_id=auth.uid() or exists(select 1 from public.workspace_members m where m.workspace_id=workspace_id and m.user_id=auth.uid() and m.role in ('owner','admin')));
create policy "members read projects" on public.projects for select using (exists(select 1 from public.workspace_members m where m.workspace_id=projects.workspace_id and m.user_id=auth.uid()));
create policy "members create projects" on public.projects for insert with check (exists(select 1 from public.workspace_members m where m.workspace_id=projects.workspace_id and m.user_id=auth.uid() and m.role in ('owner','admin','member')));
create policy "members update projects" on public.projects for update using (exists(select 1 from public.workspace_members m where m.workspace_id=projects.workspace_id and m.user_id=auth.uid()));
create policy "members read tasks" on public.tasks for select using (exists(select 1 from public.projects p join public.workspace_members m on m.workspace_id=p.workspace_id where p.id=tasks.project_id and m.user_id=auth.uid()));
create policy "members manage tasks" on public.tasks for all using (exists(select 1 from public.projects p join public.workspace_members m on m.workspace_id=p.workspace_id where p.id=tasks.project_id and m.user_id=auth.uid())) with check (exists(select 1 from public.projects p join public.workspace_members m on m.workspace_id=p.workspace_id where p.id=tasks.project_id and m.user_id=auth.uid()));
create or replace function public.create_personal_workspace()
returns trigger language plpgsql security definer set search_path=public as $$
declare workspace_id uuid; workspace_slug text;
begin
 workspace_slug := 'workspace-' || replace(new.id::text,'-','');
 insert into public.workspaces(name,slug,owner_id) values(coalesce(new.raw_user_meta_data->>'full_name','My') || '''s workspace',workspace_slug,new.id) returning id into workspace_id;
 insert into public.workspace_members(workspace_id,user_id,role) values(workspace_id,new.id,'owner');
 return new;
end; $$;
drop trigger if exists on_auth_user_created_workspace on auth.users;
create trigger on_auth_user_created_workspace after insert on auth.users for each row execute procedure public.create_personal_workspace();