-- Phase 7-2: アプリの通知（Web Push）
-- 送り先と鍵は、サーバー（service_role）だけが読み書きする。利用者の接続からは見えない

-- 通知を受け取る端末。1行が1台
create table public.push_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) <= 2000),
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index on public.push_devices (user_id);

-- 送り主を示す鍵。最初に使うときサーバーが作る。変えると全員が登録し直しになる
create table public.push_keys (
  id boolean primary key default true check (id),
  public_key text not null,
  private_key text not null
);

revoke all on public.push_devices, public.push_keys from anon, authenticated;
grant all on public.push_devices, public.push_keys to service_role;
alter table public.push_devices enable row level security;
alter table public.push_keys enable row level security;

-- 鍵がなければ入れ、いま使う鍵を返す
create function public.ensure_push_keys(p_public_key text, p_private_key text)
returns public.push_keys
language plpgsql security invoker set search_path = '' as $$
declare
  v_keys public.push_keys;
begin
  insert into public.push_keys (public_key, private_key)
  values (p_public_key, p_private_key)
  on conflict (id) do nothing;
  select * into strict v_keys from public.push_keys;
  return v_keys;
end;
$$;
revoke all on function public.ensure_push_keys(text, text) from public, anon, authenticated;
grant execute on function public.ensure_push_keys(text, text) to service_role;
