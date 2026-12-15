-- Review in a NEW Iron Goat project only. One-time SQL Editor setup, not applied yet.
begin;
create extension if not exists btree_gist with schema extensions;
set local search_path=public,extensions;
create table public.opening_interests (
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
 name text not null check(length(name) between 1 and 100), email text not null check(length(email)<=254),
 zip text not null check(zip ~ '^[0-9]{5}$'), trailer_series text not null check(trailer_series in ('Raven','Iron Goat','Sleipnir','Mjolnir','Heimdall','Njord','Fenrir','Jormungandr','Other')),
 requested_date date, message text check(length(message)<=500), consent_version text not null,
 unique(email,trailer_series,zip)
);
create table public.trailers (
 id uuid primary key default gen_random_uuid(), asset_code text not null unique, series text not null,
 display_name text not null, vin text unique, deck_length_ft numeric check(deck_length_ft>0),
 empty_weight_lb integer check(empty_weight_lb>0), gvwr_lb integer check(gvwr_lb>0),
 registration_verified_at timestamptz, inspection_valid_until timestamptz, insurance_verified_at timestamptz,
 brakes text, coupler text, notes text, status text not null default 'draft' check(status in ('draft','ready','maintenance','retired')),
 check(gvwr_lb is null or empty_weight_lb is null or gvwr_lb>empty_weight_lb),
 check(status<>'ready' or (vin is not null and gvwr_lb is not null and empty_weight_lb is not null and registration_verified_at is not null and inspection_valid_until is not null and insurance_verified_at is not null))
);
create table public.trailer_rates (
 id uuid primary key default gen_random_uuid(), trailer_id uuid not null references public.trailers(id),
 daily_cents integer not null check(daily_cents>=0), two_day_cents integer not null check(two_day_cents>=0), weekly_cents integer not null check(weekly_cents>=0), deposit_cents integer not null check(deposit_cents>=0),
 effective_at timestamptz not null default now(), approved_at timestamptz, unique(trailer_id,effective_at)
);
create table public.customers (
 id uuid primary key default gen_random_uuid(), created_at timestamptz default now(), full_name text not null,
 email text not null, phone text, billing_address jsonb, stripe_customer_id text unique,
 identity_provider_ref text, identity_verified_at timestamptz, insurance_verified_at timestamptz
);
create table public.reservations (
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
 customer_id uuid not null references public.customers(id), trailer_id uuid not null references public.trailers(id),
 starts_at timestamptz not null, ends_at timestamptz not null check(ends_at>starts_at),
 status text not null default 'requested' check(status in ('requested','approved','paid','checked_out','returned','cancelled','expired')),
 quote_snapshot jsonb not null default '{}'::jsonb, rental_cents integer not null default 0 check(rental_cents>=0), tax_cents integer not null default 0 check(tax_cents>=0), deposit_cents integer not null default 0 check(deposit_cents>=0),
 unique(id,trailer_id)
);
-- A shared calendar handles BOTH rentals and Red Dirt / maintenance blocks.
-- Only service-side transactions may create or release inventory blocks.
create table public.calendar_blocks (
 id uuid primary key default gen_random_uuid(), trailer_id uuid not null references public.trailers(id),
 reservation_id uuid unique, reason text not null check(reason in ('rental','owner_use','maintenance','hold')),
 starts_at timestamptz not null, ends_at timestamptz not null check(ends_at>starts_at), released_at timestamptz,
 foreign key(reservation_id,trailer_id) references public.reservations(id,trailer_id),
 check(reason<>'rental' or reservation_id is not null),
 exclude using gist (trailer_id with =, tstzrange(starts_at,ends_at,'[)') with &&) where (released_at is null)
);
create table public.agreement_versions (
 id uuid primary key default gen_random_uuid(), kind text not null, version text not null, content text not null,
 approved_at timestamptz, content_sha256 text not null, unique(kind,version)
);
create table public.agreement_acceptances (
 id uuid primary key default gen_random_uuid(), reservation_id uuid not null references public.reservations(id),
 version_id uuid not null references public.agreement_versions(id), signed_name text not null,
 signed_at timestamptz not null default now(), consent_snapshot jsonb not null, artifact_storage_path text, document_sha256 text not null
);
create table public.inspections (
 id uuid primary key default gen_random_uuid(), reservation_id uuid not null references public.reservations(id),
 stage text not null check(stage in ('pickup','return')), inspector text not null, recorded_at timestamptz not null default now(),
 checklist jsonb not null, photo_paths jsonb not null default '[]', notes text, customer_acknowledged_at timestamptz
);
create table public.payments (
 id uuid primary key default gen_random_uuid(), reservation_id uuid not null references public.reservations(id),
 kind text not null check(kind in ('rental','deposit','damage','refund')), amount_cents integer not null check(amount_cents>=0),
 stripe_object_id text unique not null, status text not null, capture_before timestamptz, created_at timestamptz not null default now()
);
create table public.stripe_events (event_id text primary key, event_type text not null, processed_at timestamptz not null default now());
create table public.maintenance_records (id uuid primary key default gen_random_uuid(), trailer_id uuid not null references public.trailers(id), performed_at timestamptz not null, description text not null, cost_cents integer check(cost_cents>=0), next_due_at timestamptz);
create table public.incident_records (id uuid primary key default gen_random_uuid(), reservation_id uuid not null references public.reservations(id), recorded_at timestamptz not null default now(), kind text not null, details jsonb not null, photo_paths jsonb not null default '[]');
-- No client access until deliberate staff/customer auth design. API service key stays server-only.
do $$ declare t text; begin foreach t in array array['opening_interests','trailers','trailer_rates','customers','reservations','calendar_blocks','agreement_versions','agreement_acceptances','inspections','payments','stripe_events','maintenance_records','incident_records'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on table public.%I from public, anon, authenticated',t);
 execute format('grant select,insert,update,delete on table public.%I to service_role',t);
end loop; end $$;
commit;
-- Follow README for connection test and RLS/constraint validation before launch.
