-- Client-generated ids keep offline retries from creating duplicate feedback rows.
alter table public.feedback_submissions
  add column if not exists submission_id uuid;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'feedback_submissions_submission_id_key'
  ) then
    alter table public.feedback_submissions
      add constraint feedback_submissions_submission_id_key unique (submission_id);
  end if;
end $$;
