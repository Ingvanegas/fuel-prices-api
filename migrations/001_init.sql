create table if not exists metros (
  id bigserial primary key,
  state_name text not null,
  state_abbr text not null,
  metro_name text not null,
  created_at timestamptz not null default now(),
  unique (state_abbr, metro_name)
);

create table if not exists fuel_prices (
  id bigserial primary key,
  metro_id bigint not null references metros(id),
  reading_date date not null,
  regular numeric(8,3) not null,
  mid_grade numeric(8,3) not null,
  premium numeric(8,3) not null,
  diesel numeric(8,3) not null,
  currency text not null,
  unit text not null,
  imported_at timestamptz not null default now(),
  unique (metro_id, reading_date)
);

create index if not exists idx_fuel_prices_date on fuel_prices(reading_date);
create index if not exists idx_fuel_prices_metro_date on fuel_prices(metro_id, reading_date);
create index if not exists idx_metros_state on metros(state_abbr);
