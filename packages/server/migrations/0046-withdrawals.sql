-- Whether who has sent a request can withdraw it, while nobody has decided it.
alter table forms add column allows_withdrawal boolean not null default true;

-- How many have been withdrawn since the last email.
alter table notices add column withdrawn integer not null default 0;
drop index notices_send_at_idx;
create index on notices (send_at) where pending > 0 or changes > 0 or withdrawn > 0;
