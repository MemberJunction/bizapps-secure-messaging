-- @mj-pg-provenance: split-bake v1 source=V202612121030__v7.0.x__Metadata_Sync.sql source-sha256=43d49baaed221f93e04adb426066545d264d5f5bcff0d06c8186e586b9210a3f mode=baked
-- =============================================================================================
-- MJ Secure Messaging v7.0.x -- Metadata_Sync (MJ 6.3 / v7.0.0 release, PostgreSQL)
-- =============================================================================================
-- Ships all substantive metadata/ changes since v2.2.0 not already written by V202612081500:
--   1. Application 'Secure Messages' (DefaultForNewUser=FALSE, DefaultSequence=440) +
--      Components 'SecureMessagingUnreadThreadsWidget' and 'SecureMessagingActionQueueWidget'.
--   2. Disable schema application '__mj_BizAppsSecureMessaging' (case-insensitive).
--   3. Chief of Staff AI Skill 'Secure Messaging', AIAgentSkill link to Chief of Staff,
--      and 6 AISkillAction links.
--
-- Note: EntityAccessPolicy and RowLevelSecurityFilter rows (with PG PlatformVariants) and
-- UI-role EntityPermission.ReadRLSFilterID bindings are already shipped in
-- V202612081500__v2.2.x__RecordAccess_RLS.pg.sql.
--
-- All statements are idempotent and safe to re-run.
-- =============================================================================================

-- 1. Update Application 'Secure Messages' defaults
UPDATE "${mjSchema}"."Application"
SET "DefaultForNewUser" = FALSE,
    "DefaultSequence" = 440
WHERE "ID" = '1D153638-D221-4BED-B1DD-942F40EDAC83';

-- Upsert Component 'SecureMessagingUnreadThreadsWidget'
INSERT INTO "${mjSchema}"."Component" (
    "ID", "ApplicationID", "Name", "Namespace", "Version", "Title", "Description",
    "Type", "Status", "ApprovalStatus", "ExecutionMode", "DriverClass", "Icon",
    "Category", "SupportedSurfaces", "Specification"
) VALUES (
    '947BCC6B-4AC3-404A-8314-EBA1CDAF80A8', '1D153638-D221-4BED-B1DD-942F40EDAC83', 'SecureMessagingUnreadThreadsWidget', 'SecureMessaging/Widgets', '1.0.0', 'Unread Threads', 'Active secure messaging threads with unread client replies and recent message previews.',
    'Widget', 'Published', 'Approved', 'Compiled', 'SecureMessagingUnreadThreadsWidget', 'fa-solid fa-envelope-open-text',
    'Secure Messaging', 'home,dashboard,desktop-widget', '{"name":"SecureMessagingUnreadThreadsWidget","namespace":"SecureMessaging/Widgets","version":"1.0.0","title":"Unread Threads","description":"Active secure messaging threads with unread client replies and recent message previews.","type":"widget","driverClass":"SecureMessagingUnreadThreadsWidget","defaultColSpan":6,"supportedSurfaces":["home","dashboard","desktop-widget"]}'
) ON CONFLICT ("ID") DO UPDATE SET
    "ApplicationID" = EXCLUDED."ApplicationID",
    "Name" = EXCLUDED."Name",
    "Namespace" = EXCLUDED."Namespace",
    "Version" = EXCLUDED."Version",
    "Title" = EXCLUDED."Title",
    "Description" = EXCLUDED."Description",
    "Type" = EXCLUDED."Type",
    "Status" = EXCLUDED."Status",
    "ApprovalStatus" = EXCLUDED."ApprovalStatus",
    "ExecutionMode" = EXCLUDED."ExecutionMode",
    "DriverClass" = EXCLUDED."DriverClass",
    "Icon" = EXCLUDED."Icon",
    "Category" = EXCLUDED."Category",
    "SupportedSurfaces" = EXCLUDED."SupportedSurfaces",
    "Specification" = EXCLUDED."Specification";

-- Upsert Component 'SecureMessagingActionQueueWidget'
INSERT INTO "${mjSchema}"."Component" (
    "ID", "ApplicationID", "Name", "Namespace", "Version", "Title", "Description",
    "Type", "Status", "ApprovalStatus", "ExecutionMode", "DriverClass", "Icon",
    "Category", "SupportedSurfaces", "Specification"
) VALUES (
    'D5B6956C-F923-43EA-AF2F-F36ADF111AE0', '1D153638-D221-4BED-B1DD-942F40EDAC83', 'SecureMessagingActionQueueWidget', 'SecureMessaging/Widgets', '1.0.0', 'Action Queue', 'Pending file requests and e-signature requests awaiting external completion or review.',
    'Widget', 'Published', 'Approved', 'Compiled', 'SecureMessagingActionQueueWidget', 'fa-solid fa-shield-halved',
    'Secure Messaging', 'home,dashboard,mobile,tray', '{"name":"SecureMessagingActionQueueWidget","namespace":"SecureMessaging/Widgets","version":"1.0.0","title":"Action Queue","description":"Pending file requests and e-signature requests awaiting external completion or review.","type":"widget","driverClass":"SecureMessagingActionQueueWidget","defaultColSpan":6,"supportedSurfaces":["home","dashboard","mobile","tray"]}'
) ON CONFLICT ("ID") DO UPDATE SET
    "ApplicationID" = EXCLUDED."ApplicationID",
    "Name" = EXCLUDED."Name",
    "Namespace" = EXCLUDED."Namespace",
    "Version" = EXCLUDED."Version",
    "Title" = EXCLUDED."Title",
    "Description" = EXCLUDED."Description",
    "Type" = EXCLUDED."Type",
    "Status" = EXCLUDED."Status",
    "ApprovalStatus" = EXCLUDED."ApprovalStatus",
    "ExecutionMode" = EXCLUDED."ExecutionMode",
    "DriverClass" = EXCLUDED."DriverClass",
    "Icon" = EXCLUDED."Icon",
    "Category" = EXCLUDED."Category",
    "SupportedSurfaces" = EXCLUDED."SupportedSurfaces",
    "Specification" = EXCLUDED."Specification";

-- 2. Disable schema application '__mj_BizAppsSecureMessaging' (case-insensitive)
UPDATE "${mjSchema}"."Application"
SET "Status" = 'Disabled',
    "DefaultForNewUser" = FALSE
WHERE lower("Name") = '__mj_bizappssecuremessaging';

-- 3. Upsert Chief of Staff AI Skill 'Secure Messaging' and links
DO $mj$
DECLARE
    v_system_user_id UUID;
    v_cos_agent_id UUID;
    v_action_id UUID;
BEGIN
    SELECT "ID" INTO v_system_user_id FROM "${mjSchema}"."User" WHERE "Name" = 'System' LIMIT 1;
    IF v_system_user_id IS NOT NULL THEN
        INSERT INTO "${mjSchema}"."AISkill" (
            "ID", "Name", "Description", "Instructions", "Status", "ActivationMode", "Category", "IconClass", "CreatedByUserID"
        ) VALUES (
            'B3180276-F544-4707-A97E-00AA9B003588', 'Secure Messaging', 'Inspect confidential client threads, messages, file requests, and portal sessions, start or promote secure threads, send outbound secure messages, and issue single-use portal magic links. Installed by the MJ Secure Messaging app.', '# MJ Secure Messaging Skill

The **MJ Secure Messaging** Open App (`__mj_BizAppsSecureMessaging`) is installed in this MemberJunction environment. Use this skill whenever the user asks about confidential client threads, unread secure messages, pending client file requests, portal session status, switching an email/SMS conversation to a secure channel, sending a secure message, or issuing a single-use portal magic link.

## 1. Access Control, Confidentiality & RLS

- **Never run raw SQL.** Always read via `RunView` with the calling user''s `ContextUser` or invoke the strongly typed actions bound to this skill.
- **Row-Level Security (RLS) scopes every thread, message, file, and request to the caller.** Each user''s personal Chief of Staff only sees threads, messages, file requests, and artifacts authorized for that user''s `ContextUser` (such as threads owned by or shared with that advisor/staff member). Never infer or reference threads belonging to another user.
- **Confirm before external communication.** Always get explicit user confirmation before invoking `Start Secure Thread`, `Send Secure Message`, `Promote Thread`, or `Issue Portal Magic Link` — these actions affect live external contacts.
- **Never expose secrets or token hashes.** Never display `Portal Sessions.TokenHash` or `Portal Magic Links.TokenHash`. When `Start Secure Thread`, `Promote Thread`, or `Issue Portal Magic Link` returns a single-use `MagicLinkToken`, instruct the user to deliver `?ml=<token>` out-of-band and note that the token is single-use and short-lived (15-minute TTL).

## 2. Core Entities & Lifecycles

- **`MJ_BizApps_SecureMessaging: Secure Threads`**: Subject-lined confidential conversations between staff and an external contact (`ContactID` -> `MJ_BizApps_Common: People`).
  - Key fields: `ContactID`, `Subject`, `Status` (`''Active'' | ''Archived'' | ''Closed''`), `SourceChannel`, `CreatedByUserID`, `LastMessageAt`, `IsDeleted`.
  - Always exclude soft-deleted threads (`IsDeleted = 0`) when listing inbox items.
- **`MJ_BizApps_SecureMessaging: Secure Messages`**: Individual inbound and outbound messages inside a thread.
  - Key fields: `PortalSessionID`, `ThreadID`, `PersonID`, `Direction` (`''Inbound'' | ''Outbound''`), `Sender`, `Recipient`, `Subject`, `Content`, `IsSecure`, `Status` (`''New'' | ''Read'' | ''Replied'' | ''Sent'' | ''Failed''`), `ReceivedAt`, `IsStarred`, `IsImported`, `SourceChannel`.
  - Note: Promoted history rows have `IsImported = 1` and `Status = ''Read''`; unread inbound client replies have `Direction = ''Inbound''` and `Status = ''New''`.
- **`MJ_BizApps_SecureMessaging: File Requests`**: Document/upload checklists requested from an external contact within a thread.
  - Key fields: `PortalSessionID`, `ThreadID`, `Title`, `Instructions`, `Status` (`''Pending'' | ''Fulfilled'' | ''Cancelled'' | ''Expired''`), `RequestedByUserID`, `DueAt`, `FulfilledAt`.
- **`MJ_BizApps_SecureMessaging: Message Files`**: Files attached to secure messages or uploaded to fulfill file requests (`SecureMessageID`, `ThreadID`, `ArtifactID`, `FileID`, `Filename`, `ContentType`, `Size`).
- **`MJ_BizApps_SecureMessaging: Portal Sessions`**: Active passwordless portal sessions per external contact (`ContactID`, `Status`: `''Active'' | ''Expired'' | ''Revoked''`, `ExpiresAt`, `LastAccessedAt`).
- **`MJ_BizApps_SecureMessaging: Portal Magic Links`**: Single-use entry links bound to a portal session (`PortalSessionID`, `Status`: `''Pending'' | ''Used'' | ''Expired''`, `ExpiresAt`, `UsedAt`, `DeepLinkThreadID`).

## 3. Typed Action Playbook

1. **Start a brand-new secure conversation**: Call `Start Secure Thread` (`ContactEmail`, `FirstMessage`, optional `ContactName`). Finds or creates the contact `Person`, creates a thread + portal session + single-use magic link, posts the opening outbound message, and returns `ThreadID`, `MessageID`, and `MagicLinkToken`.
2. **Reply inside an existing secure thread**: Call `Send Secure Message` (`ThreadID`, `Content`, optional `Subject`). Persists an outbound message as `params.ContextUser`, updates `Secure Threads.LastMessageAt`, and returns `MessageID`.
3. **Move an insecure email/SMS thread to the secure portal**: Call `Promote Thread` (`ContactEmail`, `SourceChannel`, `MessagesJSON`, optional `ContactName`). One-way import: copies prior messages into the new secure thread flagged `IsImported = true` without ever writing secure replies back to the insecure channel.
4. **Re-issue portal access for a contact**: Call `Issue Portal Magic Link` (`SessionID`). Generates and hashes a fresh single-use 15-minute magic link token server-side and returns `MagicLinkToken`.

## 4. Common Chief of Staff Workflows

- **"Do I have unread secure messages from clients?"** Query `MJ_BizApps_SecureMessaging: Secure Messages` via `RunView` where `Direction = ''Inbound'' AND Status = ''New''` ordered by `ReceivedAt DESC`, joined conceptually to `Secure Threads` (`IsDeleted = 0`) for subjects.
- **"Which client file requests are pending or overdue?"** Query `MJ_BizApps_SecureMessaging: File Requests` where `Status = ''Pending''` ordered by `DueAt ASC`, highlighting overdue items (`DueAt < now`).
- **"Move this client email thread to a secure channel."** Confirm with the user, assemble the prior messages chronologically as `MessagesJSON`, and call `Promote Thread`.
- **"Send a fresh magic link to Contact X."** Find the contact''s active row in `MJ_BizApps_SecureMessaging: Portal Sessions` (`Status = ''Active''`) via `RunView`, confirm with the user, and call `Issue Portal Magic Link`.',
            'Active', 'Auto', 'Communication', 'fa-solid fa-shield-halved', v_system_user_id
        ) ON CONFLICT ("ID") DO UPDATE SET
            "Name" = EXCLUDED."Name",
            "Description" = EXCLUDED."Description",
            "Instructions" = EXCLUDED."Instructions",
            "Status" = EXCLUDED."Status",
            "ActivationMode" = EXCLUDED."ActivationMode",
            "Category" = EXCLUDED."Category",
            "IconClass" = EXCLUDED."IconClass";

        SELECT "ID" INTO v_cos_agent_id FROM "${mjSchema}"."AIAgent" WHERE "Name" = 'Chief of Staff' LIMIT 1;
        IF v_cos_agent_id IS NOT NULL THEN
            IF EXISTS (SELECT 1 FROM "${mjSchema}"."AIAgentSkill" WHERE "ID" = '8AADB107-B049-454A-85AA-A57A88D77280' OR ("AgentID" = v_cos_agent_id AND "SkillID" = 'B3180276-F544-4707-A97E-00AA9B003588')) THEN
                UPDATE "${mjSchema}"."AIAgentSkill"
                SET "Status" = 'Active'
                WHERE "ID" = '8AADB107-B049-454A-85AA-A57A88D77280' OR ("AgentID" = v_cos_agent_id AND "SkillID" = 'B3180276-F544-4707-A97E-00AA9B003588');
            ELSE
                INSERT INTO "${mjSchema}"."AIAgentSkill" ("ID", "AgentID", "SkillID", "Status")
                VALUES ('8AADB107-B049-454A-85AA-A57A88D77280', v_cos_agent_id, 'B3180276-F544-4707-A97E-00AA9B003588', 'Active');
            END IF;
        END IF;

        SELECT "ID" INTO v_action_id FROM "${mjSchema}"."Action" WHERE "Name" = 'Start Secure Thread' LIMIT 1;
        IF v_action_id IS NOT NULL THEN
            IF EXISTS (SELECT 1 FROM "${mjSchema}"."AISkillAction" WHERE "ID" = 'EB971798-E76F-41C8-9A27-C05E1AA8A2D2' OR ("SkillID" = 'B3180276-F544-4707-A97E-00AA9B003588' AND "ActionID" = v_action_id)) THEN
                UPDATE "${mjSchema}"."AISkillAction"
                SET "Role" = 'Tool', "ExposeToModel" = TRUE
                WHERE "ID" = 'EB971798-E76F-41C8-9A27-C05E1AA8A2D2' OR ("SkillID" = 'B3180276-F544-4707-A97E-00AA9B003588' AND "ActionID" = v_action_id);
            ELSE
                INSERT INTO "${mjSchema}"."AISkillAction" ("ID", "SkillID", "ActionID", "Role", "ExposeToModel")
                VALUES ('EB971798-E76F-41C8-9A27-C05E1AA8A2D2', 'B3180276-F544-4707-A97E-00AA9B003588', v_action_id, 'Tool', TRUE);
            END IF;
        END IF;

        SELECT "ID" INTO v_action_id FROM "${mjSchema}"."Action" WHERE "Name" = 'Send Secure Message' LIMIT 1;
        IF v_action_id IS NOT NULL THEN
            IF EXISTS (SELECT 1 FROM "${mjSchema}"."AISkillAction" WHERE "ID" = '990CDB89-04A8-433B-8B57-33875FC7C5FB' OR ("SkillID" = 'B3180276-F544-4707-A97E-00AA9B003588' AND "ActionID" = v_action_id)) THEN
                UPDATE "${mjSchema}"."AISkillAction"
                SET "Role" = 'Tool', "ExposeToModel" = TRUE
                WHERE "ID" = '990CDB89-04A8-433B-8B57-33875FC7C5FB' OR ("SkillID" = 'B3180276-F544-4707-A97E-00AA9B003588' AND "ActionID" = v_action_id);
            ELSE
                INSERT INTO "${mjSchema}"."AISkillAction" ("ID", "SkillID", "ActionID", "Role", "ExposeToModel")
                VALUES ('990CDB89-04A8-433B-8B57-33875FC7C5FB', 'B3180276-F544-4707-A97E-00AA9B003588', v_action_id, 'Tool', TRUE);
            END IF;
        END IF;

        SELECT "ID" INTO v_action_id FROM "${mjSchema}"."Action" WHERE "Name" = 'Promote Thread' LIMIT 1;
        IF v_action_id IS NOT NULL THEN
            IF EXISTS (SELECT 1 FROM "${mjSchema}"."AISkillAction" WHERE "ID" = '85AE3801-8E3E-483B-AE24-C2D35F5176EA' OR ("SkillID" = 'B3180276-F544-4707-A97E-00AA9B003588' AND "ActionID" = v_action_id)) THEN
                UPDATE "${mjSchema}"."AISkillAction"
                SET "Role" = 'Tool', "ExposeToModel" = TRUE
                WHERE "ID" = '85AE3801-8E3E-483B-AE24-C2D35F5176EA' OR ("SkillID" = 'B3180276-F544-4707-A97E-00AA9B003588' AND "ActionID" = v_action_id);
            ELSE
                INSERT INTO "${mjSchema}"."AISkillAction" ("ID", "SkillID", "ActionID", "Role", "ExposeToModel")
                VALUES ('85AE3801-8E3E-483B-AE24-C2D35F5176EA', 'B3180276-F544-4707-A97E-00AA9B003588', v_action_id, 'Tool', TRUE);
            END IF;
        END IF;

        SELECT "ID" INTO v_action_id FROM "${mjSchema}"."Action" WHERE "Name" = 'Issue Portal Magic Link' LIMIT 1;
        IF v_action_id IS NOT NULL THEN
            IF EXISTS (SELECT 1 FROM "${mjSchema}"."AISkillAction" WHERE "ID" = '60E7B5A9-D606-4A0E-849C-690342D3A17E' OR ("SkillID" = 'B3180276-F544-4707-A97E-00AA9B003588' AND "ActionID" = v_action_id)) THEN
                UPDATE "${mjSchema}"."AISkillAction"
                SET "Role" = 'Tool', "ExposeToModel" = TRUE
                WHERE "ID" = '60E7B5A9-D606-4A0E-849C-690342D3A17E' OR ("SkillID" = 'B3180276-F544-4707-A97E-00AA9B003588' AND "ActionID" = v_action_id);
            ELSE
                INSERT INTO "${mjSchema}"."AISkillAction" ("ID", "SkillID", "ActionID", "Role", "ExposeToModel")
                VALUES ('60E7B5A9-D606-4A0E-849C-690342D3A17E', 'B3180276-F544-4707-A97E-00AA9B003588', v_action_id, 'Tool', TRUE);
            END IF;
        END IF;

        SELECT "ID" INTO v_action_id FROM "${mjSchema}"."Action" WHERE "Name" = 'Get Records' LIMIT 1;
        IF v_action_id IS NOT NULL THEN
            IF EXISTS (SELECT 1 FROM "${mjSchema}"."AISkillAction" WHERE "ID" = 'B3180276-F544-4707-A97E-00AA9B003601' OR ("SkillID" = 'B3180276-F544-4707-A97E-00AA9B003588' AND "ActionID" = v_action_id)) THEN
                UPDATE "${mjSchema}"."AISkillAction"
                SET "Role" = 'Tool', "ExposeToModel" = TRUE
                WHERE "ID" = 'B3180276-F544-4707-A97E-00AA9B003601' OR ("SkillID" = 'B3180276-F544-4707-A97E-00AA9B003588' AND "ActionID" = v_action_id);
            ELSE
                INSERT INTO "${mjSchema}"."AISkillAction" ("ID", "SkillID", "ActionID", "Role", "ExposeToModel")
                VALUES ('B3180276-F544-4707-A97E-00AA9B003601', 'B3180276-F544-4707-A97E-00AA9B003588', v_action_id, 'Tool', TRUE);
            END IF;
        END IF;

        SELECT "ID" INTO v_action_id FROM "${mjSchema}"."Action" WHERE "Name" = 'Get Record' LIMIT 1;
        IF v_action_id IS NOT NULL THEN
            IF EXISTS (SELECT 1 FROM "${mjSchema}"."AISkillAction" WHERE "ID" = 'B3180276-F544-4707-A97E-00AA9B003602' OR ("SkillID" = 'B3180276-F544-4707-A97E-00AA9B003588' AND "ActionID" = v_action_id)) THEN
                UPDATE "${mjSchema}"."AISkillAction"
                SET "Role" = 'Tool', "ExposeToModel" = TRUE
                WHERE "ID" = 'B3180276-F544-4707-A97E-00AA9B003602' OR ("SkillID" = 'B3180276-F544-4707-A97E-00AA9B003588' AND "ActionID" = v_action_id);
            ELSE
                INSERT INTO "${mjSchema}"."AISkillAction" ("ID", "SkillID", "ActionID", "Role", "ExposeToModel")
                VALUES ('B3180276-F544-4707-A97E-00AA9B003602', 'B3180276-F544-4707-A97E-00AA9B003588', v_action_id, 'Tool', TRUE);
            END IF;
        END IF;
    END IF;
END $mj$;
