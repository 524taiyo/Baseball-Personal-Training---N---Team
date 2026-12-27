-- Phase 7-2: 見本の動画に、YouTubeのほか Instagram と X を使えるようにする
create type public.video_provider as enum ('youtube', 'instagram', 'x');

alter table public.videos rename column youtube_id to external_id;
alter table public.videos
  add column provider public.video_provider not null default 'youtube',
  drop constraint videos_youtube_id_check,
  drop constraint videos_youtube_id_key,
  add constraint videos_external_id_check check (
    case provider
      when 'youtube' then external_id ~ '^[A-Za-z0-9_-]{11}$'
      when 'instagram' then external_id ~ '^[A-Za-z0-9_-]{5,40}$'
      when 'x' then external_id ~ '^[0-9]{1,20}$'
    end
  ),
  add constraint videos_external_id_key unique (provider, external_id);
-- 既存の動画に入れ終えたら、指定し忘れを防ぐために外す
alter table public.videos alter column provider drop default;
grant insert (provider), update (provider) on public.videos to authenticated;

-- Instagram と X は区間を指定して再生できないため、時間なしでも登録できる（YouTubeはフォームで必須）
alter table public.training_menus
  drop constraint menu_video_segment,
  add constraint menu_video_segment check (
    (start_seconds is null and end_seconds is null)
    or (video_id is not null and start_seconds is not null and end_seconds is not null
        and start_seconds >= 0 and end_seconds > start_seconds)
  );
