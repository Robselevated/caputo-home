-- 2026-12-26 Move the kitchen rows the old piece-of-a-word matching misfiled
-- ("sausage" contains "sage", so it went to Fresh Produce). Only names that are
-- certain; fresh-or-dried herbs are left alone.
-- Run in the Supabase SQL editor, step 0 first to see what moves. Safe to re-run.
-- Rollback (removes the merged rows' added quantity by restoring every row as it was):
--   delete from inventory_items where id in (select id from inventory_items_backup_20261226);
--   insert into inventory_items (id, household_id, name, qty, unit, location, category, subcategory, notes, updated_by, updated_at, created_at, stocked_at, checked_at)
--     select id, household_id, name, qty, unit, location, category, subcategory, notes, updated_by, updated_at, created_at, stocked_at, checked_at
--       from inventory_items_backup_20261226;

create temp table refile (name_key text, category_from text, location text, category text);
insert into refile values
  ('sausage',       'Fresh Produce', 'freezer', 'Ground Meat'),
  ('garlic powder', 'Fresh Produce', 'pantry',  'Spices'),
  ('pepper corn',   'Fresh Produce', 'pantry',  'Spices'),
  ('peanut butter', 'Dairy',         'pantry',  'Snacks'),
  ('rotel diced tomatoes and green chilies',  'Fresh Produce', 'pantry', 'Canned Goods'),
  ('san marzano whole peeled tomatoes',       'Fresh Produce', 'pantry', 'Canned Goods');

-- 0. PREVIEW (read only)
select i.name, i.qty, i.location || ' / ' || i.category as now_in, r.location || ' / ' || r.category as moves_to
  from inventory_items i join refile r on r.name_key = i.name_key and r.category_from = i.category
 where i.location = 'fridge';

-- 1. BACKUP every row with one of these names, wherever it is
create table if not exists inventory_items_backup_20261226 as
  select i.* from inventory_items i where i.name_key in (select name_key from refile);
alter table inventory_items_backup_20261226 enable row level security;  -- no policies: SQL editor only

begin;
-- 2. Already in the right place too: add the quantity there, drop the misfiled row
update inventory_items keep
   set qty = coalesce(keep.qty, 0) + coalesce(old.qty, 0)
  from inventory_items old
  join refile r on r.name_key = old.name_key and r.category_from = old.category
 where old.location = 'fridge'
   and keep.household_id = old.household_id and keep.name_key = old.name_key and keep.location = r.location;

delete from inventory_items old
 using refile r, inventory_items keep
 where old.name_key = r.name_key and old.category = r.category_from and old.location = 'fridge'
   and keep.household_id = old.household_id and keep.name_key = old.name_key and keep.location = r.location;

-- 3. Everything else just moves
update inventory_items i
   set location = r.location, category = r.category, subcategory = null
  from refile r
 where i.name_key = r.name_key and i.category = r.category_from and i.location = 'fridge';
commit;

drop table refile;
