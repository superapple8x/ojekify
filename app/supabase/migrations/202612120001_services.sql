begin;
create table public.pilihjek_services (
  id text primary key, label text not null, emoji text not null,
  description text not null, position smallint not null unique
);
alter table public.pilihjek_services enable row level security;
revoke all on public.pilihjek_services from public, anon, authenticated;
grant select on public.pilihjek_services to anon, authenticated;
create policy catalog_read on public.pilihjek_services for select to anon, authenticated using (true);
insert into public.pilihjek_services values
('ride', 'Ojek', '🛵', 'Naik ojek dari–ke zona dalam atau luar kampus.', 1),
('food', 'Makanan', '🍜', 'Belikan dan antar pesanan makanan dari area sekitar.', 2),
('send', 'Barang', '📦', 'Kirim dokumen, barang, atau bingkisan antar zona.', 3),
('print', 'Cetak', '🖨️', 'Cetak dokumen (PDF) lalu diantar sampai depan kost.', 4),
('jasa', 'Jasa', '⚙️', 'Errand: galon, gas, top-up e-wallet, sampai belanjaan.', 5);
commit;
