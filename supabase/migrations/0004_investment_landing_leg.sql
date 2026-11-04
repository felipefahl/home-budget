-- an investment with a destination account has a positive leg landing there (linked by group_id)
alter table entries drop constraint entries_check;
alter table entries add constraint entries_check check (case kind
  when 'income' then amount_cents > 0
  when 'expense' then amount_cents < 0
  when 'investment' then amount_cents < 0 or group_id is not null
  else true end);
