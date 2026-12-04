-- =============================================================================================
-- MJ Secure Messaging v2.1.x -- Metadata_Sync
-- =============================================================================================
-- Ships metadata/entity-fields/.default-in-view.json. `mj app install` and `mj app upgrade` apply
-- migrations only and never read metadata/, so without this file the DefaultInView overlays reach
-- a host only through a manual `mj sync push`.
--
-- The overlay turns DefaultInView on for 22 fields across the 6 Secure Messaging entities, so
-- their Explorer grids show the subject, status and date columns instead of an empty-looking
-- default. It sets only DefaultInView, exactly as the metadata does; TokenHash and other secrets
-- stay out of default views. Fields are matched by entity name and field name, the same keys the
-- metadata's @lookup uses.
-- =============================================================================================

UPDATE "${mjSchema}"."EntityField" f
SET "DefaultInView" = TRUE
FROM "${mjSchema}"."Entity" e,
(VALUES
    ('Secure Threads','Subject'),
    ('Secure Threads','Status'),
    ('Secure Threads','LastMessageAt'),
    ('Secure Threads','SourceChannel'),
    ('Secure Messages','Direction'),
    ('Secure Messages','Sender'),
    ('Secure Messages','Status'),
    ('Secure Messages','ReceivedAt'),
    ('Secure Messages','IsStarred'),
    ('File Requests','Title'),
    ('File Requests','Status'),
    ('File Requests','DueAt'),
    ('File Requests','FulfilledAt'),
    ('Message Files','Filename'),
    ('Message Files','ContentType'),
    ('Message Files','Size'),
    ('Portal Sessions','Status'),
    ('Portal Sessions','ExpiresAt'),
    ('Portal Sessions','LastAccessedAt'),
    ('Portal Magic Links','Status'),
    ('Portal Magic Links','ExpiresAt'),
    ('Portal Magic Links','UsedAt')
) AS v ("EntityName", "FieldName")
WHERE e."ID" = f."EntityID"
  AND e."Name" = 'MJ_BizApps_SecureMessaging: ' || v."EntityName"
  AND f."Name" = v."FieldName";
