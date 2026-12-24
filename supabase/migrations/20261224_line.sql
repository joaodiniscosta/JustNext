-- JustNext: from "tasks by username" to "a line per account".
-- Run it once in the Supabase SQL editor BEFORE the new app goes live.
-- It keeps every existing task, and it is safe to run twice.

begin;

-- 1. Tasks belong to an account, not to the part of an email before the @.
alter table public.todos
  add column if not exists user_id    uuid references auth.users (id) on delete cascade,
  add column if not exists number     integer,
  add column if not exists passes     integer not null default 0,
  add column if not exists position   double precision,
  add column if not exists done_at    timestamptz,
  add column if not exists dropped_at timestamptz;

alter table public.todos alter column user_id set default auth.uid();
alter table public.todos alter column username drop not null;
alter table public.todos alter column completed set default false;

-- Hand each old task to its owner, but only where the username points to one
-- account. Two accounts with the same username stay unassigned (see the end).
update public.todos t
set user_id = p.id
from public.profiles p
where t.user_id is null
  and t.username = p.username
  and (select count(*) from public.profiles q where q.username = p.username) = 1;

create index if not exists todos_user_open_idx
  on public.todos (user_id, position) where not completed and dropped_at is null;

-- 2. Ticket numbers: one running counter per account and category.
create table if not exists public.counters (
  user_id  uuid    not null references auth.users (id) on delete cascade,
  category text    not null,
  last     integer not null default 0,
  primary key (user_id, category)
);

create or replace function public.number_ticket() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.number is not null and new.category = old.category then
    new.number := old.number; -- a number never changes by hand
    return new;
  end if;
  if new.user_id is null then
    return new;
  end if;
  insert into public.counters as c (user_id, category, last)
  values (new.user_id, new.category, 1)
  on conflict (user_id, category) do update set last = c.last + 1
  returning c.last into new.number;
  return new;
end $$;

revoke all on function public.number_ticket() from public, anon, authenticated;

-- Number the tasks that already exist, oldest first.
with numbered as (
  select id, row_number() over (partition by user_id, category order by created_at, id)
             + coalesce((select c.last from public.counters c where c.user_id = t.user_id and c.category = t.category), 0) as n
  from public.todos t
  where user_id is not null and number is null
)
update public.todos t set number = n.n from numbered n where n.id = t.id;

insert into public.counters (user_id, category, last)
select user_id, category, max(number) from public.todos
where user_id is not null group by user_id, category
on conflict (user_id, category) do update set last = greatest(public.counters.last, excluded.last);

drop trigger if exists number_ticket on public.todos;
create trigger number_ticket before insert or update on public.todos
  for each row execute function public.number_ticket();

-- 3. Row level security. The browser talks to the database directly, so these
--    rules are what keeps one account out of another's tasks.
alter table public.todos    enable row level security;
alter table public.counters enable row level security;
alter table public.profiles enable row level security;

-- Clear any older, looser rule on these tables first: policies add up.
do $$
declare p record;
begin
  for p in select policyname, tablename from pg_policies
           where schemaname = 'public' and tablename in ('todos', 'counters', 'profiles')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

create policy "read own tasks"   on public.todos for select to authenticated using (user_id = (select auth.uid()));
create policy "add own tasks"    on public.todos for insert to authenticated with check (user_id = (select auth.uid()));
create policy "change own tasks" on public.todos for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "read own counters" on public.counters for select to authenticated using (user_id = (select auth.uid()));
create policy "read own profile"   on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "change own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

revoke all on public.todos, public.counters, public.profiles from anon, authenticated;
grant select, insert, update on public.todos to authenticated;
grant select on public.counters to authenticated;
grant select, update on public.profiles to authenticated;

do $$
declare s text := pg_get_serial_sequence('public.todos', 'id');
begin
  if s is not null then execute format('grant usage on sequence %s to authenticated', s); end if;
end $$;

commit;

-- 4. Anything listed here had a username shared by several accounts, or by none.
--    Give each one an owner by hand:  update public.todos set user_id = '...' where id = ...;
select id, username, task from public.todos where user_id is null;
