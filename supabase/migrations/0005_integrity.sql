-- Extra money/data integrity checks imported after GLM review.
-- PostgreSQL numeric(10,2) remains the storage type; this makes zero/negative payments impossible.

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'payments_amount_paid_positive') then
    alter table public.payments
      add constraint payments_amount_paid_positive check (amount_paid > 0);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'payment_log_amount_positive') then
    alter table public.payment_log
      add constraint payment_log_amount_positive check (amount is null or amount > 0);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'print_job_members_amount_nonnegative') then
    alter table public.print_job_members
      add constraint print_job_members_amount_nonnegative check (amount >= 0);
  end if;
end $$;
