-- What a `.zip` says of each file so that who opens it can know that it is whole.
alter table files add column crc bigint;
update files set crc = (
  select crc32(string_agg(content, '' order by place)) from file_pieces where file_id = files.id
) where size is not null;
