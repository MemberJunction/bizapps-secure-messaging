-- =============================================================================================
-- MJ Secure Messaging v7.0.x -- Metadata_Sync (MJ 6.3 / v7.0.0 release)
-- =============================================================================================
-- Ships all substantive metadata/ changes since v2.2.0 not already written by V202612081500:
--   1. Application 'Secure Messages' (DefaultForNewUser=0, DefaultSequence=440) +
--      Components 'SecureMessagingUnreadThreadsWidget' and 'SecureMessagingActionQueueWidget'.
--   2. Disable schema application '__mj_BizAppsSecureMessaging'.
--   3. Chief of Staff AI Skill 'Secure Messaging', AIAgentSkill link to Chief of Staff,
--      and 6 AISkillAction links.
--
-- Note: EntityAccessPolicy and RowLevelSecurityFilter rows (with PG PlatformVariants) and
-- UI-role EntityPermission.ReadRLSFilterID bindings are already shipped in
-- V202612081500__v2.2.x__RecordAccess_RLS.sql.
--
-- All statements are idempotent and safe to re-run.
-- =============================================================================================

-- 1. Update Application 'Secure Messages' defaults
UPDATE [${mjSchema}].[Application]
SET [DefaultForNewUser] = 0,
    [DefaultSequence] = 440
WHERE [ID] = '1D153638-D221-4BED-B1DD-942F40EDAC83';
GO

-- Upsert Component 'SecureMessagingUnreadThreadsWidget'
IF EXISTS (SELECT 1 FROM [${mjSchema}].[Component] WHERE [ID] = '947BCC6B-4AC3-404A-8314-EBA1CDAF80A8')
BEGIN
    UPDATE [${mjSchema}].[Component]
    SET [ApplicationID] = '1D153638-D221-4BED-B1DD-942F40EDAC83',
        [Name] = N'SecureMessagingUnreadThreadsWidget',
        [Namespace] = N'SecureMessaging/Widgets',
        [Version] = N'1.0.0',
        [Title] = N'Unread Threads',
        [Description] = N'Active secure messaging threads with unread client replies and recent message previews.',
        [Type] = N'Widget',
        [Status] = N'Published',
        [ApprovalStatus] = N'Approved',
        [ExecutionMode] = N'Compiled',
        [DriverClass] = N'SecureMessagingUnreadThreadsWidget',
        [Icon] = N'fa-solid fa-envelope-open-text',
        [Category] = N'Secure Messaging',
        [SupportedSurfaces] = N'home,dashboard,desktop-widget',
        [Specification] = N'{"name":"SecureMessagingUnreadThreadsWidget","namespace":"SecureMessaging/Widgets","version":"1.0.0","title":"Unread Threads","description":"Active secure messaging threads with unread client replies and recent message previews.","type":"widget","driverClass":"SecureMessagingUnreadThreadsWidget","defaultColSpan":6,"supportedSurfaces":["home","dashboard","desktop-widget"]}'
    WHERE [ID] = '947BCC6B-4AC3-404A-8314-EBA1CDAF80A8';
END
ELSE
BEGIN
    INSERT INTO [${mjSchema}].[Component] (
        [ID], [ApplicationID], [Name], [Namespace], [Version], [Title], [Description],
        [Type], [Status], [ApprovalStatus], [ExecutionMode], [DriverClass], [Icon],
        [Category], [SupportedSurfaces], [Specification]
    ) VALUES (
        '947BCC6B-4AC3-404A-8314-EBA1CDAF80A8', '1D153638-D221-4BED-B1DD-942F40EDAC83', N'SecureMessagingUnreadThreadsWidget', N'SecureMessaging/Widgets', N'1.0.0', N'Unread Threads', N'Active secure messaging threads with unread client replies and recent message previews.',
        N'Widget', N'Published', N'Approved', N'Compiled', N'SecureMessagingUnreadThreadsWidget', N'fa-solid fa-envelope-open-text',
        N'Secure Messaging', N'home,dashboard,desktop-widget', N'{"name":"SecureMessagingUnreadThreadsWidget","namespace":"SecureMessaging/Widgets","version":"1.0.0","title":"Unread Threads","description":"Active secure messaging threads with unread client replies and recent message previews.","type":"widget","driverClass":"SecureMessagingUnreadThreadsWidget","defaultColSpan":6,"supportedSurfaces":["home","dashboard","desktop-widget"]}'
    );
END
GO

-- Upsert Component 'SecureMessagingActionQueueWidget'
IF EXISTS (SELECT 1 FROM [${mjSchema}].[Component] WHERE [ID] = 'D5B6956C-F923-43EA-AF2F-F36ADF111AE0')
BEGIN
    UPDATE [${mjSchema}].[Component]
    SET [ApplicationID] = '1D153638-D221-4BED-B1DD-942F40EDAC83',
        [Name] = N'SecureMessagingActionQueueWidget',
        [Namespace] = N'SecureMessaging/Widgets',
        [Version] = N'1.0.0',
        [Title] = N'Action Queue',
        [Description] = N'Pending file requests and e-signature requests awaiting external completion or review.',
        [Type] = N'Widget',
        [Status] = N'Published',
        [ApprovalStatus] = N'Approved',
        [ExecutionMode] = N'Compiled',
        [DriverClass] = N'SecureMessagingActionQueueWidget',
        [Icon] = N'fa-solid fa-shield-halved',
        [Category] = N'Secure Messaging',
        [SupportedSurfaces] = N'home,dashboard,mobile,tray',
        [Specification] = N'{"name":"SecureMessagingActionQueueWidget","namespace":"SecureMessaging/Widgets","version":"1.0.0","title":"Action Queue","description":"Pending file requests and e-signature requests awaiting external completion or review.","type":"widget","driverClass":"SecureMessagingActionQueueWidget","defaultColSpan":6,"supportedSurfaces":["home","dashboard","mobile","tray"]}'
    WHERE [ID] = 'D5B6956C-F923-43EA-AF2F-F36ADF111AE0';
END
ELSE
BEGIN
    INSERT INTO [${mjSchema}].[Component] (
        [ID], [ApplicationID], [Name], [Namespace], [Version], [Title], [Description],
        [Type], [Status], [ApprovalStatus], [ExecutionMode], [DriverClass], [Icon],
        [Category], [SupportedSurfaces], [Specification]
    ) VALUES (
        'D5B6956C-F923-43EA-AF2F-F36ADF111AE0', '1D153638-D221-4BED-B1DD-942F40EDAC83', N'SecureMessagingActionQueueWidget', N'SecureMessaging/Widgets', N'1.0.0', N'Action Queue', N'Pending file requests and e-signature requests awaiting external completion or review.',
        N'Widget', N'Published', N'Approved', N'Compiled', N'SecureMessagingActionQueueWidget', N'fa-solid fa-shield-halved',
        N'Secure Messaging', N'home,dashboard,mobile,tray', N'{"name":"SecureMessagingActionQueueWidget","namespace":"SecureMessaging/Widgets","version":"1.0.0","title":"Action Queue","description":"Pending file requests and e-signature requests awaiting external completion or review.","type":"widget","driverClass":"SecureMessagingActionQueueWidget","defaultColSpan":6,"supportedSurfaces":["home","dashboard","mobile","tray"]}'
    );
END
GO

-- 2. Disable schema application '__mj_BizAppsSecureMessaging'
UPDATE [${mjSchema}].[Application]
SET [Status] = N'Disabled',
    [DefaultForNewUser] = 0
WHERE [Name] = N'__mj_BizAppsSecureMessaging';
GO

-- 3. Upsert Chief of Staff AI Skill 'Secure Messaging' and links
DECLARE @SystemUserID UNIQUEIDENTIFIER = (SELECT TOP 1 [ID] FROM [${mjSchema}].[User] WHERE [Name] = N'System');
IF @SystemUserID IS NOT NULL
BEGIN
    IF EXISTS (SELECT 1 FROM [${mjSchema}].[AISkill] WHERE [ID] = 'B3180276-F544-4707-A97E-00AA9B003588')
    BEGIN
        UPDATE [${mjSchema}].[AISkill]
        SET [Name] = N'Secure Messaging',
            [Description] = N'Inspect confidential client threads, messages, file requests, and portal sessions, start or promote secure threads, send outbound secure messages, and issue single-use portal magic links. Installed by the MJ Secure Messaging app.',
            [Instructions] = N'# MJ Secure Messaging Skill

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
            [Status] = N'Active',
            [ActivationMode] = N'Auto',
            [Category] = N'Communication',
            [IconClass] = N'fa-solid fa-shield-halved'
        WHERE [ID] = 'B3180276-F544-4707-A97E-00AA9B003588';
    END
    ELSE
    BEGIN
        INSERT INTO [${mjSchema}].[AISkill] (
            [ID], [Name], [Description], [Instructions], [Status], [ActivationMode], [Category], [IconClass], [CreatedByUserID]
        ) VALUES (
            'B3180276-F544-4707-A97E-00AA9B003588',
            N'Secure Messaging',
            N'Inspect confidential client threads, messages, file requests, and portal sessions, start or promote secure threads, send outbound secure messages, and issue single-use portal magic links. Installed by the MJ Secure Messaging app.',
            N'# MJ Secure Messaging Skill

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
            N'Active',
            N'Auto',
            N'Communication',
            N'fa-solid fa-shield-halved',
            @SystemUserID
        );
    END

    DECLARE @CosAgentID UNIQUEIDENTIFIER = (SELECT TOP 1 [ID] FROM [${mjSchema}].[AIAgent] WHERE [Name] = N'Chief of Staff');
    IF @CosAgentID IS NOT NULL
    BEGIN
        IF EXISTS (SELECT 1 FROM [${mjSchema}].[AIAgentSkill] WHERE [ID] = '8AADB107-B049-454A-85AA-A57A88D77280' OR ([AgentID] = @CosAgentID AND [SkillID] = 'B3180276-F544-4707-A97E-00AA9B003588'))
            UPDATE [${mjSchema}].[AIAgentSkill]
            SET [Status] = N'Active'
            WHERE [ID] = '8AADB107-B049-454A-85AA-A57A88D77280' OR ([AgentID] = @CosAgentID AND [SkillID] = 'B3180276-F544-4707-A97E-00AA9B003588');
        ELSE
            INSERT INTO [${mjSchema}].[AIAgentSkill] ([ID], [AgentID], [SkillID], [Status])
            VALUES ('8AADB107-B049-454A-85AA-A57A88D77280', @CosAgentID, 'B3180276-F544-4707-A97E-00AA9B003588', N'Active');
    END

    DECLARE @SkillActionID UNIQUEIDENTIFIER;

    SET @SkillActionID = (SELECT TOP 1 [ID] FROM [${mjSchema}].[Action] WHERE [Name] = N'Start Secure Thread');
    IF @SkillActionID IS NOT NULL
    BEGIN
        IF EXISTS (SELECT 1 FROM [${mjSchema}].[AISkillAction] WHERE [ID] = 'EB971798-E76F-41C8-9A27-C05E1AA8A2D2' OR ([SkillID] = 'B3180276-F544-4707-A97E-00AA9B003588' AND [ActionID] = @SkillActionID))
            UPDATE [${mjSchema}].[AISkillAction]
            SET [Role] = N'Tool', [ExposeToModel] = 1
            WHERE [ID] = 'EB971798-E76F-41C8-9A27-C05E1AA8A2D2' OR ([SkillID] = 'B3180276-F544-4707-A97E-00AA9B003588' AND [ActionID] = @SkillActionID);
        ELSE
            INSERT INTO [${mjSchema}].[AISkillAction] ([ID], [SkillID], [ActionID], [Role], [ExposeToModel])
            VALUES ('EB971798-E76F-41C8-9A27-C05E1AA8A2D2', 'B3180276-F544-4707-A97E-00AA9B003588', @SkillActionID, N'Tool', 1);
    END

    SET @SkillActionID = (SELECT TOP 1 [ID] FROM [${mjSchema}].[Action] WHERE [Name] = N'Send Secure Message');
    IF @SkillActionID IS NOT NULL
    BEGIN
        IF EXISTS (SELECT 1 FROM [${mjSchema}].[AISkillAction] WHERE [ID] = '990CDB89-04A8-433B-8B57-33875FC7C5FB' OR ([SkillID] = 'B3180276-F544-4707-A97E-00AA9B003588' AND [ActionID] = @SkillActionID))
            UPDATE [${mjSchema}].[AISkillAction]
            SET [Role] = N'Tool', [ExposeToModel] = 1
            WHERE [ID] = '990CDB89-04A8-433B-8B57-33875FC7C5FB' OR ([SkillID] = 'B3180276-F544-4707-A97E-00AA9B003588' AND [ActionID] = @SkillActionID);
        ELSE
            INSERT INTO [${mjSchema}].[AISkillAction] ([ID], [SkillID], [ActionID], [Role], [ExposeToModel])
            VALUES ('990CDB89-04A8-433B-8B57-33875FC7C5FB', 'B3180276-F544-4707-A97E-00AA9B003588', @SkillActionID, N'Tool', 1);
    END

    SET @SkillActionID = (SELECT TOP 1 [ID] FROM [${mjSchema}].[Action] WHERE [Name] = N'Promote Thread');
    IF @SkillActionID IS NOT NULL
    BEGIN
        IF EXISTS (SELECT 1 FROM [${mjSchema}].[AISkillAction] WHERE [ID] = '85AE3801-8E3E-483B-AE24-C2D35F5176EA' OR ([SkillID] = 'B3180276-F544-4707-A97E-00AA9B003588' AND [ActionID] = @SkillActionID))
            UPDATE [${mjSchema}].[AISkillAction]
            SET [Role] = N'Tool', [ExposeToModel] = 1
            WHERE [ID] = '85AE3801-8E3E-483B-AE24-C2D35F5176EA' OR ([SkillID] = 'B3180276-F544-4707-A97E-00AA9B003588' AND [ActionID] = @SkillActionID);
        ELSE
            INSERT INTO [${mjSchema}].[AISkillAction] ([ID], [SkillID], [ActionID], [Role], [ExposeToModel])
            VALUES ('85AE3801-8E3E-483B-AE24-C2D35F5176EA', 'B3180276-F544-4707-A97E-00AA9B003588', @SkillActionID, N'Tool', 1);
    END

    SET @SkillActionID = (SELECT TOP 1 [ID] FROM [${mjSchema}].[Action] WHERE [Name] = N'Issue Portal Magic Link');
    IF @SkillActionID IS NOT NULL
    BEGIN
        IF EXISTS (SELECT 1 FROM [${mjSchema}].[AISkillAction] WHERE [ID] = '60E7B5A9-D606-4A0E-849C-690342D3A17E' OR ([SkillID] = 'B3180276-F544-4707-A97E-00AA9B003588' AND [ActionID] = @SkillActionID))
            UPDATE [${mjSchema}].[AISkillAction]
            SET [Role] = N'Tool', [ExposeToModel] = 1
            WHERE [ID] = '60E7B5A9-D606-4A0E-849C-690342D3A17E' OR ([SkillID] = 'B3180276-F544-4707-A97E-00AA9B003588' AND [ActionID] = @SkillActionID);
        ELSE
            INSERT INTO [${mjSchema}].[AISkillAction] ([ID], [SkillID], [ActionID], [Role], [ExposeToModel])
            VALUES ('60E7B5A9-D606-4A0E-849C-690342D3A17E', 'B3180276-F544-4707-A97E-00AA9B003588', @SkillActionID, N'Tool', 1);
    END

    SET @SkillActionID = (SELECT TOP 1 [ID] FROM [${mjSchema}].[Action] WHERE [Name] = N'Get Records');
    IF @SkillActionID IS NOT NULL
    BEGIN
        IF EXISTS (SELECT 1 FROM [${mjSchema}].[AISkillAction] WHERE [ID] = 'B3180276-F544-4707-A97E-00AA9B003601' OR ([SkillID] = 'B3180276-F544-4707-A97E-00AA9B003588' AND [ActionID] = @SkillActionID))
            UPDATE [${mjSchema}].[AISkillAction]
            SET [Role] = N'Tool', [ExposeToModel] = 1
            WHERE [ID] = 'B3180276-F544-4707-A97E-00AA9B003601' OR ([SkillID] = 'B3180276-F544-4707-A97E-00AA9B003588' AND [ActionID] = @SkillActionID);
        ELSE
            INSERT INTO [${mjSchema}].[AISkillAction] ([ID], [SkillID], [ActionID], [Role], [ExposeToModel])
            VALUES ('B3180276-F544-4707-A97E-00AA9B003601', 'B3180276-F544-4707-A97E-00AA9B003588', @SkillActionID, N'Tool', 1);
    END

    SET @SkillActionID = (SELECT TOP 1 [ID] FROM [${mjSchema}].[Action] WHERE [Name] = N'Get Record');
    IF @SkillActionID IS NOT NULL
    BEGIN
        IF EXISTS (SELECT 1 FROM [${mjSchema}].[AISkillAction] WHERE [ID] = 'B3180276-F544-4707-A97E-00AA9B003602' OR ([SkillID] = 'B3180276-F544-4707-A97E-00AA9B003588' AND [ActionID] = @SkillActionID))
            UPDATE [${mjSchema}].[AISkillAction]
            SET [Role] = N'Tool', [ExposeToModel] = 1
            WHERE [ID] = 'B3180276-F544-4707-A97E-00AA9B003602' OR ([SkillID] = 'B3180276-F544-4707-A97E-00AA9B003588' AND [ActionID] = @SkillActionID);
        ELSE
            INSERT INTO [${mjSchema}].[AISkillAction] ([ID], [SkillID], [ActionID], [Role], [ExposeToModel])
            VALUES ('B3180276-F544-4707-A97E-00AA9B003602', 'B3180276-F544-4707-A97E-00AA9B003588', @SkillActionID, N'Tool', 1);
    END
END
GO
