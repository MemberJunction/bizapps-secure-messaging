-- =============================================================================

-- Record Access & Hierarchy RLS Framework — Slice 7B (bizapps-secure-messaging) [PostgreSQL]

-- =============================================================================

-- Dual-DB PostgreSQL parity migration matching migrations/V202612081500__v2.2.x__RecordAccess_RLS.sql

-- =============================================================================


-- 2. Declarative EntityAccessPolicy metadata

INSERT INTO "${mjSchema}"."EntityAccessPolicy" (
    "ID", "EntityID", "Name", "Description", "PolicyKind", "SourceEntityID",
    "TargetRecordField", "PrincipalSourceType", "PrincipalIDField",
    "VisibilityField", "VisibilityTierMapJSON", "DefaultMaxVisibilityTier",
    "InheritUpHierarchy", "PropagatesToLinked", "CanRead", "CanUpdate", "CanDelete", "CanShare",
    "ParentEntityField", "ConditionRulesJSON", "IsActive", "Sequence"
) VALUES (
    '4870D9C4-878A-49CD-BA76-456B9581784D'::uuid, '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid, 'SecureThreads: Creator User Participant', 'Strict participant-only Tier-0 grant for the staff creator of an active (non-deleted) SecureThread; zero reporting-chain leak.', 'Owner', '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid,
    'ID', 'User', 'CreatedByUserID',
    NULL, NULL, 0,
    FALSE, TRUE, TRUE, TRUE, FALSE, FALSE,
    NULL, '[{"Field":"IsDeleted","Op":"=","Values":[false]}]', TRUE, 10
)
ON CONFLICT ("EntityID", "Name") DO UPDATE SET
    "Description" = EXCLUDED."Description",
    "PolicyKind" = EXCLUDED."PolicyKind",
    "SourceEntityID" = EXCLUDED."SourceEntityID",
    "TargetRecordField" = EXCLUDED."TargetRecordField",
    "PrincipalSourceType" = EXCLUDED."PrincipalSourceType",
    "PrincipalIDField" = EXCLUDED."PrincipalIDField",
    "VisibilityField" = EXCLUDED."VisibilityField",
    "VisibilityTierMapJSON" = EXCLUDED."VisibilityTierMapJSON",
    "DefaultMaxVisibilityTier" = EXCLUDED."DefaultMaxVisibilityTier",
    "InheritUpHierarchy" = EXCLUDED."InheritUpHierarchy",
    "PropagatesToLinked" = EXCLUDED."PropagatesToLinked",
    "CanRead" = EXCLUDED."CanRead",
    "CanUpdate" = EXCLUDED."CanUpdate",
    "CanDelete" = EXCLUDED."CanDelete",
    "CanShare" = EXCLUDED."CanShare",
    "ParentEntityField" = EXCLUDED."ParentEntityField",
    "ConditionRulesJSON" = EXCLUDED."ConditionRulesJSON",
    "IsActive" = EXCLUDED."IsActive",
    "Sequence" = EXCLUDED."Sequence";

INSERT INTO "${mjSchema}"."EntityAccessPolicy" (
    "ID", "EntityID", "Name", "Description", "PolicyKind", "SourceEntityID",
    "TargetRecordField", "PrincipalSourceType", "PrincipalIDField",
    "VisibilityField", "VisibilityTierMapJSON", "DefaultMaxVisibilityTier",
    "InheritUpHierarchy", "PropagatesToLinked", "CanRead", "CanUpdate", "CanDelete", "CanShare",
    "ParentEntityField", "ConditionRulesJSON", "IsActive", "Sequence"
) VALUES (
    '64C88183-47B0-454F-82B6-46F0D24D5CD9'::uuid, '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid, 'SecureThreads: Contact Person Participant', 'Strict participant-only Tier-0 grant for the external ContactID (Person) of an active (non-deleted) SecureThread.', 'Owner', '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid,
    'ID', 'Person', 'ContactID',
    NULL, NULL, 0,
    FALSE, TRUE, TRUE, TRUE, FALSE, FALSE,
    NULL, '[{"Field":"IsDeleted","Op":"=","Values":[false]}]', TRUE, 20
)
ON CONFLICT ("EntityID", "Name") DO UPDATE SET
    "Description" = EXCLUDED."Description",
    "PolicyKind" = EXCLUDED."PolicyKind",
    "SourceEntityID" = EXCLUDED."SourceEntityID",
    "TargetRecordField" = EXCLUDED."TargetRecordField",
    "PrincipalSourceType" = EXCLUDED."PrincipalSourceType",
    "PrincipalIDField" = EXCLUDED."PrincipalIDField",
    "VisibilityField" = EXCLUDED."VisibilityField",
    "VisibilityTierMapJSON" = EXCLUDED."VisibilityTierMapJSON",
    "DefaultMaxVisibilityTier" = EXCLUDED."DefaultMaxVisibilityTier",
    "InheritUpHierarchy" = EXCLUDED."InheritUpHierarchy",
    "PropagatesToLinked" = EXCLUDED."PropagatesToLinked",
    "CanRead" = EXCLUDED."CanRead",
    "CanUpdate" = EXCLUDED."CanUpdate",
    "CanDelete" = EXCLUDED."CanDelete",
    "CanShare" = EXCLUDED."CanShare",
    "ParentEntityField" = EXCLUDED."ParentEntityField",
    "ConditionRulesJSON" = EXCLUDED."ConditionRulesJSON",
    "IsActive" = EXCLUDED."IsActive",
    "Sequence" = EXCLUDED."Sequence";

INSERT INTO "${mjSchema}"."EntityAccessPolicy" (
    "ID", "EntityID", "Name", "Description", "PolicyKind", "SourceEntityID",
    "TargetRecordField", "PrincipalSourceType", "PrincipalIDField",
    "VisibilityField", "VisibilityTierMapJSON", "DefaultMaxVisibilityTier",
    "InheritUpHierarchy", "PropagatesToLinked", "CanRead", "CanUpdate", "CanDelete", "CanShare",
    "ParentEntityField", "ConditionRulesJSON", "IsActive", "Sequence"
) VALUES (
    'DC8713B0-DE44-470E-8FF3-55F7209089DE'::uuid, '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid, 'SecureThreads: Message Sender Participant', 'TeamJoin projecting participating message authors (PersonID) as strict Tier-0 participants on their active (non-deleted) SecureThread.', 'TeamJoin', '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid,
    'ThreadID', 'Person', 'PersonID',
    NULL, NULL, 0,
    FALSE, TRUE, TRUE, TRUE, FALSE, FALSE,
    NULL, NULL, TRUE, 30
)
ON CONFLICT ("EntityID", "Name") DO UPDATE SET
    "Description" = EXCLUDED."Description",
    "PolicyKind" = EXCLUDED."PolicyKind",
    "SourceEntityID" = EXCLUDED."SourceEntityID",
    "TargetRecordField" = EXCLUDED."TargetRecordField",
    "PrincipalSourceType" = EXCLUDED."PrincipalSourceType",
    "PrincipalIDField" = EXCLUDED."PrincipalIDField",
    "VisibilityField" = EXCLUDED."VisibilityField",
    "VisibilityTierMapJSON" = EXCLUDED."VisibilityTierMapJSON",
    "DefaultMaxVisibilityTier" = EXCLUDED."DefaultMaxVisibilityTier",
    "InheritUpHierarchy" = EXCLUDED."InheritUpHierarchy",
    "PropagatesToLinked" = EXCLUDED."PropagatesToLinked",
    "CanRead" = EXCLUDED."CanRead",
    "CanUpdate" = EXCLUDED."CanUpdate",
    "CanDelete" = EXCLUDED."CanDelete",
    "CanShare" = EXCLUDED."CanShare",
    "ParentEntityField" = EXCLUDED."ParentEntityField",
    "ConditionRulesJSON" = EXCLUDED."ConditionRulesJSON",
    "IsActive" = EXCLUDED."IsActive",
    "Sequence" = EXCLUDED."Sequence";

INSERT INTO "${mjSchema}"."EntityAccessPolicy" (
    "ID", "EntityID", "Name", "Description", "PolicyKind", "SourceEntityID",
    "TargetRecordField", "PrincipalSourceType", "PrincipalIDField",
    "VisibilityField", "VisibilityTierMapJSON", "DefaultMaxVisibilityTier",
    "InheritUpHierarchy", "PropagatesToLinked", "CanRead", "CanUpdate", "CanDelete", "CanShare",
    "ParentEntityField", "ConditionRulesJSON", "IsActive", "Sequence"
) VALUES (
    '91073DFC-90B9-435E-9D53-A7CB9AF059B1'::uuid, '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid, 'SecureThreads: FileRequest Staff Participant', 'TeamJoin projecting staff users who issued a FileRequest as strict Tier-0 participants on their active (non-deleted) SecureThread.', 'TeamJoin', '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid,
    'ThreadID', 'User', 'RequestedByUserID',
    NULL, NULL, 0,
    FALSE, TRUE, TRUE, TRUE, FALSE, FALSE,
    NULL, NULL, TRUE, 40
)
ON CONFLICT ("EntityID", "Name") DO UPDATE SET
    "Description" = EXCLUDED."Description",
    "PolicyKind" = EXCLUDED."PolicyKind",
    "SourceEntityID" = EXCLUDED."SourceEntityID",
    "TargetRecordField" = EXCLUDED."TargetRecordField",
    "PrincipalSourceType" = EXCLUDED."PrincipalSourceType",
    "PrincipalIDField" = EXCLUDED."PrincipalIDField",
    "VisibilityField" = EXCLUDED."VisibilityField",
    "VisibilityTierMapJSON" = EXCLUDED."VisibilityTierMapJSON",
    "DefaultMaxVisibilityTier" = EXCLUDED."DefaultMaxVisibilityTier",
    "InheritUpHierarchy" = EXCLUDED."InheritUpHierarchy",
    "PropagatesToLinked" = EXCLUDED."PropagatesToLinked",
    "CanRead" = EXCLUDED."CanRead",
    "CanUpdate" = EXCLUDED."CanUpdate",
    "CanDelete" = EXCLUDED."CanDelete",
    "CanShare" = EXCLUDED."CanShare",
    "ParentEntityField" = EXCLUDED."ParentEntityField",
    "ConditionRulesJSON" = EXCLUDED."ConditionRulesJSON",
    "IsActive" = EXCLUDED."IsActive",
    "Sequence" = EXCLUDED."Sequence";

INSERT INTO "${mjSchema}"."EntityAccessPolicy" (
    "ID", "EntityID", "Name", "Description", "PolicyKind", "SourceEntityID",
    "TargetRecordField", "PrincipalSourceType", "PrincipalIDField",
    "VisibilityField", "VisibilityTierMapJSON", "DefaultMaxVisibilityTier",
    "InheritUpHierarchy", "PropagatesToLinked", "CanRead", "CanUpdate", "CanDelete", "CanShare",
    "ParentEntityField", "ConditionRulesJSON", "IsActive", "Sequence"
) VALUES (
    'F54E1E82-3652-4119-A2E6-5297EC01CEDA'::uuid, '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid, 'SecureMessages: Parent Thread Inherit', 'Strictly inherits participant access from the enclosing SecureThread via ThreadID.', 'ParentInherit', '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid,
    'ID', NULL, NULL,
    NULL, NULL, 0,
    FALSE, TRUE, TRUE, TRUE, FALSE, FALSE,
    'ThreadID', NULL, TRUE, 10
)
ON CONFLICT ("EntityID", "Name") DO UPDATE SET
    "Description" = EXCLUDED."Description",
    "PolicyKind" = EXCLUDED."PolicyKind",
    "SourceEntityID" = EXCLUDED."SourceEntityID",
    "TargetRecordField" = EXCLUDED."TargetRecordField",
    "PrincipalSourceType" = EXCLUDED."PrincipalSourceType",
    "PrincipalIDField" = EXCLUDED."PrincipalIDField",
    "VisibilityField" = EXCLUDED."VisibilityField",
    "VisibilityTierMapJSON" = EXCLUDED."VisibilityTierMapJSON",
    "DefaultMaxVisibilityTier" = EXCLUDED."DefaultMaxVisibilityTier",
    "InheritUpHierarchy" = EXCLUDED."InheritUpHierarchy",
    "PropagatesToLinked" = EXCLUDED."PropagatesToLinked",
    "CanRead" = EXCLUDED."CanRead",
    "CanUpdate" = EXCLUDED."CanUpdate",
    "CanDelete" = EXCLUDED."CanDelete",
    "CanShare" = EXCLUDED."CanShare",
    "ParentEntityField" = EXCLUDED."ParentEntityField",
    "ConditionRulesJSON" = EXCLUDED."ConditionRulesJSON",
    "IsActive" = EXCLUDED."IsActive",
    "Sequence" = EXCLUDED."Sequence";

INSERT INTO "${mjSchema}"."EntityAccessPolicy" (
    "ID", "EntityID", "Name", "Description", "PolicyKind", "SourceEntityID",
    "TargetRecordField", "PrincipalSourceType", "PrincipalIDField",
    "VisibilityField", "VisibilityTierMapJSON", "DefaultMaxVisibilityTier",
    "InheritUpHierarchy", "PropagatesToLinked", "CanRead", "CanUpdate", "CanDelete", "CanShare",
    "ParentEntityField", "ConditionRulesJSON", "IsActive", "Sequence"
) VALUES (
    '09436210-878B-4F45-9416-92D901E6E6F0'::uuid, '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid, 'SecureMessages: Author Person', 'Strict participant-only Tier-0 grant for the message author (PersonID).', 'Owner', '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid,
    'ID', 'Person', 'PersonID',
    NULL, NULL, 0,
    FALSE, TRUE, TRUE, FALSE, FALSE, FALSE,
    NULL, NULL, TRUE, 20
)
ON CONFLICT ("EntityID", "Name") DO UPDATE SET
    "Description" = EXCLUDED."Description",
    "PolicyKind" = EXCLUDED."PolicyKind",
    "SourceEntityID" = EXCLUDED."SourceEntityID",
    "TargetRecordField" = EXCLUDED."TargetRecordField",
    "PrincipalSourceType" = EXCLUDED."PrincipalSourceType",
    "PrincipalIDField" = EXCLUDED."PrincipalIDField",
    "VisibilityField" = EXCLUDED."VisibilityField",
    "VisibilityTierMapJSON" = EXCLUDED."VisibilityTierMapJSON",
    "DefaultMaxVisibilityTier" = EXCLUDED."DefaultMaxVisibilityTier",
    "InheritUpHierarchy" = EXCLUDED."InheritUpHierarchy",
    "PropagatesToLinked" = EXCLUDED."PropagatesToLinked",
    "CanRead" = EXCLUDED."CanRead",
    "CanUpdate" = EXCLUDED."CanUpdate",
    "CanDelete" = EXCLUDED."CanDelete",
    "CanShare" = EXCLUDED."CanShare",
    "ParentEntityField" = EXCLUDED."ParentEntityField",
    "ConditionRulesJSON" = EXCLUDED."ConditionRulesJSON",
    "IsActive" = EXCLUDED."IsActive",
    "Sequence" = EXCLUDED."Sequence";

INSERT INTO "${mjSchema}"."EntityAccessPolicy" (
    "ID", "EntityID", "Name", "Description", "PolicyKind", "SourceEntityID",
    "TargetRecordField", "PrincipalSourceType", "PrincipalIDField",
    "VisibilityField", "VisibilityTierMapJSON", "DefaultMaxVisibilityTier",
    "InheritUpHierarchy", "PropagatesToLinked", "CanRead", "CanUpdate", "CanDelete", "CanShare",
    "ParentEntityField", "ConditionRulesJSON", "IsActive", "Sequence"
) VALUES (
    'FDE96170-DAAF-453D-ABBF-7A8921CEC3B8'::uuid, 'C08C5B36-FFFD-455B-849E-9481C8E1286C'::uuid, 'MessageFiles: Parent Thread Inherit', 'Strictly inherits participant access from the enclosing SecureThread via ThreadID.', 'ParentInherit', '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid,
    'ID', NULL, NULL,
    NULL, NULL, 0,
    FALSE, FALSE, TRUE, TRUE, FALSE, FALSE,
    'ThreadID', NULL, TRUE, 10
)
ON CONFLICT ("EntityID", "Name") DO UPDATE SET
    "Description" = EXCLUDED."Description",
    "PolicyKind" = EXCLUDED."PolicyKind",
    "SourceEntityID" = EXCLUDED."SourceEntityID",
    "TargetRecordField" = EXCLUDED."TargetRecordField",
    "PrincipalSourceType" = EXCLUDED."PrincipalSourceType",
    "PrincipalIDField" = EXCLUDED."PrincipalIDField",
    "VisibilityField" = EXCLUDED."VisibilityField",
    "VisibilityTierMapJSON" = EXCLUDED."VisibilityTierMapJSON",
    "DefaultMaxVisibilityTier" = EXCLUDED."DefaultMaxVisibilityTier",
    "InheritUpHierarchy" = EXCLUDED."InheritUpHierarchy",
    "PropagatesToLinked" = EXCLUDED."PropagatesToLinked",
    "CanRead" = EXCLUDED."CanRead",
    "CanUpdate" = EXCLUDED."CanUpdate",
    "CanDelete" = EXCLUDED."CanDelete",
    "CanShare" = EXCLUDED."CanShare",
    "ParentEntityField" = EXCLUDED."ParentEntityField",
    "ConditionRulesJSON" = EXCLUDED."ConditionRulesJSON",
    "IsActive" = EXCLUDED."IsActive",
    "Sequence" = EXCLUDED."Sequence";

INSERT INTO "${mjSchema}"."EntityAccessPolicy" (
    "ID", "EntityID", "Name", "Description", "PolicyKind", "SourceEntityID",
    "TargetRecordField", "PrincipalSourceType", "PrincipalIDField",
    "VisibilityField", "VisibilityTierMapJSON", "DefaultMaxVisibilityTier",
    "InheritUpHierarchy", "PropagatesToLinked", "CanRead", "CanUpdate", "CanDelete", "CanShare",
    "ParentEntityField", "ConditionRulesJSON", "IsActive", "Sequence"
) VALUES (
    'DDE9247D-ABDC-4972-B801-D229B885BE9B'::uuid, '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid, 'FileRequests: Parent Thread Inherit', 'Strictly inherits participant access from the enclosing SecureThread via ThreadID.', 'ParentInherit', '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid,
    'ID', NULL, NULL,
    NULL, NULL, 0,
    FALSE, TRUE, TRUE, TRUE, FALSE, FALSE,
    'ThreadID', NULL, TRUE, 10
)
ON CONFLICT ("EntityID", "Name") DO UPDATE SET
    "Description" = EXCLUDED."Description",
    "PolicyKind" = EXCLUDED."PolicyKind",
    "SourceEntityID" = EXCLUDED."SourceEntityID",
    "TargetRecordField" = EXCLUDED."TargetRecordField",
    "PrincipalSourceType" = EXCLUDED."PrincipalSourceType",
    "PrincipalIDField" = EXCLUDED."PrincipalIDField",
    "VisibilityField" = EXCLUDED."VisibilityField",
    "VisibilityTierMapJSON" = EXCLUDED."VisibilityTierMapJSON",
    "DefaultMaxVisibilityTier" = EXCLUDED."DefaultMaxVisibilityTier",
    "InheritUpHierarchy" = EXCLUDED."InheritUpHierarchy",
    "PropagatesToLinked" = EXCLUDED."PropagatesToLinked",
    "CanRead" = EXCLUDED."CanRead",
    "CanUpdate" = EXCLUDED."CanUpdate",
    "CanDelete" = EXCLUDED."CanDelete",
    "CanShare" = EXCLUDED."CanShare",
    "ParentEntityField" = EXCLUDED."ParentEntityField",
    "ConditionRulesJSON" = EXCLUDED."ConditionRulesJSON",
    "IsActive" = EXCLUDED."IsActive",
    "Sequence" = EXCLUDED."Sequence";

INSERT INTO "${mjSchema}"."EntityAccessPolicy" (
    "ID", "EntityID", "Name", "Description", "PolicyKind", "SourceEntityID",
    "TargetRecordField", "PrincipalSourceType", "PrincipalIDField",
    "VisibilityField", "VisibilityTierMapJSON", "DefaultMaxVisibilityTier",
    "InheritUpHierarchy", "PropagatesToLinked", "CanRead", "CanUpdate", "CanDelete", "CanShare",
    "ParentEntityField", "ConditionRulesJSON", "IsActive", "Sequence"
) VALUES (
    'CC7B0A3B-9E6D-40CE-BB6B-575300B95037'::uuid, '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid, 'FileRequests: Requester User', 'Strict participant-only Tier-0 grant for the requesting staff user.', 'Owner', '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid,
    'ID', 'User', 'RequestedByUserID',
    NULL, NULL, 0,
    FALSE, TRUE, TRUE, TRUE, FALSE, FALSE,
    NULL, NULL, TRUE, 20
)
ON CONFLICT ("EntityID", "Name") DO UPDATE SET
    "Description" = EXCLUDED."Description",
    "PolicyKind" = EXCLUDED."PolicyKind",
    "SourceEntityID" = EXCLUDED."SourceEntityID",
    "TargetRecordField" = EXCLUDED."TargetRecordField",
    "PrincipalSourceType" = EXCLUDED."PrincipalSourceType",
    "PrincipalIDField" = EXCLUDED."PrincipalIDField",
    "VisibilityField" = EXCLUDED."VisibilityField",
    "VisibilityTierMapJSON" = EXCLUDED."VisibilityTierMapJSON",
    "DefaultMaxVisibilityTier" = EXCLUDED."DefaultMaxVisibilityTier",
    "InheritUpHierarchy" = EXCLUDED."InheritUpHierarchy",
    "PropagatesToLinked" = EXCLUDED."PropagatesToLinked",
    "CanRead" = EXCLUDED."CanRead",
    "CanUpdate" = EXCLUDED."CanUpdate",
    "CanDelete" = EXCLUDED."CanDelete",
    "CanShare" = EXCLUDED."CanShare",
    "ParentEntityField" = EXCLUDED."ParentEntityField",
    "ConditionRulesJSON" = EXCLUDED."ConditionRulesJSON",
    "IsActive" = EXCLUDED."IsActive",
    "Sequence" = EXCLUDED."Sequence";

INSERT INTO "${mjSchema}"."EntityAccessPolicy" (
    "ID", "EntityID", "Name", "Description", "PolicyKind", "SourceEntityID",
    "TargetRecordField", "PrincipalSourceType", "PrincipalIDField",
    "VisibilityField", "VisibilityTierMapJSON", "DefaultMaxVisibilityTier",
    "InheritUpHierarchy", "PropagatesToLinked", "CanRead", "CanUpdate", "CanDelete", "CanShare",
    "ParentEntityField", "ConditionRulesJSON", "IsActive", "Sequence"
) VALUES (
    'B259C46C-72EC-4230-AD97-EFED018D6937'::uuid, '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'::uuid, 'PortalSessions: Active Contact Owner', 'Strict Tier-0 grant for the owning ContactID while Status = Active with wall-clock ExpiresAt propagated into RecordAccessGrant.ExpiresAt; Expired/Revoked sessions immediately lose grants.', 'Owner', '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'::uuid,
    'ID', 'Person', 'ContactID',
    NULL, NULL, 0,
    FALSE, FALSE, TRUE, FALSE, FALSE, FALSE,
    NULL, '[{"Field":"Status","Op":"=","Values":["Active"]}]', TRUE, 10
)
ON CONFLICT ("EntityID", "Name") DO UPDATE SET
    "Description" = EXCLUDED."Description",
    "PolicyKind" = EXCLUDED."PolicyKind",
    "SourceEntityID" = EXCLUDED."SourceEntityID",
    "TargetRecordField" = EXCLUDED."TargetRecordField",
    "PrincipalSourceType" = EXCLUDED."PrincipalSourceType",
    "PrincipalIDField" = EXCLUDED."PrincipalIDField",
    "VisibilityField" = EXCLUDED."VisibilityField",
    "VisibilityTierMapJSON" = EXCLUDED."VisibilityTierMapJSON",
    "DefaultMaxVisibilityTier" = EXCLUDED."DefaultMaxVisibilityTier",
    "InheritUpHierarchy" = EXCLUDED."InheritUpHierarchy",
    "PropagatesToLinked" = EXCLUDED."PropagatesToLinked",
    "CanRead" = EXCLUDED."CanRead",
    "CanUpdate" = EXCLUDED."CanUpdate",
    "CanDelete" = EXCLUDED."CanDelete",
    "CanShare" = EXCLUDED."CanShare",
    "ParentEntityField" = EXCLUDED."ParentEntityField",
    "ConditionRulesJSON" = EXCLUDED."ConditionRulesJSON",
    "IsActive" = EXCLUDED."IsActive",
    "Sequence" = EXCLUDED."Sequence";

INSERT INTO "${mjSchema}"."EntityAccessPolicy" (
    "ID", "EntityID", "Name", "Description", "PolicyKind", "SourceEntityID",
    "TargetRecordField", "PrincipalSourceType", "PrincipalIDField",
    "VisibilityField", "VisibilityTierMapJSON", "DefaultMaxVisibilityTier",
    "InheritUpHierarchy", "PropagatesToLinked", "CanRead", "CanUpdate", "CanDelete", "CanShare",
    "ParentEntityField", "ConditionRulesJSON", "IsActive", "Sequence"
) VALUES (
    'B4644324-16C3-4281-8697-5D7B8F1D4BD7'::uuid, '2B2E8762-39B4-488D-953C-BA1169E774D1'::uuid, 'PortalMagicLinks: Active Session Inherit', 'Inherits strict owner isolation from the parent PortalSession while Status = Pending.', 'ParentInherit', '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'::uuid,
    'ID', NULL, NULL,
    NULL, NULL, 0,
    FALSE, FALSE, TRUE, FALSE, FALSE, FALSE,
    'PortalSessionID', '[{"Field":"Status","Op":"=","Values":["Pending"]}]', TRUE, 10
)
ON CONFLICT ("EntityID", "Name") DO UPDATE SET
    "Description" = EXCLUDED."Description",
    "PolicyKind" = EXCLUDED."PolicyKind",
    "SourceEntityID" = EXCLUDED."SourceEntityID",
    "TargetRecordField" = EXCLUDED."TargetRecordField",
    "PrincipalSourceType" = EXCLUDED."PrincipalSourceType",
    "PrincipalIDField" = EXCLUDED."PrincipalIDField",
    "VisibilityField" = EXCLUDED."VisibilityField",
    "VisibilityTierMapJSON" = EXCLUDED."VisibilityTierMapJSON",
    "DefaultMaxVisibilityTier" = EXCLUDED."DefaultMaxVisibilityTier",
    "InheritUpHierarchy" = EXCLUDED."InheritUpHierarchy",
    "PropagatesToLinked" = EXCLUDED."PropagatesToLinked",
    "CanRead" = EXCLUDED."CanRead",
    "CanUpdate" = EXCLUDED."CanUpdate",
    "CanDelete" = EXCLUDED."CanDelete",
    "CanShare" = EXCLUDED."CanShare",
    "ParentEntityField" = EXCLUDED."ParentEntityField",
    "ConditionRulesJSON" = EXCLUDED."ConditionRulesJSON",
    "IsActive" = EXCLUDED."IsActive",
    "Sequence" = EXCLUDED."Sequence";


-- 3. Native / Native RowLevelSecurityFilter definitions

DO $mj_flt$
BEGIN
    IF EXISTS (SELECT 1 FROM "${mjSchema}"."RowLevelSecurityFilter" WHERE "ID" = '8D526161-8B1E-4455-AB5B-8ABEC6DFB85E'::uuid OR "Name" = 'UI: Participant-Only Secure Threads') THEN
        UPDATE "${mjSchema}"."RowLevelSecurityFilter"
        SET "Name" = 'UI: Participant-Only Secure Threads',
            "Description" = 'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Secure Threads.',
            "FilterText" = '([IsDeleted] = 0 AND (
    [ID] IN (
        SELECT [rag].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag]
        INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
            ON [uep].[PrincipalType] = [rag].[PrincipalType]
           AND [uep].[PrincipalID] = [rag].[PrincipalID]
        WHERE [rag].[EntityID] = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''
          AND [rag].[RecordUUID] IS NOT NULL
          AND [uep].[UserID] = ''{{UserID}}''
          AND [rag].[CanRead] = 1
          AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
          AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
          AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
    )
    OR     [ID] IN (
        SELECT [rag_b].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag_b]
        WHERE [rag_b].[EntityID] = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''
          AND [rag_b].[RecordUUID] IS NOT NULL
          AND [rag_b].[CanRead] = 1
          AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
          AND (
              [rag_b].[PrincipalType] = N''Public''
              OR (
                  [rag_b].[PrincipalType] = N''Everyone''
                  AND EXISTS (
                      SELECT 1
                      FROM [__mj].[User] AS [eu]
                      WHERE [eu].[ID] = ''{{UserID}}''
                        AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                        AND ''{{IsAnonymous}}'' <> ''1''
                  )
              )
          )
    )
))',
            "PlatformVariants" = '{"FilterText":{"postgresql":"(\"IsDeleted\" = FALSE AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}'
        WHERE "ID" = '8D526161-8B1E-4455-AB5B-8ABEC6DFB85E'::uuid OR "Name" = 'UI: Participant-Only Secure Threads';
    ELSE
        INSERT INTO "${mjSchema}"."RowLevelSecurityFilter" ("ID", "Name", "Description", "FilterText", "PlatformVariants")
        VALUES ('8D526161-8B1E-4455-AB5B-8ABEC6DFB85E'::uuid, 'UI: Participant-Only Secure Threads', 'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Secure Threads.', '([IsDeleted] = 0 AND (
    [ID] IN (
        SELECT [rag].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag]
        INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
            ON [uep].[PrincipalType] = [rag].[PrincipalType]
           AND [uep].[PrincipalID] = [rag].[PrincipalID]
        WHERE [rag].[EntityID] = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''
          AND [rag].[RecordUUID] IS NOT NULL
          AND [uep].[UserID] = ''{{UserID}}''
          AND [rag].[CanRead] = 1
          AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
          AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
          AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
    )
    OR     [ID] IN (
        SELECT [rag_b].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag_b]
        WHERE [rag_b].[EntityID] = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''
          AND [rag_b].[RecordUUID] IS NOT NULL
          AND [rag_b].[CanRead] = 1
          AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
          AND (
              [rag_b].[PrincipalType] = N''Public''
              OR (
                  [rag_b].[PrincipalType] = N''Everyone''
                  AND EXISTS (
                      SELECT 1
                      FROM [__mj].[User] AS [eu]
                      WHERE [eu].[ID] = ''{{UserID}}''
                        AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                        AND ''{{IsAnonymous}}'' <> ''1''
                  )
              )
          )
    )
))', '{"FilterText":{"postgresql":"(\"IsDeleted\" = FALSE AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}');
    END IF;
END $mj_flt$;

DO $mj_flt$
BEGIN
    IF EXISTS (SELECT 1 FROM "${mjSchema}"."RowLevelSecurityFilter" WHERE "ID" = '7EB053CE-8D23-4F0C-82D7-29AF6F4D77B9'::uuid OR "Name" = 'UI: Participant-Only Portal Sessions') THEN
        UPDATE "${mjSchema}"."RowLevelSecurityFilter"
        SET "Name" = 'UI: Participant-Only Portal Sessions',
            "Description" = 'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Portal Sessions.',
            "FilterText" = '([ExpiresAt] > GETUTCDATE() AND (
    [ID] IN (
        SELECT [rag].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag]
        INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
            ON [uep].[PrincipalType] = [rag].[PrincipalType]
           AND [uep].[PrincipalID] = [rag].[PrincipalID]
        WHERE [rag].[EntityID] = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''
          AND [rag].[RecordUUID] IS NOT NULL
          AND [uep].[UserID] = ''{{UserID}}''
          AND [rag].[CanRead] = 1
          AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
          AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
          AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
    )
    OR     [ID] IN (
        SELECT [rag_b].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag_b]
        WHERE [rag_b].[EntityID] = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''
          AND [rag_b].[RecordUUID] IS NOT NULL
          AND [rag_b].[CanRead] = 1
          AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
          AND (
              [rag_b].[PrincipalType] = N''Public''
              OR (
                  [rag_b].[PrincipalType] = N''Everyone''
                  AND EXISTS (
                      SELECT 1
                      FROM [__mj].[User] AS [eu]
                      WHERE [eu].[ID] = ''{{UserID}}''
                        AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                        AND ''{{IsAnonymous}}'' <> ''1''
                  )
              )
          )
    )
))',
            "PlatformVariants" = '{"FilterText":{"postgresql":"(\"ExpiresAt\" > NOW() AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}'
        WHERE "ID" = '7EB053CE-8D23-4F0C-82D7-29AF6F4D77B9'::uuid OR "Name" = 'UI: Participant-Only Portal Sessions';
    ELSE
        INSERT INTO "${mjSchema}"."RowLevelSecurityFilter" ("ID", "Name", "Description", "FilterText", "PlatformVariants")
        VALUES ('7EB053CE-8D23-4F0C-82D7-29AF6F4D77B9'::uuid, 'UI: Participant-Only Portal Sessions', 'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Portal Sessions.', '([ExpiresAt] > GETUTCDATE() AND (
    [ID] IN (
        SELECT [rag].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag]
        INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
            ON [uep].[PrincipalType] = [rag].[PrincipalType]
           AND [uep].[PrincipalID] = [rag].[PrincipalID]
        WHERE [rag].[EntityID] = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''
          AND [rag].[RecordUUID] IS NOT NULL
          AND [uep].[UserID] = ''{{UserID}}''
          AND [rag].[CanRead] = 1
          AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
          AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
          AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
    )
    OR     [ID] IN (
        SELECT [rag_b].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag_b]
        WHERE [rag_b].[EntityID] = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''
          AND [rag_b].[RecordUUID] IS NOT NULL
          AND [rag_b].[CanRead] = 1
          AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
          AND (
              [rag_b].[PrincipalType] = N''Public''
              OR (
                  [rag_b].[PrincipalType] = N''Everyone''
                  AND EXISTS (
                      SELECT 1
                      FROM [__mj].[User] AS [eu]
                      WHERE [eu].[ID] = ''{{UserID}}''
                        AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                        AND ''{{IsAnonymous}}'' <> ''1''
                  )
              )
          )
    )
))', '{"FilterText":{"postgresql":"(\"ExpiresAt\" > NOW() AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}');
    END IF;
END $mj_flt$;

DO $mj_flt$
BEGIN
    IF EXISTS (SELECT 1 FROM "${mjSchema}"."RowLevelSecurityFilter" WHERE "ID" = '469B50A1-3DFE-47C2-B3B0-596599ED0257'::uuid OR "Name" = 'UI: Participant-Only Portal Magic Links') THEN
        UPDATE "${mjSchema}"."RowLevelSecurityFilter"
        SET "Name" = 'UI: Participant-Only Portal Magic Links',
            "Description" = 'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Portal Magic Links.',
            "FilterText" = '([ExpiresAt] > GETUTCDATE() AND [PortalSessionID] IN (SELECT [ps].[ID] FROM [__mj_BizAppsSecureMessaging].[PortalSession] AS [ps] WHERE [ps].[Status] = N''Active'' AND [ps].[ExpiresAt] > GETUTCDATE()) AND (
    [ID] IN (
        SELECT [rag].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag]
        INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
            ON [uep].[PrincipalType] = [rag].[PrincipalType]
           AND [uep].[PrincipalID] = [rag].[PrincipalID]
        WHERE [rag].[EntityID] = ''2B2E8762-39B4-488D-953C-BA1169E774D1''
          AND [rag].[RecordUUID] IS NOT NULL
          AND [uep].[UserID] = ''{{UserID}}''
          AND [rag].[CanRead] = 1
          AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
          AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
          AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
    )
    OR     [ID] IN (
        SELECT [rag_b].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag_b]
        WHERE [rag_b].[EntityID] = ''2B2E8762-39B4-488D-953C-BA1169E774D1''
          AND [rag_b].[RecordUUID] IS NOT NULL
          AND [rag_b].[CanRead] = 1
          AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
          AND (
              [rag_b].[PrincipalType] = N''Public''
              OR (
                  [rag_b].[PrincipalType] = N''Everyone''
                  AND EXISTS (
                      SELECT 1
                      FROM [__mj].[User] AS [eu]
                      WHERE [eu].[ID] = ''{{UserID}}''
                        AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                        AND ''{{IsAnonymous}}'' <> ''1''
                  )
              )
          )
    )
    OR     (
        [PortalSessionID] IS NOT NULL
        AND     ([Status] = N''Pending'')
        AND     [PortalSessionID] IN (
            SELECT [rag].[RecordUUID]
            FROM [__mj].[RecordAccessGrant] AS [rag]
            INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
                ON [uep].[PrincipalType] = [rag].[PrincipalType]
               AND [uep].[PrincipalID] = [rag].[PrincipalID]
            WHERE [rag].[EntityID] = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''
              AND [rag].[RecordUUID] IS NOT NULL
              AND [uep].[UserID] = ''{{UserID}}''
              AND [rag].[CanRead] = 1
              AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
              AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
              AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
        )
    )
    OR     (
        [PortalSessionID] IS NOT NULL
        AND     ([Status] = N''Pending'')
        AND     [PortalSessionID] IN (
            SELECT [rag_b].[RecordUUID]
            FROM [__mj].[RecordAccessGrant] AS [rag_b]
            WHERE [rag_b].[EntityID] = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''
              AND [rag_b].[RecordUUID] IS NOT NULL
              AND [rag_b].[CanRead] = 1
              AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
              AND (
                  [rag_b].[PrincipalType] = N''Public''
                  OR (
                      [rag_b].[PrincipalType] = N''Everyone''
                      AND EXISTS (
                          SELECT 1
                          FROM [__mj].[User] AS [eu]
                          WHERE [eu].[ID] = ''{{UserID}}''
                            AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                            AND ''{{IsAnonymous}}'' <> ''1''
                      )
                  )
              )
        )
    )
))',
            "PlatformVariants" = '{"FilterText":{"postgresql":"(\"ExpiresAt\" > NOW() AND \"PortalSessionID\" IN (SELECT ps.\"ID\" FROM \"__mj_BizAppsSecureMessaging\".\"PortalSession\" AS ps WHERE ps.\"Status\" = ''Active'' AND ps.\"ExpiresAt\" > NOW()) AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''2B2E8762-39B4-488D-953C-BA1169E774D1''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''2B2E8762-39B4-488D-953C-BA1169E774D1''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n    OR     (\n        \"PortalSessionID\" IS NOT NULL\n        AND     (\"Status\" = ''Pending'')\n        AND     \"PortalSessionID\" IN (\n            SELECT rag.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag\n            INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n                ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n               AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n            WHERE rag.\"EntityID\" = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''\n              AND rag.\"RecordUUID\" IS NOT NULL\n              AND uep.\"UserID\" = ''{{UserID}}''\n              AND rag.\"CanRead\" = TRUE\n              AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n              AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n              AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n        )\n    )\n    OR     (\n        \"PortalSessionID\" IS NOT NULL\n        AND     (\"Status\" = ''Pending'')\n        AND     \"PortalSessionID\" IN (\n            SELECT rag_b.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n            WHERE rag_b.\"EntityID\" = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''\n              AND rag_b.\"RecordUUID\" IS NOT NULL\n              AND rag_b.\"CanRead\" = TRUE\n              AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n              AND (\n                  rag_b.\"PrincipalType\" = ''Public''\n                  OR (\n                      rag_b.\"PrincipalType\" = ''Everyone''\n                      AND EXISTS (\n                          SELECT 1\n                          FROM \"__mj\".\"User\" AS eu\n                          WHERE eu.\"ID\" = ''{{UserID}}''\n                            AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                            AND ''{{IsAnonymous}}'' <> ''1''\n                      )\n                  )\n              )\n        )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}'
        WHERE "ID" = '469B50A1-3DFE-47C2-B3B0-596599ED0257'::uuid OR "Name" = 'UI: Participant-Only Portal Magic Links';
    ELSE
        INSERT INTO "${mjSchema}"."RowLevelSecurityFilter" ("ID", "Name", "Description", "FilterText", "PlatformVariants")
        VALUES ('469B50A1-3DFE-47C2-B3B0-596599ED0257'::uuid, 'UI: Participant-Only Portal Magic Links', 'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Portal Magic Links.', '([ExpiresAt] > GETUTCDATE() AND [PortalSessionID] IN (SELECT [ps].[ID] FROM [__mj_BizAppsSecureMessaging].[PortalSession] AS [ps] WHERE [ps].[Status] = N''Active'' AND [ps].[ExpiresAt] > GETUTCDATE()) AND (
    [ID] IN (
        SELECT [rag].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag]
        INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
            ON [uep].[PrincipalType] = [rag].[PrincipalType]
           AND [uep].[PrincipalID] = [rag].[PrincipalID]
        WHERE [rag].[EntityID] = ''2B2E8762-39B4-488D-953C-BA1169E774D1''
          AND [rag].[RecordUUID] IS NOT NULL
          AND [uep].[UserID] = ''{{UserID}}''
          AND [rag].[CanRead] = 1
          AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
          AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
          AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
    )
    OR     [ID] IN (
        SELECT [rag_b].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag_b]
        WHERE [rag_b].[EntityID] = ''2B2E8762-39B4-488D-953C-BA1169E774D1''
          AND [rag_b].[RecordUUID] IS NOT NULL
          AND [rag_b].[CanRead] = 1
          AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
          AND (
              [rag_b].[PrincipalType] = N''Public''
              OR (
                  [rag_b].[PrincipalType] = N''Everyone''
                  AND EXISTS (
                      SELECT 1
                      FROM [__mj].[User] AS [eu]
                      WHERE [eu].[ID] = ''{{UserID}}''
                        AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                        AND ''{{IsAnonymous}}'' <> ''1''
                  )
              )
          )
    )
    OR     (
        [PortalSessionID] IS NOT NULL
        AND     ([Status] = N''Pending'')
        AND     [PortalSessionID] IN (
            SELECT [rag].[RecordUUID]
            FROM [__mj].[RecordAccessGrant] AS [rag]
            INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
                ON [uep].[PrincipalType] = [rag].[PrincipalType]
               AND [uep].[PrincipalID] = [rag].[PrincipalID]
            WHERE [rag].[EntityID] = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''
              AND [rag].[RecordUUID] IS NOT NULL
              AND [uep].[UserID] = ''{{UserID}}''
              AND [rag].[CanRead] = 1
              AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
              AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
              AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
        )
    )
    OR     (
        [PortalSessionID] IS NOT NULL
        AND     ([Status] = N''Pending'')
        AND     [PortalSessionID] IN (
            SELECT [rag_b].[RecordUUID]
            FROM [__mj].[RecordAccessGrant] AS [rag_b]
            WHERE [rag_b].[EntityID] = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''
              AND [rag_b].[RecordUUID] IS NOT NULL
              AND [rag_b].[CanRead] = 1
              AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
              AND (
                  [rag_b].[PrincipalType] = N''Public''
                  OR (
                      [rag_b].[PrincipalType] = N''Everyone''
                      AND EXISTS (
                          SELECT 1
                          FROM [__mj].[User] AS [eu]
                          WHERE [eu].[ID] = ''{{UserID}}''
                            AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                            AND ''{{IsAnonymous}}'' <> ''1''
                      )
                  )
              )
        )
    )
))', '{"FilterText":{"postgresql":"(\"ExpiresAt\" > NOW() AND \"PortalSessionID\" IN (SELECT ps.\"ID\" FROM \"__mj_BizAppsSecureMessaging\".\"PortalSession\" AS ps WHERE ps.\"Status\" = ''Active'' AND ps.\"ExpiresAt\" > NOW()) AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''2B2E8762-39B4-488D-953C-BA1169E774D1''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''2B2E8762-39B4-488D-953C-BA1169E774D1''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n    OR     (\n        \"PortalSessionID\" IS NOT NULL\n        AND     (\"Status\" = ''Pending'')\n        AND     \"PortalSessionID\" IN (\n            SELECT rag.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag\n            INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n                ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n               AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n            WHERE rag.\"EntityID\" = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''\n              AND rag.\"RecordUUID\" IS NOT NULL\n              AND uep.\"UserID\" = ''{{UserID}}''\n              AND rag.\"CanRead\" = TRUE\n              AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n              AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n              AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n        )\n    )\n    OR     (\n        \"PortalSessionID\" IS NOT NULL\n        AND     (\"Status\" = ''Pending'')\n        AND     \"PortalSessionID\" IN (\n            SELECT rag_b.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n            WHERE rag_b.\"EntityID\" = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''\n              AND rag_b.\"RecordUUID\" IS NOT NULL\n              AND rag_b.\"CanRead\" = TRUE\n              AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n              AND (\n                  rag_b.\"PrincipalType\" = ''Public''\n                  OR (\n                      rag_b.\"PrincipalType\" = ''Everyone''\n                      AND EXISTS (\n                          SELECT 1\n                          FROM \"__mj\".\"User\" AS eu\n                          WHERE eu.\"ID\" = ''{{UserID}}''\n                            AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                            AND ''{{IsAnonymous}}'' <> ''1''\n                      )\n                  )\n              )\n        )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}');
    END IF;
END $mj_flt$;

DO $mj_flt$
BEGIN
    IF EXISTS (SELECT 1 FROM "${mjSchema}"."RowLevelSecurityFilter" WHERE "ID" = 'FBB12C6E-4930-4DAB-A087-08CB9333D1B1'::uuid OR "Name" = 'UI: Participant-Only Secure Messages') THEN
        UPDATE "${mjSchema}"."RowLevelSecurityFilter"
        SET "Name" = 'UI: Participant-Only Secure Messages',
            "Description" = 'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Secure Messages.',
            "FilterText" = '([ThreadID] IN (SELECT [st].[ID] FROM [__mj_BizAppsSecureMessaging].[SecureThread] AS [st] WHERE [st].[IsDeleted] = 0) AND (
    [ID] IN (
        SELECT [rag].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag]
        INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
            ON [uep].[PrincipalType] = [rag].[PrincipalType]
           AND [uep].[PrincipalID] = [rag].[PrincipalID]
        WHERE [rag].[EntityID] = ''95A23EED-0C13-4D65-965C-FD40C371C870''
          AND [rag].[RecordUUID] IS NOT NULL
          AND [uep].[UserID] = ''{{UserID}}''
          AND [rag].[CanRead] = 1
          AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
          AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
          AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
    )
    OR     [ID] IN (
        SELECT [rag_b].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag_b]
        WHERE [rag_b].[EntityID] = ''95A23EED-0C13-4D65-965C-FD40C371C870''
          AND [rag_b].[RecordUUID] IS NOT NULL
          AND [rag_b].[CanRead] = 1
          AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
          AND (
              [rag_b].[PrincipalType] = N''Public''
              OR (
                  [rag_b].[PrincipalType] = N''Everyone''
                  AND EXISTS (
                      SELECT 1
                      FROM [__mj].[User] AS [eu]
                      WHERE [eu].[ID] = ''{{UserID}}''
                        AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                        AND ''{{IsAnonymous}}'' <> ''1''
                  )
              )
          )
    )
    OR     (
        [ThreadID] IS NOT NULL
        AND     [ThreadID] IN (
            SELECT [rag].[RecordUUID]
            FROM [__mj].[RecordAccessGrant] AS [rag]
            INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
                ON [uep].[PrincipalType] = [rag].[PrincipalType]
               AND [uep].[PrincipalID] = [rag].[PrincipalID]
            WHERE [rag].[EntityID] = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''
              AND [rag].[RecordUUID] IS NOT NULL
              AND [uep].[UserID] = ''{{UserID}}''
              AND [rag].[CanRead] = 1
              AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
              AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
              AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
        )
    )
    OR     (
        [ThreadID] IS NOT NULL
        AND     [ThreadID] IN (
            SELECT [rag_b].[RecordUUID]
            FROM [__mj].[RecordAccessGrant] AS [rag_b]
            WHERE [rag_b].[EntityID] = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''
              AND [rag_b].[RecordUUID] IS NOT NULL
              AND [rag_b].[CanRead] = 1
              AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
              AND (
                  [rag_b].[PrincipalType] = N''Public''
                  OR (
                      [rag_b].[PrincipalType] = N''Everyone''
                      AND EXISTS (
                          SELECT 1
                          FROM [__mj].[User] AS [eu]
                          WHERE [eu].[ID] = ''{{UserID}}''
                            AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                            AND ''{{IsAnonymous}}'' <> ''1''
                      )
                  )
              )
        )
    )
))',
            "PlatformVariants" = '{"FilterText":{"postgresql":"(\"ThreadID\" IN (SELECT st.\"ID\" FROM \"__mj_BizAppsSecureMessaging\".\"SecureThread\" AS st WHERE st.\"IsDeleted\" = FALSE) AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''95A23EED-0C13-4D65-965C-FD40C371C870''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''95A23EED-0C13-4D65-965C-FD40C371C870''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag\n            INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n                ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n               AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n            WHERE rag.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag.\"RecordUUID\" IS NOT NULL\n              AND uep.\"UserID\" = ''{{UserID}}''\n              AND rag.\"CanRead\" = TRUE\n              AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n              AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n              AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n        )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag_b.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n            WHERE rag_b.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag_b.\"RecordUUID\" IS NOT NULL\n              AND rag_b.\"CanRead\" = TRUE\n              AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n              AND (\n                  rag_b.\"PrincipalType\" = ''Public''\n                  OR (\n                      rag_b.\"PrincipalType\" = ''Everyone''\n                      AND EXISTS (\n                          SELECT 1\n                          FROM \"__mj\".\"User\" AS eu\n                          WHERE eu.\"ID\" = ''{{UserID}}''\n                            AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                            AND ''{{IsAnonymous}}'' <> ''1''\n                      )\n                  )\n              )\n        )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}'
        WHERE "ID" = 'FBB12C6E-4930-4DAB-A087-08CB9333D1B1'::uuid OR "Name" = 'UI: Participant-Only Secure Messages';
    ELSE
        INSERT INTO "${mjSchema}"."RowLevelSecurityFilter" ("ID", "Name", "Description", "FilterText", "PlatformVariants")
        VALUES ('FBB12C6E-4930-4DAB-A087-08CB9333D1B1'::uuid, 'UI: Participant-Only Secure Messages', 'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Secure Messages.', '([ThreadID] IN (SELECT [st].[ID] FROM [__mj_BizAppsSecureMessaging].[SecureThread] AS [st] WHERE [st].[IsDeleted] = 0) AND (
    [ID] IN (
        SELECT [rag].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag]
        INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
            ON [uep].[PrincipalType] = [rag].[PrincipalType]
           AND [uep].[PrincipalID] = [rag].[PrincipalID]
        WHERE [rag].[EntityID] = ''95A23EED-0C13-4D65-965C-FD40C371C870''
          AND [rag].[RecordUUID] IS NOT NULL
          AND [uep].[UserID] = ''{{UserID}}''
          AND [rag].[CanRead] = 1
          AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
          AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
          AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
    )
    OR     [ID] IN (
        SELECT [rag_b].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag_b]
        WHERE [rag_b].[EntityID] = ''95A23EED-0C13-4D65-965C-FD40C371C870''
          AND [rag_b].[RecordUUID] IS NOT NULL
          AND [rag_b].[CanRead] = 1
          AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
          AND (
              [rag_b].[PrincipalType] = N''Public''
              OR (
                  [rag_b].[PrincipalType] = N''Everyone''
                  AND EXISTS (
                      SELECT 1
                      FROM [__mj].[User] AS [eu]
                      WHERE [eu].[ID] = ''{{UserID}}''
                        AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                        AND ''{{IsAnonymous}}'' <> ''1''
                  )
              )
          )
    )
    OR     (
        [ThreadID] IS NOT NULL
        AND     [ThreadID] IN (
            SELECT [rag].[RecordUUID]
            FROM [__mj].[RecordAccessGrant] AS [rag]
            INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
                ON [uep].[PrincipalType] = [rag].[PrincipalType]
               AND [uep].[PrincipalID] = [rag].[PrincipalID]
            WHERE [rag].[EntityID] = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''
              AND [rag].[RecordUUID] IS NOT NULL
              AND [uep].[UserID] = ''{{UserID}}''
              AND [rag].[CanRead] = 1
              AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
              AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
              AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
        )
    )
    OR     (
        [ThreadID] IS NOT NULL
        AND     [ThreadID] IN (
            SELECT [rag_b].[RecordUUID]
            FROM [__mj].[RecordAccessGrant] AS [rag_b]
            WHERE [rag_b].[EntityID] = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''
              AND [rag_b].[RecordUUID] IS NOT NULL
              AND [rag_b].[CanRead] = 1
              AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
              AND (
                  [rag_b].[PrincipalType] = N''Public''
                  OR (
                      [rag_b].[PrincipalType] = N''Everyone''
                      AND EXISTS (
                          SELECT 1
                          FROM [__mj].[User] AS [eu]
                          WHERE [eu].[ID] = ''{{UserID}}''
                            AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                            AND ''{{IsAnonymous}}'' <> ''1''
                      )
                  )
              )
        )
    )
))', '{"FilterText":{"postgresql":"(\"ThreadID\" IN (SELECT st.\"ID\" FROM \"__mj_BizAppsSecureMessaging\".\"SecureThread\" AS st WHERE st.\"IsDeleted\" = FALSE) AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''95A23EED-0C13-4D65-965C-FD40C371C870''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''95A23EED-0C13-4D65-965C-FD40C371C870''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag\n            INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n                ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n               AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n            WHERE rag.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag.\"RecordUUID\" IS NOT NULL\n              AND uep.\"UserID\" = ''{{UserID}}''\n              AND rag.\"CanRead\" = TRUE\n              AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n              AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n              AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n        )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag_b.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n            WHERE rag_b.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag_b.\"RecordUUID\" IS NOT NULL\n              AND rag_b.\"CanRead\" = TRUE\n              AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n              AND (\n                  rag_b.\"PrincipalType\" = ''Public''\n                  OR (\n                      rag_b.\"PrincipalType\" = ''Everyone''\n                      AND EXISTS (\n                          SELECT 1\n                          FROM \"__mj\".\"User\" AS eu\n                          WHERE eu.\"ID\" = ''{{UserID}}''\n                            AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                            AND ''{{IsAnonymous}}'' <> ''1''\n                      )\n                  )\n              )\n        )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}');
    END IF;
END $mj_flt$;

DO $mj_flt$
BEGIN
    IF EXISTS (SELECT 1 FROM "${mjSchema}"."RowLevelSecurityFilter" WHERE "ID" = '0BC1AA87-BE2E-4DA0-AB5D-7C1C5984BB75'::uuid OR "Name" = 'UI: Participant-Only Message Files') THEN
        UPDATE "${mjSchema}"."RowLevelSecurityFilter"
        SET "Name" = 'UI: Participant-Only Message Files',
            "Description" = 'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Message Files.',
            "FilterText" = '([ThreadID] IN (SELECT [st].[ID] FROM [__mj_BizAppsSecureMessaging].[SecureThread] AS [st] WHERE [st].[IsDeleted] = 0) AND (
    [ID] IN (
        SELECT [rag].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag]
        INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
            ON [uep].[PrincipalType] = [rag].[PrincipalType]
           AND [uep].[PrincipalID] = [rag].[PrincipalID]
        WHERE [rag].[EntityID] = ''C08C5B36-FFFD-455B-849E-9481C8E1286C''
          AND [rag].[RecordUUID] IS NOT NULL
          AND [uep].[UserID] = ''{{UserID}}''
          AND [rag].[CanRead] = 1
          AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
          AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
          AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
    )
    OR     [ID] IN (
        SELECT [rag_b].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag_b]
        WHERE [rag_b].[EntityID] = ''C08C5B36-FFFD-455B-849E-9481C8E1286C''
          AND [rag_b].[RecordUUID] IS NOT NULL
          AND [rag_b].[CanRead] = 1
          AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
          AND (
              [rag_b].[PrincipalType] = N''Public''
              OR (
                  [rag_b].[PrincipalType] = N''Everyone''
                  AND EXISTS (
                      SELECT 1
                      FROM [__mj].[User] AS [eu]
                      WHERE [eu].[ID] = ''{{UserID}}''
                        AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                        AND ''{{IsAnonymous}}'' <> ''1''
                  )
              )
          )
    )
    OR     (
        [ThreadID] IS NOT NULL
        AND     [ThreadID] IN (
            SELECT [rag].[RecordUUID]
            FROM [__mj].[RecordAccessGrant] AS [rag]
            INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
                ON [uep].[PrincipalType] = [rag].[PrincipalType]
               AND [uep].[PrincipalID] = [rag].[PrincipalID]
            WHERE [rag].[EntityID] = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''
              AND [rag].[RecordUUID] IS NOT NULL
              AND [uep].[UserID] = ''{{UserID}}''
              AND [rag].[CanRead] = 1
              AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
              AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
              AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
        )
    )
    OR     (
        [ThreadID] IS NOT NULL
        AND     [ThreadID] IN (
            SELECT [rag_b].[RecordUUID]
            FROM [__mj].[RecordAccessGrant] AS [rag_b]
            WHERE [rag_b].[EntityID] = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''
              AND [rag_b].[RecordUUID] IS NOT NULL
              AND [rag_b].[CanRead] = 1
              AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
              AND (
                  [rag_b].[PrincipalType] = N''Public''
                  OR (
                      [rag_b].[PrincipalType] = N''Everyone''
                      AND EXISTS (
                          SELECT 1
                          FROM [__mj].[User] AS [eu]
                          WHERE [eu].[ID] = ''{{UserID}}''
                            AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                            AND ''{{IsAnonymous}}'' <> ''1''
                      )
                  )
              )
        )
    )
))',
            "PlatformVariants" = '{"FilterText":{"postgresql":"(\"ThreadID\" IN (SELECT st.\"ID\" FROM \"__mj_BizAppsSecureMessaging\".\"SecureThread\" AS st WHERE st.\"IsDeleted\" = FALSE) AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''C08C5B36-FFFD-455B-849E-9481C8E1286C''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''C08C5B36-FFFD-455B-849E-9481C8E1286C''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag\n            INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n                ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n               AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n            WHERE rag.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag.\"RecordUUID\" IS NOT NULL\n              AND uep.\"UserID\" = ''{{UserID}}''\n              AND rag.\"CanRead\" = TRUE\n              AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n              AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n              AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n        )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag_b.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n            WHERE rag_b.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag_b.\"RecordUUID\" IS NOT NULL\n              AND rag_b.\"CanRead\" = TRUE\n              AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n              AND (\n                  rag_b.\"PrincipalType\" = ''Public''\n                  OR (\n                      rag_b.\"PrincipalType\" = ''Everyone''\n                      AND EXISTS (\n                          SELECT 1\n                          FROM \"__mj\".\"User\" AS eu\n                          WHERE eu.\"ID\" = ''{{UserID}}''\n                            AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                            AND ''{{IsAnonymous}}'' <> ''1''\n                      )\n                  )\n              )\n        )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}'
        WHERE "ID" = '0BC1AA87-BE2E-4DA0-AB5D-7C1C5984BB75'::uuid OR "Name" = 'UI: Participant-Only Message Files';
    ELSE
        INSERT INTO "${mjSchema}"."RowLevelSecurityFilter" ("ID", "Name", "Description", "FilterText", "PlatformVariants")
        VALUES ('0BC1AA87-BE2E-4DA0-AB5D-7C1C5984BB75'::uuid, 'UI: Participant-Only Message Files', 'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Message Files.', '([ThreadID] IN (SELECT [st].[ID] FROM [__mj_BizAppsSecureMessaging].[SecureThread] AS [st] WHERE [st].[IsDeleted] = 0) AND (
    [ID] IN (
        SELECT [rag].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag]
        INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
            ON [uep].[PrincipalType] = [rag].[PrincipalType]
           AND [uep].[PrincipalID] = [rag].[PrincipalID]
        WHERE [rag].[EntityID] = ''C08C5B36-FFFD-455B-849E-9481C8E1286C''
          AND [rag].[RecordUUID] IS NOT NULL
          AND [uep].[UserID] = ''{{UserID}}''
          AND [rag].[CanRead] = 1
          AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
          AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
          AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
    )
    OR     [ID] IN (
        SELECT [rag_b].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag_b]
        WHERE [rag_b].[EntityID] = ''C08C5B36-FFFD-455B-849E-9481C8E1286C''
          AND [rag_b].[RecordUUID] IS NOT NULL
          AND [rag_b].[CanRead] = 1
          AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
          AND (
              [rag_b].[PrincipalType] = N''Public''
              OR (
                  [rag_b].[PrincipalType] = N''Everyone''
                  AND EXISTS (
                      SELECT 1
                      FROM [__mj].[User] AS [eu]
                      WHERE [eu].[ID] = ''{{UserID}}''
                        AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                        AND ''{{IsAnonymous}}'' <> ''1''
                  )
              )
          )
    )
    OR     (
        [ThreadID] IS NOT NULL
        AND     [ThreadID] IN (
            SELECT [rag].[RecordUUID]
            FROM [__mj].[RecordAccessGrant] AS [rag]
            INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
                ON [uep].[PrincipalType] = [rag].[PrincipalType]
               AND [uep].[PrincipalID] = [rag].[PrincipalID]
            WHERE [rag].[EntityID] = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''
              AND [rag].[RecordUUID] IS NOT NULL
              AND [uep].[UserID] = ''{{UserID}}''
              AND [rag].[CanRead] = 1
              AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
              AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
              AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
        )
    )
    OR     (
        [ThreadID] IS NOT NULL
        AND     [ThreadID] IN (
            SELECT [rag_b].[RecordUUID]
            FROM [__mj].[RecordAccessGrant] AS [rag_b]
            WHERE [rag_b].[EntityID] = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''
              AND [rag_b].[RecordUUID] IS NOT NULL
              AND [rag_b].[CanRead] = 1
              AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
              AND (
                  [rag_b].[PrincipalType] = N''Public''
                  OR (
                      [rag_b].[PrincipalType] = N''Everyone''
                      AND EXISTS (
                          SELECT 1
                          FROM [__mj].[User] AS [eu]
                          WHERE [eu].[ID] = ''{{UserID}}''
                            AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                            AND ''{{IsAnonymous}}'' <> ''1''
                      )
                  )
              )
        )
    )
))', '{"FilterText":{"postgresql":"(\"ThreadID\" IN (SELECT st.\"ID\" FROM \"__mj_BizAppsSecureMessaging\".\"SecureThread\" AS st WHERE st.\"IsDeleted\" = FALSE) AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''C08C5B36-FFFD-455B-849E-9481C8E1286C''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''C08C5B36-FFFD-455B-849E-9481C8E1286C''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag\n            INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n                ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n               AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n            WHERE rag.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag.\"RecordUUID\" IS NOT NULL\n              AND uep.\"UserID\" = ''{{UserID}}''\n              AND rag.\"CanRead\" = TRUE\n              AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n              AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n              AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n        )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag_b.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n            WHERE rag_b.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag_b.\"RecordUUID\" IS NOT NULL\n              AND rag_b.\"CanRead\" = TRUE\n              AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n              AND (\n                  rag_b.\"PrincipalType\" = ''Public''\n                  OR (\n                      rag_b.\"PrincipalType\" = ''Everyone''\n                      AND EXISTS (\n                          SELECT 1\n                          FROM \"__mj\".\"User\" AS eu\n                          WHERE eu.\"ID\" = ''{{UserID}}''\n                            AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                            AND ''{{IsAnonymous}}'' <> ''1''\n                      )\n                  )\n              )\n        )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}');
    END IF;
END $mj_flt$;

DO $mj_flt$
BEGIN
    IF EXISTS (SELECT 1 FROM "${mjSchema}"."RowLevelSecurityFilter" WHERE "ID" = '13C7C50F-BAE5-4D30-B105-C2527B015CB0'::uuid OR "Name" = 'UI: Participant-Only File Requests') THEN
        UPDATE "${mjSchema}"."RowLevelSecurityFilter"
        SET "Name" = 'UI: Participant-Only File Requests',
            "Description" = 'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: File Requests.',
            "FilterText" = '([ThreadID] IN (SELECT [st].[ID] FROM [__mj_BizAppsSecureMessaging].[SecureThread] AS [st] WHERE [st].[IsDeleted] = 0) AND (
    [ID] IN (
        SELECT [rag].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag]
        INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
            ON [uep].[PrincipalType] = [rag].[PrincipalType]
           AND [uep].[PrincipalID] = [rag].[PrincipalID]
        WHERE [rag].[EntityID] = ''92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27''
          AND [rag].[RecordUUID] IS NOT NULL
          AND [uep].[UserID] = ''{{UserID}}''
          AND [rag].[CanRead] = 1
          AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
          AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
          AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
    )
    OR     [ID] IN (
        SELECT [rag_b].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag_b]
        WHERE [rag_b].[EntityID] = ''92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27''
          AND [rag_b].[RecordUUID] IS NOT NULL
          AND [rag_b].[CanRead] = 1
          AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
          AND (
              [rag_b].[PrincipalType] = N''Public''
              OR (
                  [rag_b].[PrincipalType] = N''Everyone''
                  AND EXISTS (
                      SELECT 1
                      FROM [__mj].[User] AS [eu]
                      WHERE [eu].[ID] = ''{{UserID}}''
                        AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                        AND ''{{IsAnonymous}}'' <> ''1''
                  )
              )
          )
    )
    OR     (
        [ThreadID] IS NOT NULL
        AND     [ThreadID] IN (
            SELECT [rag].[RecordUUID]
            FROM [__mj].[RecordAccessGrant] AS [rag]
            INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
                ON [uep].[PrincipalType] = [rag].[PrincipalType]
               AND [uep].[PrincipalID] = [rag].[PrincipalID]
            WHERE [rag].[EntityID] = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''
              AND [rag].[RecordUUID] IS NOT NULL
              AND [uep].[UserID] = ''{{UserID}}''
              AND [rag].[CanRead] = 1
              AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
              AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
              AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
        )
    )
    OR     (
        [ThreadID] IS NOT NULL
        AND     [ThreadID] IN (
            SELECT [rag_b].[RecordUUID]
            FROM [__mj].[RecordAccessGrant] AS [rag_b]
            WHERE [rag_b].[EntityID] = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''
              AND [rag_b].[RecordUUID] IS NOT NULL
              AND [rag_b].[CanRead] = 1
              AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
              AND (
                  [rag_b].[PrincipalType] = N''Public''
                  OR (
                      [rag_b].[PrincipalType] = N''Everyone''
                      AND EXISTS (
                          SELECT 1
                          FROM [__mj].[User] AS [eu]
                          WHERE [eu].[ID] = ''{{UserID}}''
                            AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                            AND ''{{IsAnonymous}}'' <> ''1''
                      )
                  )
              )
        )
    )
))',
            "PlatformVariants" = '{"FilterText":{"postgresql":"(\"ThreadID\" IN (SELECT st.\"ID\" FROM \"__mj_BizAppsSecureMessaging\".\"SecureThread\" AS st WHERE st.\"IsDeleted\" = FALSE) AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag\n            INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n                ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n               AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n            WHERE rag.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag.\"RecordUUID\" IS NOT NULL\n              AND uep.\"UserID\" = ''{{UserID}}''\n              AND rag.\"CanRead\" = TRUE\n              AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n              AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n              AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n        )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag_b.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n            WHERE rag_b.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag_b.\"RecordUUID\" IS NOT NULL\n              AND rag_b.\"CanRead\" = TRUE\n              AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n              AND (\n                  rag_b.\"PrincipalType\" = ''Public''\n                  OR (\n                      rag_b.\"PrincipalType\" = ''Everyone''\n                      AND EXISTS (\n                          SELECT 1\n                          FROM \"__mj\".\"User\" AS eu\n                          WHERE eu.\"ID\" = ''{{UserID}}''\n                            AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                            AND ''{{IsAnonymous}}'' <> ''1''\n                      )\n                  )\n              )\n        )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}'
        WHERE "ID" = '13C7C50F-BAE5-4D30-B105-C2527B015CB0'::uuid OR "Name" = 'UI: Participant-Only File Requests';
    ELSE
        INSERT INTO "${mjSchema}"."RowLevelSecurityFilter" ("ID", "Name", "Description", "FilterText", "PlatformVariants")
        VALUES ('13C7C50F-BAE5-4D30-B105-C2527B015CB0'::uuid, 'UI: Participant-Only File Requests', 'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: File Requests.', '([ThreadID] IN (SELECT [st].[ID] FROM [__mj_BizAppsSecureMessaging].[SecureThread] AS [st] WHERE [st].[IsDeleted] = 0) AND (
    [ID] IN (
        SELECT [rag].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag]
        INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
            ON [uep].[PrincipalType] = [rag].[PrincipalType]
           AND [uep].[PrincipalID] = [rag].[PrincipalID]
        WHERE [rag].[EntityID] = ''92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27''
          AND [rag].[RecordUUID] IS NOT NULL
          AND [uep].[UserID] = ''{{UserID}}''
          AND [rag].[CanRead] = 1
          AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
          AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
          AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
    )
    OR     [ID] IN (
        SELECT [rag_b].[RecordUUID]
        FROM [__mj].[RecordAccessGrant] AS [rag_b]
        WHERE [rag_b].[EntityID] = ''92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27''
          AND [rag_b].[RecordUUID] IS NOT NULL
          AND [rag_b].[CanRead] = 1
          AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
          AND (
              [rag_b].[PrincipalType] = N''Public''
              OR (
                  [rag_b].[PrincipalType] = N''Everyone''
                  AND EXISTS (
                      SELECT 1
                      FROM [__mj].[User] AS [eu]
                      WHERE [eu].[ID] = ''{{UserID}}''
                        AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                        AND ''{{IsAnonymous}}'' <> ''1''
                  )
              )
          )
    )
    OR     (
        [ThreadID] IS NOT NULL
        AND     [ThreadID] IN (
            SELECT [rag].[RecordUUID]
            FROM [__mj].[RecordAccessGrant] AS [rag]
            INNER JOIN [__mj].[vwUserEffectivePrincipals] AS [uep]
                ON [uep].[PrincipalType] = [rag].[PrincipalType]
               AND [uep].[PrincipalID] = [rag].[PrincipalID]
            WHERE [rag].[EntityID] = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''
              AND [rag].[RecordUUID] IS NOT NULL
              AND [uep].[UserID] = ''{{UserID}}''
              AND [rag].[CanRead] = 1
              AND [uep].[MaxVisibilityTier] <= [rag].[MaxVisibilityTier]
              AND ([rag].[InheritUpHierarchy] = 1 OR [uep].[ViaHierarchy] = 0)
              AND ([rag].[ExpiresAt] IS NULL OR [rag].[ExpiresAt] > GETUTCDATE())
        )
    )
    OR     (
        [ThreadID] IS NOT NULL
        AND     [ThreadID] IN (
            SELECT [rag_b].[RecordUUID]
            FROM [__mj].[RecordAccessGrant] AS [rag_b]
            WHERE [rag_b].[EntityID] = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''
              AND [rag_b].[RecordUUID] IS NOT NULL
              AND [rag_b].[CanRead] = 1
              AND ([rag_b].[ExpiresAt] IS NULL OR [rag_b].[ExpiresAt] > GETUTCDATE())
              AND (
                  [rag_b].[PrincipalType] = N''Public''
                  OR (
                      [rag_b].[PrincipalType] = N''Everyone''
                      AND EXISTS (
                          SELECT 1
                          FROM [__mj].[User] AS [eu]
                          WHERE [eu].[ID] = ''{{UserID}}''
                            AND [eu].[ID] <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''
                            AND ''{{IsAnonymous}}'' <> ''1''
                      )
                  )
              )
        )
    )
))', '{"FilterText":{"postgresql":"(\"ThreadID\" IN (SELECT st.\"ID\" FROM \"__mj_BizAppsSecureMessaging\".\"SecureThread\" AS st WHERE st.\"IsDeleted\" = FALSE) AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag\n            INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n                ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n               AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n            WHERE rag.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag.\"RecordUUID\" IS NOT NULL\n              AND uep.\"UserID\" = ''{{UserID}}''\n              AND rag.\"CanRead\" = TRUE\n              AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n              AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n              AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n        )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag_b.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n            WHERE rag_b.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag_b.\"RecordUUID\" IS NOT NULL\n              AND rag_b.\"CanRead\" = TRUE\n              AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n              AND (\n                  rag_b.\"PrincipalType\" = ''Public''\n                  OR (\n                      rag_b.\"PrincipalType\" = ''Everyone''\n                      AND EXISTS (\n                          SELECT 1\n                          FROM \"__mj\".\"User\" AS eu\n                          WHERE eu.\"ID\" = ''{{UserID}}''\n                            AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                            AND ''{{IsAnonymous}}'' <> ''1''\n                      )\n                  )\n              )\n        )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}');
    END IF;
END $mj_flt$;


-- 4. Dual-DB Projection & Closure Triggers

CREATE OR REPLACE FUNCTION "${flyway:defaultSchema}"."trgFileRequest_ProjectEntityAccessPolicy_func"()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, "${mjSchema}", "${flyway:defaultSchema}", pg_temp
AS $fn$
-- @mj-rls-policy-hash: f83ad4c7317b778b2b3d87ad9d9333ee9a3081a42da277e789bddecd39cf451d
BEGIN
    IF TG_OP = 'DELETE' THEN
        DELETE FROM "${mjSchema}"."RecordAccessGrant" AS rag
        WHERE rag."SourceEntityID" = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid
          AND rag."SourceKind" IN ('Owner', 'Team')
          AND rag."SourceRecordKey" IN (SELECT DISTINCT (o."ID")::text FROM old_tbl AS o);
        RETURN NULL;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        IF NOT EXISTS (
            SELECT 1 FROM new_tbl AS n INNER JOIN old_tbl AS o ON n."ID" = o."ID" WHERE n."ID" IS DISTINCT FROM o."ID" OR n."RequestedByUserID" IS DISTINCT FROM o."RequestedByUserID" OR n."ThreadID" IS DISTINCT FROM o."ThreadID"
        ) THEN
            RETURN NULL;
        END IF;
        DELETE FROM "${mjSchema}"."RecordAccessGrant" AS rag
        WHERE rag."SourceEntityID" = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid
          AND rag."SourceKind" IN ('Owner', 'Team')
          AND rag."SourceRecordKey" IN (
              SELECT (o."ID")::text FROM old_tbl AS o
              UNION
              SELECT (n."ID")::text FROM new_tbl AS n
          );
    ELSE
        DELETE FROM "${mjSchema}"."RecordAccessGrant" AS rag
        WHERE rag."SourceEntityID" = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid
          AND rag."SourceKind" IN ('Owner', 'Team')
          AND rag."SourceRecordKey" IN (SELECT DISTINCT (n."ID")::text FROM new_tbl AS n);
    END IF;

    INSERT INTO "${mjSchema}"."RecordAccessGrant"
        ("EntityID", "RecordUUID", "RecordKey", "PrincipalType", "PrincipalID",
         "CanRead", "CanUpdate", "CanDelete", "CanShare",
         "MaxVisibilityTier", "InheritUpHierarchy", "PropagatesToLinked",
         "SourceKind", "SourceEntityID", "SourceRecordKey", "ExpiresAt")
    SELECT
        u."EntityID",
        u."RecordUUID",
        u."RecordKey",
        u."PrincipalType",
        u."PrincipalID",
        BOOL_OR(u."CanRead"),
        BOOL_OR(u."CanUpdate"),
        BOOL_OR(u."CanDelete"),
        BOOL_OR(u."CanShare"),
        CAST(MAX(u."MaxVisibilityTier") AS SMALLINT),
        BOOL_OR(u."InheritUpHierarchy"),
        BOOL_OR(u."PropagatesToLinked"),
        u."SourceKind",
        u."SourceEntityID",
        u."SourceRecordKey",
        MAX(u."ExpiresAt")
    FROM (
        SELECT
            '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid AS "EntityID",
            i."ID" AS "RecordUUID",
            (i."ID")::text::varchar(350) AS "RecordKey",
            'User'::varchar(50) AS "PrincipalType",
            (i."RequestedByUserID")::uuid AS "PrincipalID",
            TRUE AS "CanRead",
            TRUE AS "CanUpdate",
            FALSE AS "CanDelete",
            FALSE AS "CanShare",
            CAST(0 AS SMALLINT) AS "MaxVisibilityTier",
            FALSE AS "InheritUpHierarchy",
            TRUE AS "PropagatesToLinked",
            'Owner'::varchar(30) AS "SourceKind",
            '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid AS "SourceEntityID",
            (i."ID")::text::varchar(250) AS "SourceRecordKey",
            NULL::timestamptz AS "ExpiresAt"
        FROM new_tbl AS i
        WHERE i."ID" IS NOT NULL
  AND char_length((i."ID")::text) > 0
  AND (i."RequestedByUserID")::uuid IS NOT NULL
        UNION ALL
        SELECT
            '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid AS "EntityID",
            i."ThreadID" AS "RecordUUID",
            (i."ThreadID")::text::varchar(350) AS "RecordKey",
            'User'::varchar(50) AS "PrincipalType",
            (i."RequestedByUserID")::uuid AS "PrincipalID",
            TRUE AS "CanRead",
            TRUE AS "CanUpdate",
            FALSE AS "CanDelete",
            FALSE AS "CanShare",
            CAST(0 AS SMALLINT) AS "MaxVisibilityTier",
            FALSE AS "InheritUpHierarchy",
            TRUE AS "PropagatesToLinked",
            'Team'::varchar(30) AS "SourceKind",
            '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid AS "SourceEntityID",
            (i."ID")::text::varchar(250) AS "SourceRecordKey",
            NULL::timestamptz AS "ExpiresAt"
        FROM new_tbl AS i
        WHERE i."ThreadID" IS NOT NULL
  AND char_length((i."ThreadID")::text) > 0
  AND EXISTS (SELECT 1 FROM "${flyway:defaultSchema}"."SecureThread" AS st WHERE st."ID" = i."ThreadID" AND st."IsDeleted" = FALSE)
  AND (i."RequestedByUserID")::uuid IS NOT NULL
    ) AS u
    GROUP BY u."EntityID", u."RecordUUID", u."RecordKey", u."PrincipalType", u."PrincipalID", u."SourceKind", u."SourceEntityID", u."SourceRecordKey";

    RETURN NULL;
END;
$fn$;

COMMENT ON FUNCTION "${flyway:defaultSchema}"."trgFileRequest_ProjectEntityAccessPolicy_func"() IS '@mj-rls-policy-hash: f83ad4c7317b778b2b3d87ad9d9333ee9a3081a42da277e789bddecd39cf451d';

REVOKE ALL ON FUNCTION "${flyway:defaultSchema}"."trgFileRequest_ProjectEntityAccessPolicy_func"() FROM PUBLIC;

DROP TRIGGER IF EXISTS "trgFileRequest_ProjectEntityAccessPolicy_ins" ON "${flyway:defaultSchema}"."FileRequest";

DROP TRIGGER IF EXISTS "trgFileRequest_ProjectEntityAccessPolicy_upd" ON "${flyway:defaultSchema}"."FileRequest";

DROP TRIGGER IF EXISTS "trgFileRequest_ProjectEntityAccessPolicy_del" ON "${flyway:defaultSchema}"."FileRequest";

CREATE TRIGGER "trgFileRequest_ProjectEntityAccessPolicy_ins"
AFTER INSERT ON "${flyway:defaultSchema}"."FileRequest"
REFERENCING NEW TABLE AS new_tbl
FOR EACH STATEMENT
EXECUTE FUNCTION "${flyway:defaultSchema}"."trgFileRequest_ProjectEntityAccessPolicy_func"();

CREATE TRIGGER "trgFileRequest_ProjectEntityAccessPolicy_upd"
AFTER UPDATE ON "${flyway:defaultSchema}"."FileRequest"
REFERENCING OLD TABLE AS old_tbl NEW TABLE AS new_tbl
FOR EACH STATEMENT
EXECUTE FUNCTION "${flyway:defaultSchema}"."trgFileRequest_ProjectEntityAccessPolicy_func"();

CREATE TRIGGER "trgFileRequest_ProjectEntityAccessPolicy_del"
AFTER DELETE ON "${flyway:defaultSchema}"."FileRequest"
REFERENCING OLD TABLE AS old_tbl
FOR EACH STATEMENT
EXECUTE FUNCTION "${flyway:defaultSchema}"."trgFileRequest_ProjectEntityAccessPolicy_func"();

DO $mj_rls_priv$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'mj_rls_bypass') THEN
        GRANT USAGE ON SCHEMA "${flyway:defaultSchema}" TO "mj_rls_bypass";
        GRANT SELECT ON "${flyway:defaultSchema}"."FileRequest" TO "mj_rls_bypass";
        IF pg_has_role(current_user, 'mj_rls_bypass', 'MEMBER') THEN
            ALTER FUNCTION "${flyway:defaultSchema}"."trgFileRequest_ProjectEntityAccessPolicy_func"() OWNER TO "mj_rls_bypass";
        END IF;
    END IF;
END $mj_rls_priv$;

CREATE OR REPLACE FUNCTION "${flyway:defaultSchema}"."trgPortalSession_ProjectEntityAccessPolicy_func"()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, "${mjSchema}", "${flyway:defaultSchema}", pg_temp
AS $fn$
-- @mj-rls-policy-hash: 7d3bfc2a99b05739f2fc3bdcb9f5fe07cbd035ed3007ec8af898d7620483db4f
BEGIN
    IF TG_OP = 'DELETE' THEN
        DELETE FROM "${mjSchema}"."RecordAccessGrant" AS rag
        WHERE rag."SourceEntityID" = '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'::uuid
          AND rag."SourceKind" IN ('Owner')
          AND rag."SourceRecordKey" IN (SELECT DISTINCT (o."ID")::text FROM old_tbl AS o);
        DELETE FROM "${mjSchema}"."RecordAccessGrant" AS rag
        WHERE rag."SourceEntityID" = '2B2E8762-39B4-488D-953C-BA1169E774D1'::uuid
          AND rag."SourceKind" = 'Owner'
          AND rag."RecordUUID" IN (
              SELECT pml."ID" FROM "${flyway:defaultSchema}"."PortalMagicLink" AS pml
              INNER JOIN old_tbl AS o ON o."ID" = pml."PortalSessionID"
          );
        RETURN NULL;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        IF NOT EXISTS (
            SELECT 1 FROM new_tbl AS n INNER JOIN old_tbl AS o ON n."ID" = o."ID" WHERE n."ContactID" IS DISTINCT FROM o."ContactID" OR n."ExpiresAt" IS DISTINCT FROM o."ExpiresAt" OR n."ID" IS DISTINCT FROM o."ID" OR n."Status" IS DISTINCT FROM o."Status"
        ) THEN
            RETURN NULL;
        END IF;
        DELETE FROM "${mjSchema}"."RecordAccessGrant" AS rag
        WHERE rag."SourceEntityID" = '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'::uuid
          AND rag."SourceKind" IN ('Owner')
          AND rag."SourceRecordKey" IN (
              SELECT (o."ID")::text FROM old_tbl AS o
              UNION
              SELECT (n."ID")::text FROM new_tbl AS n
          );
    ELSE
        DELETE FROM "${mjSchema}"."RecordAccessGrant" AS rag
        WHERE rag."SourceEntityID" = '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'::uuid
          AND rag."SourceKind" IN ('Owner')
          AND rag."SourceRecordKey" IN (SELECT DISTINCT (n."ID")::text FROM new_tbl AS n);
    END IF;

    INSERT INTO "${mjSchema}"."RecordAccessGrant"
        ("EntityID", "RecordUUID", "RecordKey", "PrincipalType", "PrincipalID",
         "CanRead", "CanUpdate", "CanDelete", "CanShare",
         "MaxVisibilityTier", "InheritUpHierarchy", "PropagatesToLinked",
         "SourceKind", "SourceEntityID", "SourceRecordKey", "ExpiresAt")
    SELECT
        u."EntityID",
        u."RecordUUID",
        u."RecordKey",
        u."PrincipalType",
        u."PrincipalID",
        BOOL_OR(u."CanRead"),
        BOOL_OR(u."CanUpdate"),
        BOOL_OR(u."CanDelete"),
        BOOL_OR(u."CanShare"),
        CAST(MAX(u."MaxVisibilityTier") AS SMALLINT),
        BOOL_OR(u."InheritUpHierarchy"),
        BOOL_OR(u."PropagatesToLinked"),
        u."SourceKind",
        u."SourceEntityID",
        u."SourceRecordKey",
        MAX(u."ExpiresAt")
    FROM (
        SELECT
            '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'::uuid AS "EntityID",
            i."ID" AS "RecordUUID",
            (i."ID")::text::varchar(350) AS "RecordKey",
            'Person'::varchar(50) AS "PrincipalType",
            (i."ContactID")::uuid AS "PrincipalID",
            TRUE AS "CanRead",
            FALSE AS "CanUpdate",
            FALSE AS "CanDelete",
            FALSE AS "CanShare",
            CAST(0 AS SMALLINT) AS "MaxVisibilityTier",
            FALSE AS "InheritUpHierarchy",
            FALSE AS "PropagatesToLinked",
            'Owner'::varchar(30) AS "SourceKind",
            '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'::uuid AS "SourceEntityID",
            (i."ID")::text::varchar(250) AS "SourceRecordKey",
            i."ExpiresAt" AS "ExpiresAt"
        FROM new_tbl AS i
        WHERE i."ID" IS NOT NULL
  AND char_length((i."ID")::text) > 0
  AND (i."ContactID")::uuid IS NOT NULL
  AND (i."Status" = 'Active')
    ) AS u
    GROUP BY u."EntityID", u."RecordUUID", u."RecordKey", u."PrincipalType", u."PrincipalID", u."SourceKind", u."SourceEntityID", u."SourceRecordKey";

    -- Cascade-refresh PortalMagicLink grants when parent PortalSession status/expiry/contact changes
    DELETE FROM "${mjSchema}"."RecordAccessGrant" AS rag
    WHERE rag."SourceEntityID" = '2B2E8762-39B4-488D-953C-BA1169E774D1'::uuid
      AND rag."SourceKind" = 'Owner'
      AND rag."RecordUUID" IN (
          SELECT pml."ID" FROM "${flyway:defaultSchema}"."PortalMagicLink" AS pml
          INNER JOIN new_tbl AS n ON n."ID" = pml."PortalSessionID"
      );

    INSERT INTO "${mjSchema}"."RecordAccessGrant"
        ("EntityID", "RecordUUID", "RecordKey", "PrincipalType", "PrincipalID",
         "CanRead", "CanUpdate", "CanDelete", "CanShare",
         "MaxVisibilityTier", "InheritUpHierarchy", "PropagatesToLinked",
         "SourceKind", "SourceEntityID", "SourceRecordKey", "ExpiresAt")
    SELECT
        '2B2E8762-39B4-488D-953C-BA1169E774D1'::uuid, pml."ID", LOWER(pml."ID"::text),
        'Person', ps."ContactID", TRUE, FALSE, FALSE, FALSE, 0, FALSE, FALSE,
        'Owner', '2B2E8762-39B4-488D-953C-BA1169E774D1'::uuid, LOWER(pml."ID"::text),
        LEAST(ps."ExpiresAt", pml."ExpiresAt")
    FROM "${flyway:defaultSchema}"."PortalMagicLink" AS pml
    INNER JOIN new_tbl AS ps ON ps."ID" = pml."PortalSessionID"
    WHERE pml."Status" = 'Pending' AND ps."Status" = 'Active' AND ps."ContactID" IS NOT NULL;

    RETURN NULL;
END;
$fn$;

COMMENT ON FUNCTION "${flyway:defaultSchema}"."trgPortalSession_ProjectEntityAccessPolicy_func"() IS '@mj-rls-policy-hash: 7d3bfc2a99b05739f2fc3bdcb9f5fe07cbd035ed3007ec8af898d7620483db4f';

REVOKE ALL ON FUNCTION "${flyway:defaultSchema}"."trgPortalSession_ProjectEntityAccessPolicy_func"() FROM PUBLIC;

DROP TRIGGER IF EXISTS "trgPortalSession_ProjectEntityAccessPolicy_ins" ON "${flyway:defaultSchema}"."PortalSession";

DROP TRIGGER IF EXISTS "trgPortalSession_ProjectEntityAccessPolicy_upd" ON "${flyway:defaultSchema}"."PortalSession";

DROP TRIGGER IF EXISTS "trgPortalSession_ProjectEntityAccessPolicy_del" ON "${flyway:defaultSchema}"."PortalSession";

CREATE TRIGGER "trgPortalSession_ProjectEntityAccessPolicy_ins"
AFTER INSERT ON "${flyway:defaultSchema}"."PortalSession"
REFERENCING NEW TABLE AS new_tbl
FOR EACH STATEMENT
EXECUTE FUNCTION "${flyway:defaultSchema}"."trgPortalSession_ProjectEntityAccessPolicy_func"();

CREATE TRIGGER "trgPortalSession_ProjectEntityAccessPolicy_upd"
AFTER UPDATE ON "${flyway:defaultSchema}"."PortalSession"
REFERENCING OLD TABLE AS old_tbl NEW TABLE AS new_tbl
FOR EACH STATEMENT
EXECUTE FUNCTION "${flyway:defaultSchema}"."trgPortalSession_ProjectEntityAccessPolicy_func"();

CREATE TRIGGER "trgPortalSession_ProjectEntityAccessPolicy_del"
AFTER DELETE ON "${flyway:defaultSchema}"."PortalSession"
REFERENCING OLD TABLE AS old_tbl
FOR EACH STATEMENT
EXECUTE FUNCTION "${flyway:defaultSchema}"."trgPortalSession_ProjectEntityAccessPolicy_func"();

DO $mj_rls_priv$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'mj_rls_bypass') THEN
        GRANT USAGE ON SCHEMA "${flyway:defaultSchema}" TO "mj_rls_bypass";
        GRANT SELECT ON "${flyway:defaultSchema}"."PortalSession" TO "mj_rls_bypass";
        IF pg_has_role(current_user, 'mj_rls_bypass', 'MEMBER') THEN
            ALTER FUNCTION "${flyway:defaultSchema}"."trgPortalSession_ProjectEntityAccessPolicy_func"() OWNER TO "mj_rls_bypass";
        END IF;
    END IF;
END $mj_rls_priv$;

CREATE OR REPLACE FUNCTION "${flyway:defaultSchema}"."trgSecureMessage_ProjectEntityAccessPolicy_func"()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, "${mjSchema}", "${flyway:defaultSchema}", pg_temp
AS $fn$
-- @mj-rls-policy-hash: c266b71833598c6dae8205f9ae72280f7abcb2bec773b1e9b48f5f69e733713a
BEGIN
    IF TG_OP = 'DELETE' THEN
        DELETE FROM "${mjSchema}"."RecordAccessGrant" AS rag
        WHERE rag."SourceEntityID" = '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid
          AND rag."SourceKind" IN ('Owner', 'Team')
          AND rag."SourceRecordKey" IN (SELECT DISTINCT (o."ID")::text FROM old_tbl AS o);
        RETURN NULL;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        IF NOT EXISTS (
            SELECT 1 FROM new_tbl AS n INNER JOIN old_tbl AS o ON n."ID" = o."ID" WHERE n."ID" IS DISTINCT FROM o."ID" OR n."PersonID" IS DISTINCT FROM o."PersonID" OR n."ThreadID" IS DISTINCT FROM o."ThreadID"
        ) THEN
            RETURN NULL;
        END IF;
        DELETE FROM "${mjSchema}"."RecordAccessGrant" AS rag
        WHERE rag."SourceEntityID" = '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid
          AND rag."SourceKind" IN ('Owner', 'Team')
          AND rag."SourceRecordKey" IN (
              SELECT (o."ID")::text FROM old_tbl AS o
              UNION
              SELECT (n."ID")::text FROM new_tbl AS n
          );
    ELSE
        DELETE FROM "${mjSchema}"."RecordAccessGrant" AS rag
        WHERE rag."SourceEntityID" = '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid
          AND rag."SourceKind" IN ('Owner', 'Team')
          AND rag."SourceRecordKey" IN (SELECT DISTINCT (n."ID")::text FROM new_tbl AS n);
    END IF;

    INSERT INTO "${mjSchema}"."RecordAccessGrant"
        ("EntityID", "RecordUUID", "RecordKey", "PrincipalType", "PrincipalID",
         "CanRead", "CanUpdate", "CanDelete", "CanShare",
         "MaxVisibilityTier", "InheritUpHierarchy", "PropagatesToLinked",
         "SourceKind", "SourceEntityID", "SourceRecordKey", "ExpiresAt")
    SELECT
        u."EntityID",
        u."RecordUUID",
        u."RecordKey",
        u."PrincipalType",
        u."PrincipalID",
        BOOL_OR(u."CanRead"),
        BOOL_OR(u."CanUpdate"),
        BOOL_OR(u."CanDelete"),
        BOOL_OR(u."CanShare"),
        CAST(MAX(u."MaxVisibilityTier") AS SMALLINT),
        BOOL_OR(u."InheritUpHierarchy"),
        BOOL_OR(u."PropagatesToLinked"),
        u."SourceKind",
        u."SourceEntityID",
        u."SourceRecordKey",
        MAX(u."ExpiresAt")
    FROM (
        SELECT
            '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid AS "EntityID",
            i."ID" AS "RecordUUID",
            (i."ID")::text::varchar(350) AS "RecordKey",
            'Person'::varchar(50) AS "PrincipalType",
            (i."PersonID")::uuid AS "PrincipalID",
            TRUE AS "CanRead",
            FALSE AS "CanUpdate",
            FALSE AS "CanDelete",
            FALSE AS "CanShare",
            CAST(0 AS SMALLINT) AS "MaxVisibilityTier",
            FALSE AS "InheritUpHierarchy",
            TRUE AS "PropagatesToLinked",
            'Owner'::varchar(30) AS "SourceKind",
            '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid AS "SourceEntityID",
            (i."ID")::text::varchar(250) AS "SourceRecordKey",
            NULL::timestamptz AS "ExpiresAt"
        FROM new_tbl AS i
        WHERE i."ID" IS NOT NULL
  AND char_length((i."ID")::text) > 0
  AND (i."PersonID")::uuid IS NOT NULL
        UNION ALL
        SELECT
            '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid AS "EntityID",
            i."ThreadID" AS "RecordUUID",
            (i."ThreadID")::text::varchar(350) AS "RecordKey",
            'Person'::varchar(50) AS "PrincipalType",
            (i."PersonID")::uuid AS "PrincipalID",
            TRUE AS "CanRead",
            TRUE AS "CanUpdate",
            FALSE AS "CanDelete",
            FALSE AS "CanShare",
            CAST(0 AS SMALLINT) AS "MaxVisibilityTier",
            FALSE AS "InheritUpHierarchy",
            TRUE AS "PropagatesToLinked",
            'Team'::varchar(30) AS "SourceKind",
            '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid AS "SourceEntityID",
            (i."ID")::text::varchar(250) AS "SourceRecordKey",
            NULL::timestamptz AS "ExpiresAt"
        FROM new_tbl AS i
        WHERE i."ThreadID" IS NOT NULL
  AND char_length((i."ThreadID")::text) > 0
  AND EXISTS (SELECT 1 FROM "${flyway:defaultSchema}"."SecureThread" AS st WHERE st."ID" = i."ThreadID" AND st."IsDeleted" = FALSE)
  AND (i."PersonID")::uuid IS NOT NULL
    ) AS u
    GROUP BY u."EntityID", u."RecordUUID", u."RecordKey", u."PrincipalType", u."PrincipalID", u."SourceKind", u."SourceEntityID", u."SourceRecordKey";

    RETURN NULL;
END;
$fn$;

COMMENT ON FUNCTION "${flyway:defaultSchema}"."trgSecureMessage_ProjectEntityAccessPolicy_func"() IS '@mj-rls-policy-hash: c266b71833598c6dae8205f9ae72280f7abcb2bec773b1e9b48f5f69e733713a';

REVOKE ALL ON FUNCTION "${flyway:defaultSchema}"."trgSecureMessage_ProjectEntityAccessPolicy_func"() FROM PUBLIC;

DROP TRIGGER IF EXISTS "trgSecureMessage_ProjectEntityAccessPolicy_ins" ON "${flyway:defaultSchema}"."SecureMessage";

DROP TRIGGER IF EXISTS "trgSecureMessage_ProjectEntityAccessPolicy_upd" ON "${flyway:defaultSchema}"."SecureMessage";

DROP TRIGGER IF EXISTS "trgSecureMessage_ProjectEntityAccessPolicy_del" ON "${flyway:defaultSchema}"."SecureMessage";

CREATE TRIGGER "trgSecureMessage_ProjectEntityAccessPolicy_ins"
AFTER INSERT ON "${flyway:defaultSchema}"."SecureMessage"
REFERENCING NEW TABLE AS new_tbl
FOR EACH STATEMENT
EXECUTE FUNCTION "${flyway:defaultSchema}"."trgSecureMessage_ProjectEntityAccessPolicy_func"();

CREATE TRIGGER "trgSecureMessage_ProjectEntityAccessPolicy_upd"
AFTER UPDATE ON "${flyway:defaultSchema}"."SecureMessage"
REFERENCING OLD TABLE AS old_tbl NEW TABLE AS new_tbl
FOR EACH STATEMENT
EXECUTE FUNCTION "${flyway:defaultSchema}"."trgSecureMessage_ProjectEntityAccessPolicy_func"();

CREATE TRIGGER "trgSecureMessage_ProjectEntityAccessPolicy_del"
AFTER DELETE ON "${flyway:defaultSchema}"."SecureMessage"
REFERENCING OLD TABLE AS old_tbl
FOR EACH STATEMENT
EXECUTE FUNCTION "${flyway:defaultSchema}"."trgSecureMessage_ProjectEntityAccessPolicy_func"();

DO $mj_rls_priv$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'mj_rls_bypass') THEN
        GRANT USAGE ON SCHEMA "${flyway:defaultSchema}" TO "mj_rls_bypass";
        GRANT SELECT ON "${flyway:defaultSchema}"."SecureMessage" TO "mj_rls_bypass";
        IF pg_has_role(current_user, 'mj_rls_bypass', 'MEMBER') THEN
            ALTER FUNCTION "${flyway:defaultSchema}"."trgSecureMessage_ProjectEntityAccessPolicy_func"() OWNER TO "mj_rls_bypass";
        END IF;
    END IF;
END $mj_rls_priv$;

CREATE OR REPLACE FUNCTION "${flyway:defaultSchema}"."trgSecureThread_ProjectEntityAccessPolicy_func"()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, "${mjSchema}", "${flyway:defaultSchema}", pg_temp
AS $fn$
-- @mj-rls-policy-hash: b273db0ee5324d469d490e58f9216727f74f0ef529e4050956cba1248c5b7395
BEGIN
    IF TG_OP = 'DELETE' THEN
        DELETE FROM "${mjSchema}"."RecordAccessGrant" AS rag
        WHERE rag."EntityID" = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid
          AND rag."SourceKind" IN ('Owner', 'Team')
          AND rag."RecordKey" IN (SELECT DISTINCT LOWER(o."ID"::text) FROM old_tbl AS o);
        RETURN NULL;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        IF NOT EXISTS (
            SELECT 1 FROM new_tbl AS n INNER JOIN old_tbl AS o ON n."ID" = o."ID" WHERE n."ContactID" IS DISTINCT FROM o."ContactID" OR n."CreatedByUserID" IS DISTINCT FROM o."CreatedByUserID" OR n."ID" IS DISTINCT FROM o."ID" OR n."IsDeleted" IS DISTINCT FROM o."IsDeleted"
        ) THEN
            RETURN NULL;
        END IF;
        DELETE FROM "${mjSchema}"."RecordAccessGrant" AS rag
        WHERE rag."SourceEntityID" = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid
          AND rag."SourceKind" IN ('Owner')
          AND rag."SourceRecordKey" IN (
              SELECT (o."ID")::text FROM old_tbl AS o
              UNION
              SELECT (n."ID")::text FROM new_tbl AS n
          );
    ELSE
        DELETE FROM "${mjSchema}"."RecordAccessGrant" AS rag
        WHERE rag."SourceEntityID" = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid
          AND rag."SourceKind" IN ('Owner')
          AND rag."SourceRecordKey" IN (SELECT DISTINCT (n."ID")::text FROM new_tbl AS n);
    END IF;

    INSERT INTO "${mjSchema}"."RecordAccessGrant"
        ("EntityID", "RecordUUID", "RecordKey", "PrincipalType", "PrincipalID",
         "CanRead", "CanUpdate", "CanDelete", "CanShare",
         "MaxVisibilityTier", "InheritUpHierarchy", "PropagatesToLinked",
         "SourceKind", "SourceEntityID", "SourceRecordKey", "ExpiresAt")
    SELECT
        u."EntityID",
        u."RecordUUID",
        u."RecordKey",
        u."PrincipalType",
        u."PrincipalID",
        BOOL_OR(u."CanRead"),
        BOOL_OR(u."CanUpdate"),
        BOOL_OR(u."CanDelete"),
        BOOL_OR(u."CanShare"),
        CAST(MAX(u."MaxVisibilityTier") AS SMALLINT),
        BOOL_OR(u."InheritUpHierarchy"),
        BOOL_OR(u."PropagatesToLinked"),
        u."SourceKind",
        u."SourceEntityID",
        u."SourceRecordKey",
        MAX(u."ExpiresAt")
    FROM (
        SELECT
            '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid AS "EntityID",
            i."ID" AS "RecordUUID",
            (i."ID")::text::varchar(350) AS "RecordKey",
            'User'::varchar(50) AS "PrincipalType",
            (i."CreatedByUserID")::uuid AS "PrincipalID",
            TRUE AS "CanRead",
            TRUE AS "CanUpdate",
            FALSE AS "CanDelete",
            FALSE AS "CanShare",
            CAST(0 AS SMALLINT) AS "MaxVisibilityTier",
            FALSE AS "InheritUpHierarchy",
            TRUE AS "PropagatesToLinked",
            'Owner'::varchar(30) AS "SourceKind",
            '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid AS "SourceEntityID",
            (i."ID")::text::varchar(250) AS "SourceRecordKey",
            NULL::timestamptz AS "ExpiresAt"
        FROM new_tbl AS i
        WHERE i."ID" IS NOT NULL
  AND char_length((i."ID")::text) > 0
  AND (i."CreatedByUserID")::uuid IS NOT NULL
  AND (i."IsDeleted" = FALSE)
        UNION ALL
        SELECT
            '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid AS "EntityID",
            i."ID" AS "RecordUUID",
            (i."ID")::text::varchar(350) AS "RecordKey",
            'Person'::varchar(50) AS "PrincipalType",
            (i."ContactID")::uuid AS "PrincipalID",
            TRUE AS "CanRead",
            TRUE AS "CanUpdate",
            FALSE AS "CanDelete",
            FALSE AS "CanShare",
            CAST(0 AS SMALLINT) AS "MaxVisibilityTier",
            FALSE AS "InheritUpHierarchy",
            TRUE AS "PropagatesToLinked",
            'Owner'::varchar(30) AS "SourceKind",
            '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid AS "SourceEntityID",
            (i."ID")::text::varchar(250) AS "SourceRecordKey",
            NULL::timestamptz AS "ExpiresAt"
        FROM new_tbl AS i
        WHERE i."ID" IS NOT NULL
  AND char_length((i."ID")::text) > 0
  AND (i."ContactID")::uuid IS NOT NULL
  AND (i."IsDeleted" = FALSE)
    ) AS u
    GROUP BY u."EntityID", u."RecordUUID", u."RecordKey", u."PrincipalType", u."PrincipalID", u."SourceKind", u."SourceEntityID", u."SourceRecordKey";

    -- Purge ALL Owner and Team grants on soft-deleted SecureThreads
    DELETE FROM "${mjSchema}"."RecordAccessGrant" AS rag
    WHERE rag."EntityID" = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid
      AND rag."SourceKind" IN ('Owner', 'Team')
      AND rag."RecordKey" IN (SELECT DISTINCT LOWER(n."ID"::text) FROM new_tbl AS n WHERE n."IsDeleted" = TRUE);

    RETURN NULL;
END;
$fn$;

COMMENT ON FUNCTION "${flyway:defaultSchema}"."trgSecureThread_ProjectEntityAccessPolicy_func"() IS '@mj-rls-policy-hash: b273db0ee5324d469d490e58f9216727f74f0ef529e4050956cba1248c5b7395';

REVOKE ALL ON FUNCTION "${flyway:defaultSchema}"."trgSecureThread_ProjectEntityAccessPolicy_func"() FROM PUBLIC;

DROP TRIGGER IF EXISTS "trgSecureThread_ProjectEntityAccessPolicy_ins" ON "${flyway:defaultSchema}"."SecureThread";

DROP TRIGGER IF EXISTS "trgSecureThread_ProjectEntityAccessPolicy_upd" ON "${flyway:defaultSchema}"."SecureThread";

DROP TRIGGER IF EXISTS "trgSecureThread_ProjectEntityAccessPolicy_del" ON "${flyway:defaultSchema}"."SecureThread";

CREATE TRIGGER "trgSecureThread_ProjectEntityAccessPolicy_ins"
AFTER INSERT ON "${flyway:defaultSchema}"."SecureThread"
REFERENCING NEW TABLE AS new_tbl
FOR EACH STATEMENT
EXECUTE FUNCTION "${flyway:defaultSchema}"."trgSecureThread_ProjectEntityAccessPolicy_func"();

CREATE TRIGGER "trgSecureThread_ProjectEntityAccessPolicy_upd"
AFTER UPDATE ON "${flyway:defaultSchema}"."SecureThread"
REFERENCING OLD TABLE AS old_tbl NEW TABLE AS new_tbl
FOR EACH STATEMENT
EXECUTE FUNCTION "${flyway:defaultSchema}"."trgSecureThread_ProjectEntityAccessPolicy_func"();

CREATE TRIGGER "trgSecureThread_ProjectEntityAccessPolicy_del"
AFTER DELETE ON "${flyway:defaultSchema}"."SecureThread"
REFERENCING OLD TABLE AS old_tbl
FOR EACH STATEMENT
EXECUTE FUNCTION "${flyway:defaultSchema}"."trgSecureThread_ProjectEntityAccessPolicy_func"();

DO $mj_rls_priv$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'mj_rls_bypass') THEN
        GRANT USAGE ON SCHEMA "${flyway:defaultSchema}" TO "mj_rls_bypass";
        GRANT SELECT ON "${flyway:defaultSchema}"."SecureThread" TO "mj_rls_bypass";
        IF pg_has_role(current_user, 'mj_rls_bypass', 'MEMBER') THEN
            ALTER FUNCTION "${flyway:defaultSchema}"."trgSecureThread_ProjectEntityAccessPolicy_func"() OWNER TO "mj_rls_bypass";
        END IF;
    END IF;
END $mj_rls_priv$;

-- Project PortalMagicLink wall-clock ExpiresAt (bounded by parent PortalSession.ExpiresAt) into __mj.RecordAccessGrant
CREATE OR REPLACE FUNCTION "${flyway:defaultSchema}"."trgPortalMagicLink_ProjectEntityAccessPolicy_func"()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, "${mjSchema}", "${flyway:defaultSchema}", pg_temp
AS $fn$
BEGIN
    IF TG_OP = 'DELETE' THEN
        DELETE FROM "${mjSchema}"."RecordAccessGrant" AS rag
        WHERE rag."SourceEntityID" = '2B2E8762-39B4-488D-953C-BA1169E774D1'::uuid
          AND rag."SourceKind" = 'Owner'
          AND rag."SourceRecordKey" IN (SELECT LOWER(o."ID"::text) FROM old_tbl AS o);
        RETURN NULL;
    END IF;
    IF TG_OP = 'UPDATE' AND NOT EXISTS (
        SELECT 1 FROM new_tbl AS n INNER JOIN old_tbl AS o ON n."ID" = o."ID"
        WHERE n."ID" IS DISTINCT FROM o."ID"
           OR n."PortalSessionID" IS DISTINCT FROM o."PortalSessionID"
           OR n."Status" IS DISTINCT FROM o."Status"
           OR n."ExpiresAt" IS DISTINCT FROM o."ExpiresAt"
    ) THEN
        RETURN NULL;
    END IF;

    DELETE FROM "${mjSchema}"."RecordAccessGrant" AS rag
    WHERE rag."SourceEntityID" = '2B2E8762-39B4-488D-953C-BA1169E774D1'::uuid
      AND rag."SourceKind" = 'Owner'
      AND rag."SourceRecordKey" IN (SELECT LOWER(n."ID"::text) FROM new_tbl AS n);

    INSERT INTO "${mjSchema}"."RecordAccessGrant"
        ("EntityID", "RecordUUID", "RecordKey", "PrincipalType", "PrincipalID",
         "CanRead", "CanUpdate", "CanDelete", "CanShare",
         "MaxVisibilityTier", "InheritUpHierarchy", "PropagatesToLinked",
         "SourceKind", "SourceEntityID", "SourceRecordKey", "ExpiresAt")
    SELECT
        '2B2E8762-39B4-488D-953C-BA1169E774D1'::uuid,
        n."ID",
        LOWER(n."ID"::text),
        'Person',
        ps."ContactID",
        TRUE, FALSE, FALSE, FALSE, 0, FALSE, FALSE,
        'Owner',
        '2B2E8762-39B4-488D-953C-BA1169E774D1'::uuid,
        LOWER(n."ID"::text),
        LEAST(ps."ExpiresAt", n."ExpiresAt")
    FROM new_tbl AS n
    INNER JOIN "${flyway:defaultSchema}"."PortalSession" AS ps ON ps."ID" = n."PortalSessionID"
    WHERE n."Status" = 'Pending'
      AND ps."Status" = 'Active'
      AND ps."ContactID" IS NOT NULL;
    RETURN NULL;
END;
$fn$;

REVOKE ALL ON FUNCTION "${flyway:defaultSchema}"."trgPortalMagicLink_ProjectEntityAccessPolicy_func"() FROM PUBLIC;

DROP TRIGGER IF EXISTS "trgPortalMagicLink_ProjectEntityAccessPolicy_ins" ON "${flyway:defaultSchema}"."PortalMagicLink";
DROP TRIGGER IF EXISTS "trgPortalMagicLink_ProjectEntityAccessPolicy_upd" ON "${flyway:defaultSchema}"."PortalMagicLink";
DROP TRIGGER IF EXISTS "trgPortalMagicLink_ProjectEntityAccessPolicy_del" ON "${flyway:defaultSchema}"."PortalMagicLink";
CREATE TRIGGER "trgPortalMagicLink_ProjectEntityAccessPolicy_ins" AFTER INSERT ON "${flyway:defaultSchema}"."PortalMagicLink" REFERENCING NEW TABLE AS new_tbl FOR EACH STATEMENT EXECUTE FUNCTION "${flyway:defaultSchema}"."trgPortalMagicLink_ProjectEntityAccessPolicy_func"();
CREATE TRIGGER "trgPortalMagicLink_ProjectEntityAccessPolicy_upd" AFTER UPDATE ON "${flyway:defaultSchema}"."PortalMagicLink" REFERENCING OLD TABLE AS old_tbl NEW TABLE AS new_tbl FOR EACH STATEMENT EXECUTE FUNCTION "${flyway:defaultSchema}"."trgPortalMagicLink_ProjectEntityAccessPolicy_func"();
CREATE TRIGGER "trgPortalMagicLink_ProjectEntityAccessPolicy_del" AFTER DELETE ON "${flyway:defaultSchema}"."PortalMagicLink" REFERENCING OLD TABLE AS old_tbl FOR EACH STATEMENT EXECUTE FUNCTION "${flyway:defaultSchema}"."trgPortalMagicLink_ProjectEntityAccessPolicy_func"();

DO $mj_rls_priv$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'mj_rls_bypass') THEN
        GRANT USAGE ON SCHEMA "${flyway:defaultSchema}" TO "mj_rls_bypass";
        GRANT SELECT ON "${flyway:defaultSchema}"."PortalMagicLink" TO "mj_rls_bypass";
        IF pg_has_role(current_user, 'mj_rls_bypass', 'MEMBER') THEN
            ALTER FUNCTION "${flyway:defaultSchema}"."trgPortalMagicLink_ProjectEntityAccessPolicy_func"() OWNER TO "mj_rls_bypass";
        END IF;
    END IF;
END $mj_rls_priv$;


-- 5. Atomic Backfill, Permission Binding & Fail-Closed RecordAccessModel Flip

DO $mj_backfill$
BEGIN

-- Backfill policy: SecureThreads: Creator User Participant
INSERT INTO "${mjSchema}"."RecordAccessGrant"
    ("EntityID", "RecordUUID", "RecordKey", "PrincipalType", "PrincipalID",
     "CanRead", "CanUpdate", "CanDelete", "CanShare",
     "MaxVisibilityTier", "InheritUpHierarchy", "PropagatesToLinked",
     "SourceKind", "SourceEntityID", "SourceRecordKey", "ExpiresAt")
SELECT
    '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid,
    s."ID",
    LOWER(s."ID"::text),
    'User',
    s."CreatedByUserID",
    TRUE, TRUE, FALSE, FALSE,
    CAST(0 AS SMALLINT),
    FALSE, TRUE,
    'Owner',
    '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid,
    LOWER(s."ID"::text),
    NULL::timestamptz
FROM "${flyway:defaultSchema}"."SecureThread" AS s
WHERE s."ID" IS NOT NULL
  AND s."CreatedByUserID" IS NOT NULL
  AND s."IsDeleted" = FALSE
  AND NOT EXISTS (
      SELECT 1 FROM "${mjSchema}"."RecordAccessGrant" AS ex
      WHERE ex."EntityID" = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid
        AND ex."RecordKey" = LOWER(s."ID"::text)
        AND ex."PrincipalType" = 'User'
        AND ex."PrincipalID" = s."CreatedByUserID"
        AND ex."SourceKind" = 'Owner'
        AND ex."SourceEntityID" = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid
        AND ex."SourceRecordKey" = LOWER(s."ID"::text)
  );

-- Backfill policy: SecureThreads: Contact Person Participant
INSERT INTO "${mjSchema}"."RecordAccessGrant"
    ("EntityID", "RecordUUID", "RecordKey", "PrincipalType", "PrincipalID",
     "CanRead", "CanUpdate", "CanDelete", "CanShare",
     "MaxVisibilityTier", "InheritUpHierarchy", "PropagatesToLinked",
     "SourceKind", "SourceEntityID", "SourceRecordKey", "ExpiresAt")
SELECT
    '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid,
    s."ID",
    LOWER(s."ID"::text),
    'Person',
    s."ContactID",
    TRUE, TRUE, FALSE, FALSE,
    CAST(0 AS SMALLINT),
    FALSE, TRUE,
    'Owner',
    '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid,
    LOWER(s."ID"::text),
    NULL::timestamptz
FROM "${flyway:defaultSchema}"."SecureThread" AS s
WHERE s."ID" IS NOT NULL
  AND s."ContactID" IS NOT NULL
  AND s."IsDeleted" = FALSE
  AND NOT EXISTS (
      SELECT 1 FROM "${mjSchema}"."RecordAccessGrant" AS ex
      WHERE ex."EntityID" = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid
        AND ex."RecordKey" = LOWER(s."ID"::text)
        AND ex."PrincipalType" = 'Person'
        AND ex."PrincipalID" = s."ContactID"
        AND ex."SourceKind" = 'Owner'
        AND ex."SourceEntityID" = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid
        AND ex."SourceRecordKey" = LOWER(s."ID"::text)
  );

-- Backfill policy: SecureThreads: Message Sender Participant
INSERT INTO "${mjSchema}"."RecordAccessGrant"
    ("EntityID", "RecordUUID", "RecordKey", "PrincipalType", "PrincipalID",
     "CanRead", "CanUpdate", "CanDelete", "CanShare",
     "MaxVisibilityTier", "InheritUpHierarchy", "PropagatesToLinked",
     "SourceKind", "SourceEntityID", "SourceRecordKey", "ExpiresAt")
SELECT
    '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid,
    s."ThreadID",
    LOWER(s."ThreadID"::text),
    'Person',
    s."PersonID",
    TRUE, TRUE, FALSE, FALSE,
    CAST(0 AS SMALLINT),
    FALSE, TRUE,
    'Team',
    '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid,
    LOWER(s."ID"::text),
    NULL::timestamptz
FROM "${flyway:defaultSchema}"."SecureMessage" AS s
WHERE s."ThreadID" IS NOT NULL
  AND s."PersonID" IS NOT NULL
  AND EXISTS (SELECT 1 FROM "${flyway:defaultSchema}"."SecureThread" AS st WHERE st."ID" = s."ThreadID" AND st."IsDeleted" = FALSE)
  AND NOT EXISTS (
      SELECT 1 FROM "${mjSchema}"."RecordAccessGrant" AS ex
      WHERE ex."EntityID" = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid
        AND ex."RecordKey" = LOWER(s."ThreadID"::text)
        AND ex."PrincipalType" = 'Person'
        AND ex."PrincipalID" = s."PersonID"
        AND ex."SourceKind" = 'Team'
        AND ex."SourceEntityID" = '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid
        AND ex."SourceRecordKey" = LOWER(s."ID"::text)
  );

-- Backfill policy: SecureThreads: FileRequest Staff Participant
INSERT INTO "${mjSchema}"."RecordAccessGrant"
    ("EntityID", "RecordUUID", "RecordKey", "PrincipalType", "PrincipalID",
     "CanRead", "CanUpdate", "CanDelete", "CanShare",
     "MaxVisibilityTier", "InheritUpHierarchy", "PropagatesToLinked",
     "SourceKind", "SourceEntityID", "SourceRecordKey", "ExpiresAt")
SELECT
    '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid,
    s."ThreadID",
    LOWER(s."ThreadID"::text),
    'User',
    s."RequestedByUserID",
    TRUE, TRUE, FALSE, FALSE,
    CAST(0 AS SMALLINT),
    FALSE, TRUE,
    'Team',
    '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid,
    LOWER(s."ID"::text),
    NULL::timestamptz
FROM "${flyway:defaultSchema}"."FileRequest" AS s
WHERE s."ThreadID" IS NOT NULL
  AND s."RequestedByUserID" IS NOT NULL
  AND EXISTS (SELECT 1 FROM "${flyway:defaultSchema}"."SecureThread" AS st WHERE st."ID" = s."ThreadID" AND st."IsDeleted" = FALSE)
  AND NOT EXISTS (
      SELECT 1 FROM "${mjSchema}"."RecordAccessGrant" AS ex
      WHERE ex."EntityID" = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid
        AND ex."RecordKey" = LOWER(s."ThreadID"::text)
        AND ex."PrincipalType" = 'User'
        AND ex."PrincipalID" = s."RequestedByUserID"
        AND ex."SourceKind" = 'Team'
        AND ex."SourceEntityID" = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid
        AND ex."SourceRecordKey" = LOWER(s."ID"::text)
  );

-- Backfill policy: SecureMessages: Author Person
INSERT INTO "${mjSchema}"."RecordAccessGrant"
    ("EntityID", "RecordUUID", "RecordKey", "PrincipalType", "PrincipalID",
     "CanRead", "CanUpdate", "CanDelete", "CanShare",
     "MaxVisibilityTier", "InheritUpHierarchy", "PropagatesToLinked",
     "SourceKind", "SourceEntityID", "SourceRecordKey", "ExpiresAt")
SELECT
    '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid,
    s."ID",
    LOWER(s."ID"::text),
    'Person',
    s."PersonID",
    TRUE, FALSE, FALSE, FALSE,
    CAST(0 AS SMALLINT),
    FALSE, TRUE,
    'Owner',
    '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid,
    LOWER(s."ID"::text),
    NULL::timestamptz
FROM "${flyway:defaultSchema}"."SecureMessage" AS s
WHERE s."ID" IS NOT NULL
  AND s."PersonID" IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM "${mjSchema}"."RecordAccessGrant" AS ex
      WHERE ex."EntityID" = '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid
        AND ex."RecordKey" = LOWER(s."ID"::text)
        AND ex."PrincipalType" = 'Person'
        AND ex."PrincipalID" = s."PersonID"
        AND ex."SourceKind" = 'Owner'
        AND ex."SourceEntityID" = '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid
        AND ex."SourceRecordKey" = LOWER(s."ID"::text)
  );

-- Backfill policy: FileRequests: Requester User
INSERT INTO "${mjSchema}"."RecordAccessGrant"
    ("EntityID", "RecordUUID", "RecordKey", "PrincipalType", "PrincipalID",
     "CanRead", "CanUpdate", "CanDelete", "CanShare",
     "MaxVisibilityTier", "InheritUpHierarchy", "PropagatesToLinked",
     "SourceKind", "SourceEntityID", "SourceRecordKey", "ExpiresAt")
SELECT
    '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid,
    s."ID",
    LOWER(s."ID"::text),
    'User',
    s."RequestedByUserID",
    TRUE, TRUE, FALSE, FALSE,
    CAST(0 AS SMALLINT),
    FALSE, TRUE,
    'Owner',
    '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid,
    LOWER(s."ID"::text),
    NULL::timestamptz
FROM "${flyway:defaultSchema}"."FileRequest" AS s
WHERE s."ID" IS NOT NULL
  AND s."RequestedByUserID" IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM "${mjSchema}"."RecordAccessGrant" AS ex
      WHERE ex."EntityID" = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid
        AND ex."RecordKey" = LOWER(s."ID"::text)
        AND ex."PrincipalType" = 'User'
        AND ex."PrincipalID" = s."RequestedByUserID"
        AND ex."SourceKind" = 'Owner'
        AND ex."SourceEntityID" = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid
        AND ex."SourceRecordKey" = LOWER(s."ID"::text)
  );

-- Backfill policy: PortalSessions: Active Contact Owner
INSERT INTO "${mjSchema}"."RecordAccessGrant"
    ("EntityID", "RecordUUID", "RecordKey", "PrincipalType", "PrincipalID",
     "CanRead", "CanUpdate", "CanDelete", "CanShare",
     "MaxVisibilityTier", "InheritUpHierarchy", "PropagatesToLinked",
     "SourceKind", "SourceEntityID", "SourceRecordKey", "ExpiresAt")
SELECT
    '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'::uuid,
    s."ID",
    LOWER(s."ID"::text),
    'Person',
    s."ContactID",
    TRUE, FALSE, FALSE, FALSE,
    CAST(0 AS SMALLINT),
    FALSE, FALSE,
    'Owner',
    '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'::uuid,
    LOWER(s."ID"::text),
    s."ExpiresAt"
FROM "${flyway:defaultSchema}"."PortalSession" AS s
WHERE s."ID" IS NOT NULL
  AND s."ContactID" IS NOT NULL
  AND s."Status" = 'Active'
  AND NOT EXISTS (
      SELECT 1 FROM "${mjSchema}"."RecordAccessGrant" AS ex
      WHERE ex."EntityID" = '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'::uuid
        AND ex."RecordKey" = LOWER(s."ID"::text)
        AND ex."PrincipalType" = 'Person'
        AND ex."PrincipalID" = s."ContactID"
        AND ex."SourceKind" = 'Owner'
        AND ex."SourceEntityID" = '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'::uuid
        AND ex."SourceRecordKey" = LOWER(s."ID"::text)
  );

-- Backfill PortalMagicLink wall-clock ExpiresAt grants (bounded by parent PortalSession.ExpiresAt)
INSERT INTO "${mjSchema}"."RecordAccessGrant"
    ("EntityID", "RecordUUID", "RecordKey", "PrincipalType", "PrincipalID",
     "CanRead", "CanUpdate", "CanDelete", "CanShare",
     "MaxVisibilityTier", "InheritUpHierarchy", "PropagatesToLinked",
     "SourceKind", "SourceEntityID", "SourceRecordKey", "ExpiresAt")
SELECT
    '2B2E8762-39B4-488D-953C-BA1169E774D1'::uuid,
    pml."ID",
    LOWER(pml."ID"::text),
    'Person',
    ps."ContactID",
    TRUE, FALSE, FALSE, FALSE, 0, FALSE, FALSE,
    'Owner',
    '2B2E8762-39B4-488D-953C-BA1169E774D1'::uuid,
    LOWER(pml."ID"::text),
    LEAST(ps."ExpiresAt", pml."ExpiresAt")
FROM "${flyway:defaultSchema}"."PortalMagicLink" AS pml
INNER JOIN "${flyway:defaultSchema}"."PortalSession" AS ps ON ps."ID" = pml."PortalSessionID"
WHERE pml."Status" = 'Pending'
  AND ps."Status" = 'Active'
  AND ps."ContactID" IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM "${mjSchema}"."RecordAccessGrant" AS ex
      WHERE ex."EntityID" = '2B2E8762-39B4-488D-953C-BA1169E774D1'::uuid
        AND ex."RecordKey" = LOWER(pml."ID"::text)
        AND ex."PrincipalType" = 'Person'
        AND ex."PrincipalID" = ps."ContactID"
        AND ex."SourceKind" = 'Owner'
        AND ex."SourceEntityID" = '2B2E8762-39B4-488D-953C-BA1169E774D1'::uuid
        AND ex."SourceRecordKey" = LOWER(pml."ID"::text)
  );

UPDATE "${mjSchema}"."EntityPermission"
SET "ReadRLSFilterID" = '8D526161-8B1E-4455-AB5B-8ABEC6DFB85E'::uuid
WHERE "EntityID" = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid
  AND "RoleID" = 'E0AFCCEC-6A37-EF11-86D4-000D3A4E707E'::uuid
  AND ("Type" IS NULL OR "Type" = 'Allow');

UPDATE "${mjSchema}"."EntityPermission"
SET "ReadRLSFilterID" = '7EB053CE-8D23-4F0C-82D7-29AF6F4D77B9'::uuid
WHERE "EntityID" = '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'::uuid
  AND "RoleID" = 'E0AFCCEC-6A37-EF11-86D4-000D3A4E707E'::uuid
  AND ("Type" IS NULL OR "Type" = 'Allow');

UPDATE "${mjSchema}"."EntityPermission"
SET "ReadRLSFilterID" = '469B50A1-3DFE-47C2-B3B0-596599ED0257'::uuid
WHERE "EntityID" = '2B2E8762-39B4-488D-953C-BA1169E774D1'::uuid
  AND "RoleID" = 'E0AFCCEC-6A37-EF11-86D4-000D3A4E707E'::uuid
  AND ("Type" IS NULL OR "Type" = 'Allow');

UPDATE "${mjSchema}"."EntityPermission"
SET "ReadRLSFilterID" = 'FBB12C6E-4930-4DAB-A087-08CB9333D1B1'::uuid
WHERE "EntityID" = '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid
  AND "RoleID" = 'E0AFCCEC-6A37-EF11-86D4-000D3A4E707E'::uuid
  AND ("Type" IS NULL OR "Type" = 'Allow');

UPDATE "${mjSchema}"."EntityPermission"
SET "ReadRLSFilterID" = '0BC1AA87-BE2E-4DA0-AB5D-7C1C5984BB75'::uuid
WHERE "EntityID" = 'C08C5B36-FFFD-455B-849E-9481C8E1286C'::uuid
  AND "RoleID" = 'E0AFCCEC-6A37-EF11-86D4-000D3A4E707E'::uuid
  AND ("Type" IS NULL OR "Type" = 'Allow');

UPDATE "${mjSchema}"."EntityPermission"
SET "ReadRLSFilterID" = '13C7C50F-BAE5-4D30-B105-C2527B015CB0'::uuid
WHERE "EntityID" = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid
  AND "RoleID" = 'E0AFCCEC-6A37-EF11-86D4-000D3A4E707E'::uuid
  AND ("Type" IS NULL OR "Type" = 'Allow');

UPDATE "${mjSchema}"."Entity"
SET "RecordAccessModel" = 'RecordGrant'
WHERE "ID" IN ('1409049B-3E4A-4D8D-81EF-E70D9CE50A88'::uuid, '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'::uuid, '2B2E8762-39B4-488D-953C-BA1169E774D1'::uuid, '95A23EED-0C13-4D65-965C-FD40C371C870'::uuid, 'C08C5B36-FFFD-455B-849E-9481C8E1286C'::uuid, '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'::uuid);

END $mj_backfill$;
