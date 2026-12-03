# Activate Archiwum Tylków

Archiwum Tylków uses Supabase for accounts, public archive browsing, record attachments, and member contributions. Visitors can browse public records. Signed-in members can add records and upload their own record files. The owner and approved site administrators can manage existing records. **Only the designated owner can change the website design, banner, or administrator list.**

## 1. Supabase project and accounts

1. Open the [Supabase dashboard](https://supabase.com/dashboard).
2. Confirm the archive owner's account UUID matches the owner UUID configured in the SQL files.
3. If visitors should be able to create accounts from the website's **Create Account** form, enable email sign-ups in **Authentication → Providers / Sign In**. If sign-ups are disabled, new members must be invited or created by the owner.
4. Keep email confirmation settings consistent with how you want new accounts approved.

## 2. Public browser configuration

`supabase-config.js` contains only the project URL and publishable/anon key. Never put a service-role or secret key in the website.

## 3. Database setup

For a new project, run `supabase/schema.sql` first. Then run the migrations below in order. For an existing project, compare each migration with the database and run any that have not already been applied.

1. `supabase/location-registry-migration.sql`
2. `supabase/activity-log-migration.sql`
3. `supabase/migrations/20261102_stability_fixes.sql`
4. `supabase/migrations/20261102_multiple_ancestor_faces.sql`
5. `supabase/migrations/20261105_archive_catalog_metadata.sql`
6. `supabase/public-record-attachments-migration.sql`
7. `supabase/migrations/20261113_editable_thumbnails.sql`
8. `supabase/migrations/20261116_multiple_record_sources.sql`
9. `supabase/banner-settings-migration.sql`
10. `supabase/user-directory-migration.sql`
11. `supabase/site-roles-and-member-submissions-migration.sql`
12. `supabase/site-content-editor-migration.sql`
13. `supabase/owner-only-website-editing-migration.sql`

The site-roles migration enables signed-in members to add records under their own account and upload their own record files. Approved site administrators can edit and delete archive records and manage archive files. The owner alone can grant or revoke administrator roles.

The owner-only website-editing migration must be run **after** the site-roles and site-content migrations. It ensures that approved record administrators cannot change the banner or published website content. Re-run it after any later migration that changes website-editing policies.

The catalog migration adds archival metadata columns and assigns stable accession numbers to existing records. It does not overwrite existing titles, descriptions, dates, locations, people, or attachments.

The attachment migration makes the `family-archive` bucket public for viewing. Anyone with an asset URL can retrieve that file. Only upload material intended for public family-history access; keep untouched master scans backed up separately.

The old `visitor-access-migration.sql` belongs to a retired attachment-request workflow and is not part of the current public-viewing design. Do not deploy the old `record-access` Edge Function for the current public-viewing design.

### Optional correction and contribution inbox

Run `supabase/record-correction-reports-migration.sql` if you want visitors to submit correction suggestions and record contributions for owner review. This migration creates the submission tables and owner-only review permissions.

## 4. Publish and verify

GitHub Pages should publish the `main` branch from the repository root. This repository's GitHub Actions workflow is a manually triggered Supabase Edge Function deployment; it does **not** verify or publish the GitHub Pages website.

After database setup, test these cases in a signed-out window and with separate member, administrator, and owner accounts:

- Visitors can browse record metadata and open public scans.
- Signed-in members can add records and upload their own attachments, but cannot edit or delete existing records.
- Approved site administrators can manage records and archive files.
- Only the owner can open the site admin page, edit the banner or published page content, and grant or revoke administrators.
- The public member directory and profile pages load according to the configured public-read policies.

## Security and preservation notes

- Keep Row Level Security enabled on every public table.
- Never expose service-role keys, passwords, or private API tokens in this repository.
- The `family-archive` bucket is public for viewing; do not upload private or sensitive documents.
- Preserve original scans separately from enhanced, cropped, or annotated copies.
