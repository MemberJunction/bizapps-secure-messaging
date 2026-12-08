-- =============================================================================

-- Record Access & Hierarchy RLS Framework — Slice 7B (bizapps-secure-messaging)

-- =============================================================================

-- Ships:

--   1. Persisted computed RecordUUID columns + filtered indexes (where polymorphic)

--   2. Declarative __mj.EntityAccessPolicy upserts

--   3. Native/Native __mj.RowLevelSecurityFilter upserts (SQL Server + PostgreSQL)

--   4. S3-compiled Tier-1 projection & hierarchy closure triggers

--   5. Atomic backfill -> EntityPermission RLS binding -> RecordAccessModel = 'RecordGrant'

-- =============================================================================



SET ANSI_NULLS ON;

GO

SET QUOTED_IDENTIFIER ON;

GO


-- 2. Declarative EntityAccessPolicy metadata

IF NOT EXISTS (SELECT 1 FROM [${mjSchema}].[EntityAccessPolicy] WHERE [EntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88' AND [Name] = N'SecureThreads: Creator User Participant')
BEGIN
    INSERT INTO [${mjSchema}].[EntityAccessPolicy] (
        [ID], [EntityID], [Name], [Description], [PolicyKind], [SourceEntityID],
        [TargetRecordField], [PrincipalSourceType], [PrincipalIDField],
        [VisibilityField], [VisibilityTierMapJSON], [DefaultMaxVisibilityTier],
        [InheritUpHierarchy], [PropagatesToLinked], [CanRead], [CanUpdate], [CanDelete], [CanShare],
        [ParentEntityField], [ConditionRulesJSON], [IsActive], [Sequence]
    ) VALUES (
        '4870D9C4-878A-49CD-BA76-456B9581784D', '1409049B-3E4A-4D8D-81EF-E70D9CE50A88', N'SecureThreads: Creator User Participant', N'Strict participant-only Tier-0 grant for the staff creator of an active (non-deleted) SecureThread; zero reporting-chain leak.', N'Owner', '1409049B-3E4A-4D8D-81EF-E70D9CE50A88',
        N'ID', N'User', N'CreatedByUserID',
        NULL, NULL, 0,
        0, 1, 1, 1, 0, 0,
        NULL, N'[{"Field":"IsDeleted","Op":"=","Values":[false]}]', 1, 10
    );
END
ELSE
BEGIN
    UPDATE [${mjSchema}].[EntityAccessPolicy]
    SET [Description] = N'Strict participant-only Tier-0 grant for the staff creator of an active (non-deleted) SecureThread; zero reporting-chain leak.',
        [PolicyKind] = N'Owner',
        [SourceEntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88',
        [TargetRecordField] = N'ID',
        [PrincipalSourceType] = N'User',
        [PrincipalIDField] = N'CreatedByUserID',
        [VisibilityField] = NULL,
        [VisibilityTierMapJSON] = NULL,
        [DefaultMaxVisibilityTier] = 0,
        [InheritUpHierarchy] = 0,
        [PropagatesToLinked] = 1,
        [CanRead] = 1,
        [CanUpdate] = 1,
        [CanDelete] = 0,
        [CanShare] = 0,
        [ParentEntityField] = NULL,
        [ConditionRulesJSON] = N'[{"Field":"IsDeleted","Op":"=","Values":[false]}]',
        [IsActive] = 1,
        [Sequence] = 10
    WHERE [EntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88' AND [Name] = N'SecureThreads: Creator User Participant';
END;
GO

IF NOT EXISTS (SELECT 1 FROM [${mjSchema}].[EntityAccessPolicy] WHERE [EntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88' AND [Name] = N'SecureThreads: Contact Person Participant')
BEGIN
    INSERT INTO [${mjSchema}].[EntityAccessPolicy] (
        [ID], [EntityID], [Name], [Description], [PolicyKind], [SourceEntityID],
        [TargetRecordField], [PrincipalSourceType], [PrincipalIDField],
        [VisibilityField], [VisibilityTierMapJSON], [DefaultMaxVisibilityTier],
        [InheritUpHierarchy], [PropagatesToLinked], [CanRead], [CanUpdate], [CanDelete], [CanShare],
        [ParentEntityField], [ConditionRulesJSON], [IsActive], [Sequence]
    ) VALUES (
        '64C88183-47B0-454F-82B6-46F0D24D5CD9', '1409049B-3E4A-4D8D-81EF-E70D9CE50A88', N'SecureThreads: Contact Person Participant', N'Strict participant-only Tier-0 grant for the external ContactID (Person) of an active (non-deleted) SecureThread.', N'Owner', '1409049B-3E4A-4D8D-81EF-E70D9CE50A88',
        N'ID', N'Person', N'ContactID',
        NULL, NULL, 0,
        0, 1, 1, 1, 0, 0,
        NULL, N'[{"Field":"IsDeleted","Op":"=","Values":[false]}]', 1, 20
    );
END
ELSE
BEGIN
    UPDATE [${mjSchema}].[EntityAccessPolicy]
    SET [Description] = N'Strict participant-only Tier-0 grant for the external ContactID (Person) of an active (non-deleted) SecureThread.',
        [PolicyKind] = N'Owner',
        [SourceEntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88',
        [TargetRecordField] = N'ID',
        [PrincipalSourceType] = N'Person',
        [PrincipalIDField] = N'ContactID',
        [VisibilityField] = NULL,
        [VisibilityTierMapJSON] = NULL,
        [DefaultMaxVisibilityTier] = 0,
        [InheritUpHierarchy] = 0,
        [PropagatesToLinked] = 1,
        [CanRead] = 1,
        [CanUpdate] = 1,
        [CanDelete] = 0,
        [CanShare] = 0,
        [ParentEntityField] = NULL,
        [ConditionRulesJSON] = N'[{"Field":"IsDeleted","Op":"=","Values":[false]}]',
        [IsActive] = 1,
        [Sequence] = 20
    WHERE [EntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88' AND [Name] = N'SecureThreads: Contact Person Participant';
END;
GO

IF NOT EXISTS (SELECT 1 FROM [${mjSchema}].[EntityAccessPolicy] WHERE [EntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88' AND [Name] = N'SecureThreads: Message Sender Participant')
BEGIN
    INSERT INTO [${mjSchema}].[EntityAccessPolicy] (
        [ID], [EntityID], [Name], [Description], [PolicyKind], [SourceEntityID],
        [TargetRecordField], [PrincipalSourceType], [PrincipalIDField],
        [VisibilityField], [VisibilityTierMapJSON], [DefaultMaxVisibilityTier],
        [InheritUpHierarchy], [PropagatesToLinked], [CanRead], [CanUpdate], [CanDelete], [CanShare],
        [ParentEntityField], [ConditionRulesJSON], [IsActive], [Sequence]
    ) VALUES (
        'DC8713B0-DE44-470E-8FF3-55F7209089DE', '1409049B-3E4A-4D8D-81EF-E70D9CE50A88', N'SecureThreads: Message Sender Participant', N'TeamJoin projecting participating message authors (PersonID) as strict Tier-0 participants on their active (non-deleted) SecureThread.', N'TeamJoin', '95A23EED-0C13-4D65-965C-FD40C371C870',
        N'ThreadID', N'Person', N'PersonID',
        NULL, NULL, 0,
        0, 1, 1, 1, 0, 0,
        NULL, NULL, 1, 30
    );
END
ELSE
BEGIN
    UPDATE [${mjSchema}].[EntityAccessPolicy]
    SET [Description] = N'TeamJoin projecting participating message authors (PersonID) as strict Tier-0 participants on their active (non-deleted) SecureThread.',
        [PolicyKind] = N'TeamJoin',
        [SourceEntityID] = '95A23EED-0C13-4D65-965C-FD40C371C870',
        [TargetRecordField] = N'ThreadID',
        [PrincipalSourceType] = N'Person',
        [PrincipalIDField] = N'PersonID',
        [VisibilityField] = NULL,
        [VisibilityTierMapJSON] = NULL,
        [DefaultMaxVisibilityTier] = 0,
        [InheritUpHierarchy] = 0,
        [PropagatesToLinked] = 1,
        [CanRead] = 1,
        [CanUpdate] = 1,
        [CanDelete] = 0,
        [CanShare] = 0,
        [ParentEntityField] = NULL,
        [ConditionRulesJSON] = NULL,
        [IsActive] = 1,
        [Sequence] = 30
    WHERE [EntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88' AND [Name] = N'SecureThreads: Message Sender Participant';
END;
GO

IF NOT EXISTS (SELECT 1 FROM [${mjSchema}].[EntityAccessPolicy] WHERE [EntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88' AND [Name] = N'SecureThreads: FileRequest Staff Participant')
BEGIN
    INSERT INTO [${mjSchema}].[EntityAccessPolicy] (
        [ID], [EntityID], [Name], [Description], [PolicyKind], [SourceEntityID],
        [TargetRecordField], [PrincipalSourceType], [PrincipalIDField],
        [VisibilityField], [VisibilityTierMapJSON], [DefaultMaxVisibilityTier],
        [InheritUpHierarchy], [PropagatesToLinked], [CanRead], [CanUpdate], [CanDelete], [CanShare],
        [ParentEntityField], [ConditionRulesJSON], [IsActive], [Sequence]
    ) VALUES (
        '91073DFC-90B9-435E-9D53-A7CB9AF059B1', '1409049B-3E4A-4D8D-81EF-E70D9CE50A88', N'SecureThreads: FileRequest Staff Participant', N'TeamJoin projecting staff users who issued a FileRequest as strict Tier-0 participants on their active (non-deleted) SecureThread.', N'TeamJoin', '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27',
        N'ThreadID', N'User', N'RequestedByUserID',
        NULL, NULL, 0,
        0, 1, 1, 1, 0, 0,
        NULL, NULL, 1, 40
    );
END
ELSE
BEGIN
    UPDATE [${mjSchema}].[EntityAccessPolicy]
    SET [Description] = N'TeamJoin projecting staff users who issued a FileRequest as strict Tier-0 participants on their active (non-deleted) SecureThread.',
        [PolicyKind] = N'TeamJoin',
        [SourceEntityID] = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27',
        [TargetRecordField] = N'ThreadID',
        [PrincipalSourceType] = N'User',
        [PrincipalIDField] = N'RequestedByUserID',
        [VisibilityField] = NULL,
        [VisibilityTierMapJSON] = NULL,
        [DefaultMaxVisibilityTier] = 0,
        [InheritUpHierarchy] = 0,
        [PropagatesToLinked] = 1,
        [CanRead] = 1,
        [CanUpdate] = 1,
        [CanDelete] = 0,
        [CanShare] = 0,
        [ParentEntityField] = NULL,
        [ConditionRulesJSON] = NULL,
        [IsActive] = 1,
        [Sequence] = 40
    WHERE [EntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88' AND [Name] = N'SecureThreads: FileRequest Staff Participant';
END;
GO

IF NOT EXISTS (SELECT 1 FROM [${mjSchema}].[EntityAccessPolicy] WHERE [EntityID] = '95A23EED-0C13-4D65-965C-FD40C371C870' AND [Name] = N'SecureMessages: Parent Thread Inherit')
BEGIN
    INSERT INTO [${mjSchema}].[EntityAccessPolicy] (
        [ID], [EntityID], [Name], [Description], [PolicyKind], [SourceEntityID],
        [TargetRecordField], [PrincipalSourceType], [PrincipalIDField],
        [VisibilityField], [VisibilityTierMapJSON], [DefaultMaxVisibilityTier],
        [InheritUpHierarchy], [PropagatesToLinked], [CanRead], [CanUpdate], [CanDelete], [CanShare],
        [ParentEntityField], [ConditionRulesJSON], [IsActive], [Sequence]
    ) VALUES (
        'F54E1E82-3652-4119-A2E6-5297EC01CEDA', '95A23EED-0C13-4D65-965C-FD40C371C870', N'SecureMessages: Parent Thread Inherit', N'Strictly inherits participant access from the enclosing SecureThread via ThreadID.', N'ParentInherit', '1409049B-3E4A-4D8D-81EF-E70D9CE50A88',
        N'ID', NULL, NULL,
        NULL, NULL, 0,
        0, 1, 1, 1, 0, 0,
        N'ThreadID', NULL, 1, 10
    );
END
ELSE
BEGIN
    UPDATE [${mjSchema}].[EntityAccessPolicy]
    SET [Description] = N'Strictly inherits participant access from the enclosing SecureThread via ThreadID.',
        [PolicyKind] = N'ParentInherit',
        [SourceEntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88',
        [TargetRecordField] = N'ID',
        [PrincipalSourceType] = NULL,
        [PrincipalIDField] = NULL,
        [VisibilityField] = NULL,
        [VisibilityTierMapJSON] = NULL,
        [DefaultMaxVisibilityTier] = 0,
        [InheritUpHierarchy] = 0,
        [PropagatesToLinked] = 1,
        [CanRead] = 1,
        [CanUpdate] = 1,
        [CanDelete] = 0,
        [CanShare] = 0,
        [ParentEntityField] = N'ThreadID',
        [ConditionRulesJSON] = NULL,
        [IsActive] = 1,
        [Sequence] = 10
    WHERE [EntityID] = '95A23EED-0C13-4D65-965C-FD40C371C870' AND [Name] = N'SecureMessages: Parent Thread Inherit';
END;
GO

IF NOT EXISTS (SELECT 1 FROM [${mjSchema}].[EntityAccessPolicy] WHERE [EntityID] = '95A23EED-0C13-4D65-965C-FD40C371C870' AND [Name] = N'SecureMessages: Author Person')
BEGIN
    INSERT INTO [${mjSchema}].[EntityAccessPolicy] (
        [ID], [EntityID], [Name], [Description], [PolicyKind], [SourceEntityID],
        [TargetRecordField], [PrincipalSourceType], [PrincipalIDField],
        [VisibilityField], [VisibilityTierMapJSON], [DefaultMaxVisibilityTier],
        [InheritUpHierarchy], [PropagatesToLinked], [CanRead], [CanUpdate], [CanDelete], [CanShare],
        [ParentEntityField], [ConditionRulesJSON], [IsActive], [Sequence]
    ) VALUES (
        '09436210-878B-4F45-9416-92D901E6E6F0', '95A23EED-0C13-4D65-965C-FD40C371C870', N'SecureMessages: Author Person', N'Strict participant-only Tier-0 grant for the message author (PersonID).', N'Owner', '95A23EED-0C13-4D65-965C-FD40C371C870',
        N'ID', N'Person', N'PersonID',
        NULL, NULL, 0,
        0, 1, 1, 0, 0, 0,
        NULL, NULL, 1, 20
    );
END
ELSE
BEGIN
    UPDATE [${mjSchema}].[EntityAccessPolicy]
    SET [Description] = N'Strict participant-only Tier-0 grant for the message author (PersonID).',
        [PolicyKind] = N'Owner',
        [SourceEntityID] = '95A23EED-0C13-4D65-965C-FD40C371C870',
        [TargetRecordField] = N'ID',
        [PrincipalSourceType] = N'Person',
        [PrincipalIDField] = N'PersonID',
        [VisibilityField] = NULL,
        [VisibilityTierMapJSON] = NULL,
        [DefaultMaxVisibilityTier] = 0,
        [InheritUpHierarchy] = 0,
        [PropagatesToLinked] = 1,
        [CanRead] = 1,
        [CanUpdate] = 0,
        [CanDelete] = 0,
        [CanShare] = 0,
        [ParentEntityField] = NULL,
        [ConditionRulesJSON] = NULL,
        [IsActive] = 1,
        [Sequence] = 20
    WHERE [EntityID] = '95A23EED-0C13-4D65-965C-FD40C371C870' AND [Name] = N'SecureMessages: Author Person';
END;
GO

IF NOT EXISTS (SELECT 1 FROM [${mjSchema}].[EntityAccessPolicy] WHERE [EntityID] = 'C08C5B36-FFFD-455B-849E-9481C8E1286C' AND [Name] = N'MessageFiles: Parent Thread Inherit')
BEGIN
    INSERT INTO [${mjSchema}].[EntityAccessPolicy] (
        [ID], [EntityID], [Name], [Description], [PolicyKind], [SourceEntityID],
        [TargetRecordField], [PrincipalSourceType], [PrincipalIDField],
        [VisibilityField], [VisibilityTierMapJSON], [DefaultMaxVisibilityTier],
        [InheritUpHierarchy], [PropagatesToLinked], [CanRead], [CanUpdate], [CanDelete], [CanShare],
        [ParentEntityField], [ConditionRulesJSON], [IsActive], [Sequence]
    ) VALUES (
        'FDE96170-DAAF-453D-ABBF-7A8921CEC3B8', 'C08C5B36-FFFD-455B-849E-9481C8E1286C', N'MessageFiles: Parent Thread Inherit', N'Strictly inherits participant access from the enclosing SecureThread via ThreadID.', N'ParentInherit', '1409049B-3E4A-4D8D-81EF-E70D9CE50A88',
        N'ID', NULL, NULL,
        NULL, NULL, 0,
        0, 0, 1, 1, 0, 0,
        N'ThreadID', NULL, 1, 10
    );
END
ELSE
BEGIN
    UPDATE [${mjSchema}].[EntityAccessPolicy]
    SET [Description] = N'Strictly inherits participant access from the enclosing SecureThread via ThreadID.',
        [PolicyKind] = N'ParentInherit',
        [SourceEntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88',
        [TargetRecordField] = N'ID',
        [PrincipalSourceType] = NULL,
        [PrincipalIDField] = NULL,
        [VisibilityField] = NULL,
        [VisibilityTierMapJSON] = NULL,
        [DefaultMaxVisibilityTier] = 0,
        [InheritUpHierarchy] = 0,
        [PropagatesToLinked] = 0,
        [CanRead] = 1,
        [CanUpdate] = 1,
        [CanDelete] = 0,
        [CanShare] = 0,
        [ParentEntityField] = N'ThreadID',
        [ConditionRulesJSON] = NULL,
        [IsActive] = 1,
        [Sequence] = 10
    WHERE [EntityID] = 'C08C5B36-FFFD-455B-849E-9481C8E1286C' AND [Name] = N'MessageFiles: Parent Thread Inherit';
END;
GO

IF NOT EXISTS (SELECT 1 FROM [${mjSchema}].[EntityAccessPolicy] WHERE [EntityID] = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27' AND [Name] = N'FileRequests: Parent Thread Inherit')
BEGIN
    INSERT INTO [${mjSchema}].[EntityAccessPolicy] (
        [ID], [EntityID], [Name], [Description], [PolicyKind], [SourceEntityID],
        [TargetRecordField], [PrincipalSourceType], [PrincipalIDField],
        [VisibilityField], [VisibilityTierMapJSON], [DefaultMaxVisibilityTier],
        [InheritUpHierarchy], [PropagatesToLinked], [CanRead], [CanUpdate], [CanDelete], [CanShare],
        [ParentEntityField], [ConditionRulesJSON], [IsActive], [Sequence]
    ) VALUES (
        'DDE9247D-ABDC-4972-B801-D229B885BE9B', '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27', N'FileRequests: Parent Thread Inherit', N'Strictly inherits participant access from the enclosing SecureThread via ThreadID.', N'ParentInherit', '1409049B-3E4A-4D8D-81EF-E70D9CE50A88',
        N'ID', NULL, NULL,
        NULL, NULL, 0,
        0, 1, 1, 1, 0, 0,
        N'ThreadID', NULL, 1, 10
    );
END
ELSE
BEGIN
    UPDATE [${mjSchema}].[EntityAccessPolicy]
    SET [Description] = N'Strictly inherits participant access from the enclosing SecureThread via ThreadID.',
        [PolicyKind] = N'ParentInherit',
        [SourceEntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88',
        [TargetRecordField] = N'ID',
        [PrincipalSourceType] = NULL,
        [PrincipalIDField] = NULL,
        [VisibilityField] = NULL,
        [VisibilityTierMapJSON] = NULL,
        [DefaultMaxVisibilityTier] = 0,
        [InheritUpHierarchy] = 0,
        [PropagatesToLinked] = 1,
        [CanRead] = 1,
        [CanUpdate] = 1,
        [CanDelete] = 0,
        [CanShare] = 0,
        [ParentEntityField] = N'ThreadID',
        [ConditionRulesJSON] = NULL,
        [IsActive] = 1,
        [Sequence] = 10
    WHERE [EntityID] = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27' AND [Name] = N'FileRequests: Parent Thread Inherit';
END;
GO

IF NOT EXISTS (SELECT 1 FROM [${mjSchema}].[EntityAccessPolicy] WHERE [EntityID] = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27' AND [Name] = N'FileRequests: Requester User')
BEGIN
    INSERT INTO [${mjSchema}].[EntityAccessPolicy] (
        [ID], [EntityID], [Name], [Description], [PolicyKind], [SourceEntityID],
        [TargetRecordField], [PrincipalSourceType], [PrincipalIDField],
        [VisibilityField], [VisibilityTierMapJSON], [DefaultMaxVisibilityTier],
        [InheritUpHierarchy], [PropagatesToLinked], [CanRead], [CanUpdate], [CanDelete], [CanShare],
        [ParentEntityField], [ConditionRulesJSON], [IsActive], [Sequence]
    ) VALUES (
        'CC7B0A3B-9E6D-40CE-BB6B-575300B95037', '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27', N'FileRequests: Requester User', N'Strict participant-only Tier-0 grant for the requesting staff user.', N'Owner', '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27',
        N'ID', N'User', N'RequestedByUserID',
        NULL, NULL, 0,
        0, 1, 1, 1, 0, 0,
        NULL, NULL, 1, 20
    );
END
ELSE
BEGIN
    UPDATE [${mjSchema}].[EntityAccessPolicy]
    SET [Description] = N'Strict participant-only Tier-0 grant for the requesting staff user.',
        [PolicyKind] = N'Owner',
        [SourceEntityID] = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27',
        [TargetRecordField] = N'ID',
        [PrincipalSourceType] = N'User',
        [PrincipalIDField] = N'RequestedByUserID',
        [VisibilityField] = NULL,
        [VisibilityTierMapJSON] = NULL,
        [DefaultMaxVisibilityTier] = 0,
        [InheritUpHierarchy] = 0,
        [PropagatesToLinked] = 1,
        [CanRead] = 1,
        [CanUpdate] = 1,
        [CanDelete] = 0,
        [CanShare] = 0,
        [ParentEntityField] = NULL,
        [ConditionRulesJSON] = NULL,
        [IsActive] = 1,
        [Sequence] = 20
    WHERE [EntityID] = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27' AND [Name] = N'FileRequests: Requester User';
END;
GO

IF NOT EXISTS (SELECT 1 FROM [${mjSchema}].[EntityAccessPolicy] WHERE [EntityID] = '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9' AND [Name] = N'PortalSessions: Active Contact Owner')
BEGIN
    INSERT INTO [${mjSchema}].[EntityAccessPolicy] (
        [ID], [EntityID], [Name], [Description], [PolicyKind], [SourceEntityID],
        [TargetRecordField], [PrincipalSourceType], [PrincipalIDField],
        [VisibilityField], [VisibilityTierMapJSON], [DefaultMaxVisibilityTier],
        [InheritUpHierarchy], [PropagatesToLinked], [CanRead], [CanUpdate], [CanDelete], [CanShare],
        [ParentEntityField], [ConditionRulesJSON], [IsActive], [Sequence]
    ) VALUES (
        'B259C46C-72EC-4230-AD97-EFED018D6937', '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9', N'PortalSessions: Active Contact Owner', N'Strict Tier-0 grant for the owning ContactID while Status = Active with wall-clock ExpiresAt propagated into RecordAccessGrant.ExpiresAt; Expired/Revoked sessions immediately lose grants.', N'Owner', '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9',
        N'ID', N'Person', N'ContactID',
        NULL, NULL, 0,
        0, 0, 1, 0, 0, 0,
        NULL, N'[{"Field":"Status","Op":"=","Values":["Active"]}]', 1, 10
    );
END
ELSE
BEGIN
    UPDATE [${mjSchema}].[EntityAccessPolicy]
    SET [Description] = N'Strict Tier-0 grant for the owning ContactID while Status = Active with wall-clock ExpiresAt propagated into RecordAccessGrant.ExpiresAt; Expired/Revoked sessions immediately lose grants.',
        [PolicyKind] = N'Owner',
        [SourceEntityID] = '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9',
        [TargetRecordField] = N'ID',
        [PrincipalSourceType] = N'Person',
        [PrincipalIDField] = N'ContactID',
        [VisibilityField] = NULL,
        [VisibilityTierMapJSON] = NULL,
        [DefaultMaxVisibilityTier] = 0,
        [InheritUpHierarchy] = 0,
        [PropagatesToLinked] = 0,
        [CanRead] = 1,
        [CanUpdate] = 0,
        [CanDelete] = 0,
        [CanShare] = 0,
        [ParentEntityField] = NULL,
        [ConditionRulesJSON] = N'[{"Field":"Status","Op":"=","Values":["Active"]}]',
        [IsActive] = 1,
        [Sequence] = 10
    WHERE [EntityID] = '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9' AND [Name] = N'PortalSessions: Active Contact Owner';
END;
GO

IF NOT EXISTS (SELECT 1 FROM [${mjSchema}].[EntityAccessPolicy] WHERE [EntityID] = '2B2E8762-39B4-488D-953C-BA1169E774D1' AND [Name] = N'PortalMagicLinks: Active Session Inherit')
BEGIN
    INSERT INTO [${mjSchema}].[EntityAccessPolicy] (
        [ID], [EntityID], [Name], [Description], [PolicyKind], [SourceEntityID],
        [TargetRecordField], [PrincipalSourceType], [PrincipalIDField],
        [VisibilityField], [VisibilityTierMapJSON], [DefaultMaxVisibilityTier],
        [InheritUpHierarchy], [PropagatesToLinked], [CanRead], [CanUpdate], [CanDelete], [CanShare],
        [ParentEntityField], [ConditionRulesJSON], [IsActive], [Sequence]
    ) VALUES (
        'B4644324-16C3-4281-8697-5D7B8F1D4BD7', '2B2E8762-39B4-488D-953C-BA1169E774D1', N'PortalMagicLinks: Active Session Inherit', N'Inherits strict owner isolation from the parent PortalSession while Status = Pending.', N'ParentInherit', '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9',
        N'ID', NULL, NULL,
        NULL, NULL, 0,
        0, 0, 1, 0, 0, 0,
        N'PortalSessionID', N'[{"Field":"Status","Op":"=","Values":["Pending"]}]', 1, 10
    );
END
ELSE
BEGIN
    UPDATE [${mjSchema}].[EntityAccessPolicy]
    SET [Description] = N'Inherits strict owner isolation from the parent PortalSession while Status = Pending.',
        [PolicyKind] = N'ParentInherit',
        [SourceEntityID] = '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9',
        [TargetRecordField] = N'ID',
        [PrincipalSourceType] = NULL,
        [PrincipalIDField] = NULL,
        [VisibilityField] = NULL,
        [VisibilityTierMapJSON] = NULL,
        [DefaultMaxVisibilityTier] = 0,
        [InheritUpHierarchy] = 0,
        [PropagatesToLinked] = 0,
        [CanRead] = 1,
        [CanUpdate] = 0,
        [CanDelete] = 0,
        [CanShare] = 0,
        [ParentEntityField] = N'PortalSessionID',
        [ConditionRulesJSON] = N'[{"Field":"Status","Op":"=","Values":["Pending"]}]',
        [IsActive] = 1,
        [Sequence] = 10
    WHERE [EntityID] = '2B2E8762-39B4-488D-953C-BA1169E774D1' AND [Name] = N'PortalMagicLinks: Active Session Inherit';
END;
GO


-- 3. Native / Native RowLevelSecurityFilter definitions

IF NOT EXISTS (SELECT 1 FROM [${mjSchema}].[RowLevelSecurityFilter] WHERE [ID] = '8D526161-8B1E-4455-AB5B-8ABEC6DFB85E' OR [Name] = N'UI: Participant-Only Secure Threads')
BEGIN
    INSERT INTO [${mjSchema}].[RowLevelSecurityFilter] ([ID], [Name], [Description], [FilterText], [PlatformVariants])
    VALUES ('8D526161-8B1E-4455-AB5B-8ABEC6DFB85E', N'UI: Participant-Only Secure Threads', N'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Secure Threads.', N'([IsDeleted] = 0 AND (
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
))', N'{"FilterText":{"postgresql":"(\"IsDeleted\" = FALSE AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}');
END
ELSE
BEGIN
    UPDATE [${mjSchema}].[RowLevelSecurityFilter]
    SET [Name] = N'UI: Participant-Only Secure Threads',
        [Description] = N'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Secure Threads.',
        [FilterText] = N'([IsDeleted] = 0 AND (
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
        [PlatformVariants] = N'{"FilterText":{"postgresql":"(\"IsDeleted\" = FALSE AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}'
    WHERE [ID] = '8D526161-8B1E-4455-AB5B-8ABEC6DFB85E' OR [Name] = N'UI: Participant-Only Secure Threads';
END;
GO

IF NOT EXISTS (SELECT 1 FROM [${mjSchema}].[RowLevelSecurityFilter] WHERE [ID] = '7EB053CE-8D23-4F0C-82D7-29AF6F4D77B9' OR [Name] = N'UI: Participant-Only Portal Sessions')
BEGIN
    INSERT INTO [${mjSchema}].[RowLevelSecurityFilter] ([ID], [Name], [Description], [FilterText], [PlatformVariants])
    VALUES ('7EB053CE-8D23-4F0C-82D7-29AF6F4D77B9', N'UI: Participant-Only Portal Sessions', N'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Portal Sessions.', N'([ExpiresAt] > GETUTCDATE() AND (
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
))', N'{"FilterText":{"postgresql":"(\"ExpiresAt\" > NOW() AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}');
END
ELSE
BEGIN
    UPDATE [${mjSchema}].[RowLevelSecurityFilter]
    SET [Name] = N'UI: Participant-Only Portal Sessions',
        [Description] = N'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Portal Sessions.',
        [FilterText] = N'([ExpiresAt] > GETUTCDATE() AND (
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
        [PlatformVariants] = N'{"FilterText":{"postgresql":"(\"ExpiresAt\" > NOW() AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}'
    WHERE [ID] = '7EB053CE-8D23-4F0C-82D7-29AF6F4D77B9' OR [Name] = N'UI: Participant-Only Portal Sessions';
END;
GO

IF NOT EXISTS (SELECT 1 FROM [${mjSchema}].[RowLevelSecurityFilter] WHERE [ID] = '469B50A1-3DFE-47C2-B3B0-596599ED0257' OR [Name] = N'UI: Participant-Only Portal Magic Links')
BEGIN
    INSERT INTO [${mjSchema}].[RowLevelSecurityFilter] ([ID], [Name], [Description], [FilterText], [PlatformVariants])
    VALUES ('469B50A1-3DFE-47C2-B3B0-596599ED0257', N'UI: Participant-Only Portal Magic Links', N'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Portal Magic Links.', N'([ExpiresAt] > GETUTCDATE() AND [PortalSessionID] IN (SELECT [ps].[ID] FROM [__mj_BizAppsSecureMessaging].[PortalSession] AS [ps] WHERE [ps].[Status] = N''Active'' AND [ps].[ExpiresAt] > GETUTCDATE()) AND (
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
))', N'{"FilterText":{"postgresql":"(\"ExpiresAt\" > NOW() AND \"PortalSessionID\" IN (SELECT ps.\"ID\" FROM \"__mj_BizAppsSecureMessaging\".\"PortalSession\" AS ps WHERE ps.\"Status\" = ''Active'' AND ps.\"ExpiresAt\" > NOW()) AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''2B2E8762-39B4-488D-953C-BA1169E774D1''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''2B2E8762-39B4-488D-953C-BA1169E774D1''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n    OR     (\n        \"PortalSessionID\" IS NOT NULL\n        AND     (\"Status\" = ''Pending'')\n        AND     \"PortalSessionID\" IN (\n            SELECT rag.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag\n            INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n                ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n               AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n            WHERE rag.\"EntityID\" = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''\n              AND rag.\"RecordUUID\" IS NOT NULL\n              AND uep.\"UserID\" = ''{{UserID}}''\n              AND rag.\"CanRead\" = TRUE\n              AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n              AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n              AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n        )\n    )\n    OR     (\n        \"PortalSessionID\" IS NOT NULL\n        AND     (\"Status\" = ''Pending'')\n        AND     \"PortalSessionID\" IN (\n            SELECT rag_b.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n            WHERE rag_b.\"EntityID\" = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''\n              AND rag_b.\"RecordUUID\" IS NOT NULL\n              AND rag_b.\"CanRead\" = TRUE\n              AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n              AND (\n                  rag_b.\"PrincipalType\" = ''Public''\n                  OR (\n                      rag_b.\"PrincipalType\" = ''Everyone''\n                      AND EXISTS (\n                          SELECT 1\n                          FROM \"__mj\".\"User\" AS eu\n                          WHERE eu.\"ID\" = ''{{UserID}}''\n                            AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                            AND ''{{IsAnonymous}}'' <> ''1''\n                      )\n                  )\n              )\n        )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}');
END
ELSE
BEGIN
    UPDATE [${mjSchema}].[RowLevelSecurityFilter]
    SET [Name] = N'UI: Participant-Only Portal Magic Links',
        [Description] = N'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Portal Magic Links.',
        [FilterText] = N'([ExpiresAt] > GETUTCDATE() AND [PortalSessionID] IN (SELECT [ps].[ID] FROM [__mj_BizAppsSecureMessaging].[PortalSession] AS [ps] WHERE [ps].[Status] = N''Active'' AND [ps].[ExpiresAt] > GETUTCDATE()) AND (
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
        [PlatformVariants] = N'{"FilterText":{"postgresql":"(\"ExpiresAt\" > NOW() AND \"PortalSessionID\" IN (SELECT ps.\"ID\" FROM \"__mj_BizAppsSecureMessaging\".\"PortalSession\" AS ps WHERE ps.\"Status\" = ''Active'' AND ps.\"ExpiresAt\" > NOW()) AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''2B2E8762-39B4-488D-953C-BA1169E774D1''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''2B2E8762-39B4-488D-953C-BA1169E774D1''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n    OR     (\n        \"PortalSessionID\" IS NOT NULL\n        AND     (\"Status\" = ''Pending'')\n        AND     \"PortalSessionID\" IN (\n            SELECT rag.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag\n            INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n                ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n               AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n            WHERE rag.\"EntityID\" = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''\n              AND rag.\"RecordUUID\" IS NOT NULL\n              AND uep.\"UserID\" = ''{{UserID}}''\n              AND rag.\"CanRead\" = TRUE\n              AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n              AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n              AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n        )\n    )\n    OR     (\n        \"PortalSessionID\" IS NOT NULL\n        AND     (\"Status\" = ''Pending'')\n        AND     \"PortalSessionID\" IN (\n            SELECT rag_b.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n            WHERE rag_b.\"EntityID\" = ''8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9''\n              AND rag_b.\"RecordUUID\" IS NOT NULL\n              AND rag_b.\"CanRead\" = TRUE\n              AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n              AND (\n                  rag_b.\"PrincipalType\" = ''Public''\n                  OR (\n                      rag_b.\"PrincipalType\" = ''Everyone''\n                      AND EXISTS (\n                          SELECT 1\n                          FROM \"__mj\".\"User\" AS eu\n                          WHERE eu.\"ID\" = ''{{UserID}}''\n                            AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                            AND ''{{IsAnonymous}}'' <> ''1''\n                      )\n                  )\n              )\n        )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}'
    WHERE [ID] = '469B50A1-3DFE-47C2-B3B0-596599ED0257' OR [Name] = N'UI: Participant-Only Portal Magic Links';
END;
GO

IF NOT EXISTS (SELECT 1 FROM [${mjSchema}].[RowLevelSecurityFilter] WHERE [ID] = 'FBB12C6E-4930-4DAB-A087-08CB9333D1B1' OR [Name] = N'UI: Participant-Only Secure Messages')
BEGIN
    INSERT INTO [${mjSchema}].[RowLevelSecurityFilter] ([ID], [Name], [Description], [FilterText], [PlatformVariants])
    VALUES ('FBB12C6E-4930-4DAB-A087-08CB9333D1B1', N'UI: Participant-Only Secure Messages', N'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Secure Messages.', N'([ThreadID] IN (SELECT [st].[ID] FROM [__mj_BizAppsSecureMessaging].[SecureThread] AS [st] WHERE [st].[IsDeleted] = 0) AND (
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
))', N'{"FilterText":{"postgresql":"(\"ThreadID\" IN (SELECT st.\"ID\" FROM \"__mj_BizAppsSecureMessaging\".\"SecureThread\" AS st WHERE st.\"IsDeleted\" = FALSE) AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''95A23EED-0C13-4D65-965C-FD40C371C870''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''95A23EED-0C13-4D65-965C-FD40C371C870''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag\n            INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n                ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n               AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n            WHERE rag.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag.\"RecordUUID\" IS NOT NULL\n              AND uep.\"UserID\" = ''{{UserID}}''\n              AND rag.\"CanRead\" = TRUE\n              AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n              AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n              AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n        )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag_b.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n            WHERE rag_b.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag_b.\"RecordUUID\" IS NOT NULL\n              AND rag_b.\"CanRead\" = TRUE\n              AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n              AND (\n                  rag_b.\"PrincipalType\" = ''Public''\n                  OR (\n                      rag_b.\"PrincipalType\" = ''Everyone''\n                      AND EXISTS (\n                          SELECT 1\n                          FROM \"__mj\".\"User\" AS eu\n                          WHERE eu.\"ID\" = ''{{UserID}}''\n                            AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                            AND ''{{IsAnonymous}}'' <> ''1''\n                      )\n                  )\n              )\n        )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}');
END
ELSE
BEGIN
    UPDATE [${mjSchema}].[RowLevelSecurityFilter]
    SET [Name] = N'UI: Participant-Only Secure Messages',
        [Description] = N'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Secure Messages.',
        [FilterText] = N'([ThreadID] IN (SELECT [st].[ID] FROM [__mj_BizAppsSecureMessaging].[SecureThread] AS [st] WHERE [st].[IsDeleted] = 0) AND (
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
        [PlatformVariants] = N'{"FilterText":{"postgresql":"(\"ThreadID\" IN (SELECT st.\"ID\" FROM \"__mj_BizAppsSecureMessaging\".\"SecureThread\" AS st WHERE st.\"IsDeleted\" = FALSE) AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''95A23EED-0C13-4D65-965C-FD40C371C870''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''95A23EED-0C13-4D65-965C-FD40C371C870''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag\n            INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n                ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n               AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n            WHERE rag.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag.\"RecordUUID\" IS NOT NULL\n              AND uep.\"UserID\" = ''{{UserID}}''\n              AND rag.\"CanRead\" = TRUE\n              AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n              AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n              AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n        )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag_b.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n            WHERE rag_b.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag_b.\"RecordUUID\" IS NOT NULL\n              AND rag_b.\"CanRead\" = TRUE\n              AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n              AND (\n                  rag_b.\"PrincipalType\" = ''Public''\n                  OR (\n                      rag_b.\"PrincipalType\" = ''Everyone''\n                      AND EXISTS (\n                          SELECT 1\n                          FROM \"__mj\".\"User\" AS eu\n                          WHERE eu.\"ID\" = ''{{UserID}}''\n                            AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                            AND ''{{IsAnonymous}}'' <> ''1''\n                      )\n                  )\n              )\n        )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}'
    WHERE [ID] = 'FBB12C6E-4930-4DAB-A087-08CB9333D1B1' OR [Name] = N'UI: Participant-Only Secure Messages';
END;
GO

IF NOT EXISTS (SELECT 1 FROM [${mjSchema}].[RowLevelSecurityFilter] WHERE [ID] = '0BC1AA87-BE2E-4DA0-AB5D-7C1C5984BB75' OR [Name] = N'UI: Participant-Only Message Files')
BEGIN
    INSERT INTO [${mjSchema}].[RowLevelSecurityFilter] ([ID], [Name], [Description], [FilterText], [PlatformVariants])
    VALUES ('0BC1AA87-BE2E-4DA0-AB5D-7C1C5984BB75', N'UI: Participant-Only Message Files', N'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Message Files.', N'([ThreadID] IN (SELECT [st].[ID] FROM [__mj_BizAppsSecureMessaging].[SecureThread] AS [st] WHERE [st].[IsDeleted] = 0) AND (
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
))', N'{"FilterText":{"postgresql":"(\"ThreadID\" IN (SELECT st.\"ID\" FROM \"__mj_BizAppsSecureMessaging\".\"SecureThread\" AS st WHERE st.\"IsDeleted\" = FALSE) AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''C08C5B36-FFFD-455B-849E-9481C8E1286C''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''C08C5B36-FFFD-455B-849E-9481C8E1286C''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag\n            INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n                ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n               AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n            WHERE rag.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag.\"RecordUUID\" IS NOT NULL\n              AND uep.\"UserID\" = ''{{UserID}}''\n              AND rag.\"CanRead\" = TRUE\n              AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n              AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n              AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n        )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag_b.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n            WHERE rag_b.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag_b.\"RecordUUID\" IS NOT NULL\n              AND rag_b.\"CanRead\" = TRUE\n              AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n              AND (\n                  rag_b.\"PrincipalType\" = ''Public''\n                  OR (\n                      rag_b.\"PrincipalType\" = ''Everyone''\n                      AND EXISTS (\n                          SELECT 1\n                          FROM \"__mj\".\"User\" AS eu\n                          WHERE eu.\"ID\" = ''{{UserID}}''\n                            AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                            AND ''{{IsAnonymous}}'' <> ''1''\n                      )\n                  )\n              )\n        )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}');
END
ELSE
BEGIN
    UPDATE [${mjSchema}].[RowLevelSecurityFilter]
    SET [Name] = N'UI: Participant-Only Message Files',
        [Description] = N'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: Message Files.',
        [FilterText] = N'([ThreadID] IN (SELECT [st].[ID] FROM [__mj_BizAppsSecureMessaging].[SecureThread] AS [st] WHERE [st].[IsDeleted] = 0) AND (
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
        [PlatformVariants] = N'{"FilterText":{"postgresql":"(\"ThreadID\" IN (SELECT st.\"ID\" FROM \"__mj_BizAppsSecureMessaging\".\"SecureThread\" AS st WHERE st.\"IsDeleted\" = FALSE) AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''C08C5B36-FFFD-455B-849E-9481C8E1286C''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''C08C5B36-FFFD-455B-849E-9481C8E1286C''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag\n            INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n                ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n               AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n            WHERE rag.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag.\"RecordUUID\" IS NOT NULL\n              AND uep.\"UserID\" = ''{{UserID}}''\n              AND rag.\"CanRead\" = TRUE\n              AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n              AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n              AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n        )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag_b.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n            WHERE rag_b.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag_b.\"RecordUUID\" IS NOT NULL\n              AND rag_b.\"CanRead\" = TRUE\n              AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n              AND (\n                  rag_b.\"PrincipalType\" = ''Public''\n                  OR (\n                      rag_b.\"PrincipalType\" = ''Everyone''\n                      AND EXISTS (\n                          SELECT 1\n                          FROM \"__mj\".\"User\" AS eu\n                          WHERE eu.\"ID\" = ''{{UserID}}''\n                            AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                            AND ''{{IsAnonymous}}'' <> ''1''\n                      )\n                  )\n              )\n        )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}'
    WHERE [ID] = '0BC1AA87-BE2E-4DA0-AB5D-7C1C5984BB75' OR [Name] = N'UI: Participant-Only Message Files';
END;
GO

IF NOT EXISTS (SELECT 1 FROM [${mjSchema}].[RowLevelSecurityFilter] WHERE [ID] = '13C7C50F-BAE5-4D30-B105-C2527B015CB0' OR [Name] = N'UI: Participant-Only File Requests')
BEGIN
    INSERT INTO [${mjSchema}].[RowLevelSecurityFilter] ([ID], [Name], [Description], [FilterText], [PlatformVariants])
    VALUES ('13C7C50F-BAE5-4D30-B105-C2527B015CB0', N'UI: Participant-Only File Requests', N'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: File Requests.', N'([ThreadID] IN (SELECT [st].[ID] FROM [__mj_BizAppsSecureMessaging].[SecureThread] AS [st] WHERE [st].[IsDeleted] = 0) AND (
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
))', N'{"FilterText":{"postgresql":"(\"ThreadID\" IN (SELECT st.\"ID\" FROM \"__mj_BizAppsSecureMessaging\".\"SecureThread\" AS st WHERE st.\"IsDeleted\" = FALSE) AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag\n            INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n                ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n               AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n            WHERE rag.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag.\"RecordUUID\" IS NOT NULL\n              AND uep.\"UserID\" = ''{{UserID}}''\n              AND rag.\"CanRead\" = TRUE\n              AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n              AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n              AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n        )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag_b.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n            WHERE rag_b.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag_b.\"RecordUUID\" IS NOT NULL\n              AND rag_b.\"CanRead\" = TRUE\n              AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n              AND (\n                  rag_b.\"PrincipalType\" = ''Public''\n                  OR (\n                      rag_b.\"PrincipalType\" = ''Everyone''\n                      AND EXISTS (\n                          SELECT 1\n                          FROM \"__mj\".\"User\" AS eu\n                          WHERE eu.\"ID\" = ''{{UserID}}''\n                            AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                            AND ''{{IsAnonymous}}'' <> ''1''\n                      )\n                  )\n              )\n        )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}');
END
ELSE
BEGIN
    UPDATE [${mjSchema}].[RowLevelSecurityFilter]
    SET [Name] = N'UI: Participant-Only File Requests',
        [Description] = N'Strict participant-only Native RecordAccessGrant read isolation for MJ_BizApps_SecureMessaging: File Requests.',
        [FilterText] = N'([ThreadID] IN (SELECT [st].[ID] FROM [__mj_BizAppsSecureMessaging].[SecureThread] AS [st] WHERE [st].[IsDeleted] = 0) AND (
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
        [PlatformVariants] = N'{"FilterText":{"postgresql":"(\"ThreadID\" IN (SELECT st.\"ID\" FROM \"__mj_BizAppsSecureMessaging\".\"SecureThread\" AS st WHERE st.\"IsDeleted\" = FALSE) AND (\n    \"ID\" IN (\n        SELECT rag.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag\n        INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n            ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n           AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n        WHERE rag.\"EntityID\" = ''92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27''\n          AND rag.\"RecordUUID\" IS NOT NULL\n          AND uep.\"UserID\" = ''{{UserID}}''\n          AND rag.\"CanRead\" = TRUE\n          AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n          AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n          AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n    )\n    OR     \"ID\" IN (\n        SELECT rag_b.\"RecordUUID\"\n        FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n        WHERE rag_b.\"EntityID\" = ''92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27''\n          AND rag_b.\"RecordUUID\" IS NOT NULL\n          AND rag_b.\"CanRead\" = TRUE\n          AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n          AND (\n              rag_b.\"PrincipalType\" = ''Public''\n              OR (\n                  rag_b.\"PrincipalType\" = ''Everyone''\n                  AND EXISTS (\n                      SELECT 1\n                      FROM \"__mj\".\"User\" AS eu\n                      WHERE eu.\"ID\" = ''{{UserID}}''\n                        AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                        AND ''{{IsAnonymous}}'' <> ''1''\n                  )\n              )\n          )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag\n            INNER JOIN \"__mj\".\"vwUserEffectivePrincipals\" AS uep\n                ON uep.\"PrincipalType\" = rag.\"PrincipalType\"\n               AND uep.\"PrincipalID\" = rag.\"PrincipalID\"\n            WHERE rag.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag.\"RecordUUID\" IS NOT NULL\n              AND uep.\"UserID\" = ''{{UserID}}''\n              AND rag.\"CanRead\" = TRUE\n              AND uep.\"MaxVisibilityTier\" <= rag.\"MaxVisibilityTier\"\n              AND (rag.\"InheritUpHierarchy\" = TRUE OR uep.\"ViaHierarchy\" = FALSE)\n              AND (rag.\"ExpiresAt\" IS NULL OR rag.\"ExpiresAt\" > NOW())\n        )\n    )\n    OR     (\n        \"ThreadID\" IS NOT NULL\n        AND     \"ThreadID\" IN (\n            SELECT rag_b.\"RecordUUID\"\n            FROM \"__mj\".\"RecordAccessGrant\" AS rag_b\n            WHERE rag_b.\"EntityID\" = ''1409049B-3E4A-4D8D-81EF-E70D9CE50A88''\n              AND rag_b.\"RecordUUID\" IS NOT NULL\n              AND rag_b.\"CanRead\" = TRUE\n              AND (rag_b.\"ExpiresAt\" IS NULL OR rag_b.\"ExpiresAt\" > NOW())\n              AND (\n                  rag_b.\"PrincipalType\" = ''Public''\n                  OR (\n                      rag_b.\"PrincipalType\" = ''Everyone''\n                      AND EXISTS (\n                          SELECT 1\n                          FROM \"__mj\".\"User\" AS eu\n                          WHERE eu.\"ID\" = ''{{UserID}}''\n                            AND eu.\"ID\" <> ''273910DF-28F1-45C1-A8F8-6E9AD8E5F008''\n                            AND ''{{IsAnonymous}}'' <> ''1''\n                      )\n                  )\n              )\n        )\n    )\n))"},"_meta":{"translatedBy":"generator","sourceDialect":"sqlserver","verified":true}}'
    WHERE [ID] = '13C7C50F-BAE5-4D30-B105-C2527B015CB0' OR [Name] = N'UI: Participant-Only File Requests';
END;
GO


-- 4. Dual-DB Projection & Closure Triggers

GRANT SELECT ON [${flyway:defaultSchema}].[FileRequest] TO [mj_rls_trigger_exec];
GO
SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE OR ALTER TRIGGER [${flyway:defaultSchema}].[trgFileRequest_ProjectEntityAccessPolicy]
ON [${flyway:defaultSchema}].[FileRequest]
WITH EXECUTE AS N'mj_rls_trigger_exec'
AFTER INSERT, UPDATE, DELETE
AS
-- @mj-rls-policy-hash: 8dff2b053faf808ef40d330113f2020f55cd50158b8a366c0d19db95e682c3c9
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (SELECT 1 FROM inserted) AND NOT EXISTS (SELECT 1 FROM deleted)
        RETURN;

    IF EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted)
    BEGIN
        IF NOT (UPDATE([ID]) OR UPDATE([RequestedByUserID]) OR UPDATE([ThreadID]))
            RETURN;
    END;

    DECLARE @AffectedKeys TABLE (SourceKey NVARCHAR(250) NOT NULL PRIMARY KEY);

    INSERT INTO @AffectedKeys (SourceKey)
    SELECT DISTINCT LOWER(CONVERT(NVARCHAR(36), src.[ID]))
    FROM (
        SELECT [ID] FROM deleted
        UNION ALL
        SELECT [ID] FROM inserted
    ) AS src;

    DELETE rag
    FROM [${mjSchema}].[RecordAccessGrant] AS rag
    INNER JOIN @AffectedKeys AS ak
        ON rag.[SourceRecordKey] = ak.SourceKey
    WHERE rag.[SourceEntityID] = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'
      AND rag.[SourceKind] IN (N'Owner', N'Team');

    IF EXISTS (SELECT 1 FROM inserted)
    BEGIN
        INSERT INTO [${mjSchema}].[RecordAccessGrant]
            ([EntityID], [RecordUUID], [RecordKey], [PrincipalType], [PrincipalID],
             [CanRead], [CanUpdate], [CanDelete], [CanShare],
             [MaxVisibilityTier], [InheritUpHierarchy], [PropagatesToLinked],
             [SourceKind], [SourceEntityID], [SourceRecordKey], [ExpiresAt])
        SELECT
            u.[EntityID],
            u.[RecordUUID],
            u.[RecordKey],
            u.[PrincipalType],
            u.[PrincipalID],
            CAST(MAX(CAST(u.[CanRead] AS TINYINT)) AS BIT),
            CAST(MAX(CAST(u.[CanUpdate] AS TINYINT)) AS BIT),
            CAST(MAX(CAST(u.[CanDelete] AS TINYINT)) AS BIT),
            CAST(MAX(CAST(u.[CanShare] AS TINYINT)) AS BIT),
            CAST(MAX(u.[MaxVisibilityTier]) AS TINYINT),
            CAST(MAX(CAST(u.[InheritUpHierarchy] AS TINYINT)) AS BIT),
            CAST(MAX(CAST(u.[PropagatesToLinked] AS TINYINT)) AS BIT),
            u.[SourceKind],
            u.[SourceEntityID],
            u.[SourceRecordKey],
            MAX(u.[ExpiresAt])
        FROM (
            SELECT
                CAST('92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27' AS UNIQUEIDENTIFIER) AS [EntityID],
                i.[ID] AS [RecordUUID],
                LOWER(CONVERT(NVARCHAR(36), i.[ID])) AS [RecordKey],
                CAST(N'User' AS NVARCHAR(50)) AS [PrincipalType],
                TRY_CONVERT(UNIQUEIDENTIFIER, i.[RequestedByUserID]) AS [PrincipalID],
                CAST(1 AS BIT) AS [CanRead],
                CAST(1 AS BIT) AS [CanUpdate],
                CAST(0 AS BIT) AS [CanDelete],
                CAST(0 AS BIT) AS [CanShare],
                CAST(0 AS TINYINT) AS [MaxVisibilityTier],
                CAST(0 AS BIT) AS [InheritUpHierarchy],
                CAST(1 AS BIT) AS [PropagatesToLinked],
                CAST(N'Owner' AS NVARCHAR(30)) AS [SourceKind],
                CAST('92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27' AS UNIQUEIDENTIFIER) AS [SourceEntityID],
                LOWER(CONVERT(NVARCHAR(36), i.[ID])) AS [SourceRecordKey],
                CAST(NULL AS DATETIMEOFFSET(7)) AS [ExpiresAt]
            FROM inserted AS i
            WHERE i.[ID] IS NOT NULL
  AND DATALENGTH(LOWER(CONVERT(NVARCHAR(36), i.[ID]))) > 0
  AND TRY_CONVERT(UNIQUEIDENTIFIER, i.[RequestedByUserID]) IS NOT NULL
            UNION ALL
            SELECT
                CAST('1409049B-3E4A-4D8D-81EF-E70D9CE50A88' AS UNIQUEIDENTIFIER) AS [EntityID],
                i.[ThreadID] AS [RecordUUID],
                LOWER(CONVERT(NVARCHAR(36), i.[ThreadID])) AS [RecordKey],
                CAST(N'User' AS NVARCHAR(50)) AS [PrincipalType],
                TRY_CONVERT(UNIQUEIDENTIFIER, i.[RequestedByUserID]) AS [PrincipalID],
                CAST(1 AS BIT) AS [CanRead],
                CAST(1 AS BIT) AS [CanUpdate],
                CAST(0 AS BIT) AS [CanDelete],
                CAST(0 AS BIT) AS [CanShare],
                CAST(0 AS TINYINT) AS [MaxVisibilityTier],
                CAST(0 AS BIT) AS [InheritUpHierarchy],
                CAST(1 AS BIT) AS [PropagatesToLinked],
                CAST(N'Team' AS NVARCHAR(30)) AS [SourceKind],
                CAST('92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27' AS UNIQUEIDENTIFIER) AS [SourceEntityID],
                LOWER(CONVERT(NVARCHAR(36), i.[ID])) AS [SourceRecordKey],
                CAST(NULL AS DATETIMEOFFSET(7)) AS [ExpiresAt]
            FROM inserted AS i
            WHERE i.[ThreadID] IS NOT NULL
  AND DATALENGTH(LOWER(CONVERT(NVARCHAR(36), i.[ThreadID]))) > 0
  AND EXISTS (SELECT 1 FROM [${flyway:defaultSchema}].[SecureThread] AS st WHERE st.[ID] = i.[ThreadID] AND st.[IsDeleted] = 0)
  AND TRY_CONVERT(UNIQUEIDENTIFIER, i.[RequestedByUserID]) IS NOT NULL
        ) AS u
        GROUP BY u.[EntityID], u.[RecordUUID], u.[RecordKey], u.[PrincipalType], u.[PrincipalID], u.[SourceKind], u.[SourceEntityID], u.[SourceRecordKey];
    END;
END;
GO

GRANT SELECT ON [${flyway:defaultSchema}].[PortalSession] TO [mj_rls_trigger_exec];
GO
SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE OR ALTER TRIGGER [${flyway:defaultSchema}].[trgPortalSession_ProjectEntityAccessPolicy]
ON [${flyway:defaultSchema}].[PortalSession]
WITH EXECUTE AS N'mj_rls_trigger_exec'
AFTER INSERT, UPDATE, DELETE
AS
-- @mj-rls-policy-hash: 3d83f58d90131a3030aab238fb4f1e10cdc4d189cb4be3c62450c70aa21f744e
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (SELECT 1 FROM inserted) AND NOT EXISTS (SELECT 1 FROM deleted)
        RETURN;

    IF EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted)
    BEGIN
        IF NOT (UPDATE([ContactID]) OR UPDATE([ExpiresAt]) OR UPDATE([ID]) OR UPDATE([Status]))
            RETURN;
    END;

    DECLARE @AffectedKeys TABLE (SourceKey NVARCHAR(250) NOT NULL PRIMARY KEY);

    INSERT INTO @AffectedKeys (SourceKey)
    SELECT DISTINCT LOWER(CONVERT(NVARCHAR(36), src.[ID]))
    FROM (
        SELECT [ID] FROM deleted
        UNION ALL
        SELECT [ID] FROM inserted
    ) AS src;

    DELETE rag
    FROM [${mjSchema}].[RecordAccessGrant] AS rag
    INNER JOIN @AffectedKeys AS ak
        ON rag.[SourceRecordKey] = ak.SourceKey
    WHERE rag.[SourceEntityID] = '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'
      AND rag.[SourceKind] IN (N'Owner');

    IF EXISTS (SELECT 1 FROM inserted)
    BEGIN
        INSERT INTO [${mjSchema}].[RecordAccessGrant]
            ([EntityID], [RecordUUID], [RecordKey], [PrincipalType], [PrincipalID],
             [CanRead], [CanUpdate], [CanDelete], [CanShare],
             [MaxVisibilityTier], [InheritUpHierarchy], [PropagatesToLinked],
             [SourceKind], [SourceEntityID], [SourceRecordKey], [ExpiresAt])
        SELECT
            u.[EntityID],
            u.[RecordUUID],
            u.[RecordKey],
            u.[PrincipalType],
            u.[PrincipalID],
            CAST(MAX(CAST(u.[CanRead] AS TINYINT)) AS BIT),
            CAST(MAX(CAST(u.[CanUpdate] AS TINYINT)) AS BIT),
            CAST(MAX(CAST(u.[CanDelete] AS TINYINT)) AS BIT),
            CAST(MAX(CAST(u.[CanShare] AS TINYINT)) AS BIT),
            CAST(MAX(u.[MaxVisibilityTier]) AS TINYINT),
            CAST(MAX(CAST(u.[InheritUpHierarchy] AS TINYINT)) AS BIT),
            CAST(MAX(CAST(u.[PropagatesToLinked] AS TINYINT)) AS BIT),
            u.[SourceKind],
            u.[SourceEntityID],
            u.[SourceRecordKey],
            MAX(u.[ExpiresAt])
        FROM (
            SELECT
                CAST('8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9' AS UNIQUEIDENTIFIER) AS [EntityID],
                i.[ID] AS [RecordUUID],
                LOWER(CONVERT(NVARCHAR(36), i.[ID])) AS [RecordKey],
                CAST(N'Person' AS NVARCHAR(50)) AS [PrincipalType],
                TRY_CONVERT(UNIQUEIDENTIFIER, i.[ContactID]) AS [PrincipalID],
                CAST(1 AS BIT) AS [CanRead],
                CAST(0 AS BIT) AS [CanUpdate],
                CAST(0 AS BIT) AS [CanDelete],
                CAST(0 AS BIT) AS [CanShare],
                CAST(0 AS TINYINT) AS [MaxVisibilityTier],
                CAST(0 AS BIT) AS [InheritUpHierarchy],
                CAST(0 AS BIT) AS [PropagatesToLinked],
                CAST(N'Owner' AS NVARCHAR(30)) AS [SourceKind],
                CAST('8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9' AS UNIQUEIDENTIFIER) AS [SourceEntityID],
                LOWER(CONVERT(NVARCHAR(36), i.[ID])) AS [SourceRecordKey],
                i.[ExpiresAt] AS [ExpiresAt]
            FROM inserted AS i
            WHERE i.[ID] IS NOT NULL
  AND DATALENGTH(LOWER(CONVERT(NVARCHAR(36), i.[ID]))) > 0
  AND TRY_CONVERT(UNIQUEIDENTIFIER, i.[ContactID]) IS NOT NULL
  AND (i.[Status] = N'Active')
        ) AS u
        GROUP BY u.[EntityID], u.[RecordUUID], u.[RecordKey], u.[PrincipalType], u.[PrincipalID], u.[SourceKind], u.[SourceEntityID], u.[SourceRecordKey];
    END;

    -- Cascade-refresh PortalMagicLink grants when parent PortalSession status/expiry/contact changes
    DELETE rag
    FROM [${mjSchema}].[RecordAccessGrant] AS rag
    WHERE rag.[SourceEntityID] = '2B2E8762-39B4-488D-953C-BA1169E774D1'
      AND rag.[SourceKind] = N'Owner'
      AND rag.[RecordUUID] IN (
          SELECT pml.[ID] FROM [${flyway:defaultSchema}].[PortalMagicLink] AS pml
          INNER JOIN @AffectedKeys AS ak ON LOWER(CONVERT(NVARCHAR(36), pml.[PortalSessionID])) = ak.SourceKey
      );

    IF EXISTS (SELECT 1 FROM inserted)
    BEGIN
        INSERT INTO [${mjSchema}].[RecordAccessGrant]
            ([EntityID], [RecordUUID], [RecordKey], [PrincipalType], [PrincipalID],
             [CanRead], [CanUpdate], [CanDelete], [CanShare],
             [MaxVisibilityTier], [InheritUpHierarchy], [PropagatesToLinked],
             [SourceKind], [SourceEntityID], [SourceRecordKey], [ExpiresAt])
        SELECT
            '2B2E8762-39B4-488D-953C-BA1169E774D1', pml.[ID], LOWER(CONVERT(NVARCHAR(36), pml.[ID])),
            N'Person', ps.[ContactID], 1, 0, 0, 0, 0, 0, 0,
            N'Owner', '2B2E8762-39B4-488D-953C-BA1169E774D1', LOWER(CONVERT(NVARCHAR(250), pml.[ID])),
            CASE WHEN ps.[ExpiresAt] < pml.[ExpiresAt] THEN ps.[ExpiresAt] ELSE pml.[ExpiresAt] END
        FROM [${flyway:defaultSchema}].[PortalMagicLink] AS pml
        INNER JOIN inserted AS ps ON ps.[ID] = pml.[PortalSessionID]
        WHERE pml.[Status] = N'Pending' AND ps.[Status] = N'Active' AND ps.[ContactID] IS NOT NULL;
    END;
END;
GO

GRANT SELECT ON [${flyway:defaultSchema}].[SecureMessage] TO [mj_rls_trigger_exec];
GO
SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE OR ALTER TRIGGER [${flyway:defaultSchema}].[trgSecureMessage_ProjectEntityAccessPolicy]
ON [${flyway:defaultSchema}].[SecureMessage]
WITH EXECUTE AS N'mj_rls_trigger_exec'
AFTER INSERT, UPDATE, DELETE
AS
-- @mj-rls-policy-hash: a4df6d7b259924262b3e3e2b1432a4b5764f428ae9189eb0ac9f0ec10649f037
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (SELECT 1 FROM inserted) AND NOT EXISTS (SELECT 1 FROM deleted)
        RETURN;

    IF EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted)
    BEGIN
        IF NOT (UPDATE([ID]) OR UPDATE([PersonID]) OR UPDATE([ThreadID]))
            RETURN;
    END;

    DECLARE @AffectedKeys TABLE (SourceKey NVARCHAR(250) NOT NULL PRIMARY KEY);

    INSERT INTO @AffectedKeys (SourceKey)
    SELECT DISTINCT LOWER(CONVERT(NVARCHAR(36), src.[ID]))
    FROM (
        SELECT [ID] FROM deleted
        UNION ALL
        SELECT [ID] FROM inserted
    ) AS src;

    DELETE rag
    FROM [${mjSchema}].[RecordAccessGrant] AS rag
    INNER JOIN @AffectedKeys AS ak
        ON rag.[SourceRecordKey] = ak.SourceKey
    WHERE rag.[SourceEntityID] = '95A23EED-0C13-4D65-965C-FD40C371C870'
      AND rag.[SourceKind] IN (N'Owner', N'Team');

    IF EXISTS (SELECT 1 FROM inserted)
    BEGIN
        INSERT INTO [${mjSchema}].[RecordAccessGrant]
            ([EntityID], [RecordUUID], [RecordKey], [PrincipalType], [PrincipalID],
             [CanRead], [CanUpdate], [CanDelete], [CanShare],
             [MaxVisibilityTier], [InheritUpHierarchy], [PropagatesToLinked],
             [SourceKind], [SourceEntityID], [SourceRecordKey], [ExpiresAt])
        SELECT
            u.[EntityID],
            u.[RecordUUID],
            u.[RecordKey],
            u.[PrincipalType],
            u.[PrincipalID],
            CAST(MAX(CAST(u.[CanRead] AS TINYINT)) AS BIT),
            CAST(MAX(CAST(u.[CanUpdate] AS TINYINT)) AS BIT),
            CAST(MAX(CAST(u.[CanDelete] AS TINYINT)) AS BIT),
            CAST(MAX(CAST(u.[CanShare] AS TINYINT)) AS BIT),
            CAST(MAX(u.[MaxVisibilityTier]) AS TINYINT),
            CAST(MAX(CAST(u.[InheritUpHierarchy] AS TINYINT)) AS BIT),
            CAST(MAX(CAST(u.[PropagatesToLinked] AS TINYINT)) AS BIT),
            u.[SourceKind],
            u.[SourceEntityID],
            u.[SourceRecordKey],
            MAX(u.[ExpiresAt])
        FROM (
            SELECT
                CAST('95A23EED-0C13-4D65-965C-FD40C371C870' AS UNIQUEIDENTIFIER) AS [EntityID],
                i.[ID] AS [RecordUUID],
                LOWER(CONVERT(NVARCHAR(36), i.[ID])) AS [RecordKey],
                CAST(N'Person' AS NVARCHAR(50)) AS [PrincipalType],
                TRY_CONVERT(UNIQUEIDENTIFIER, i.[PersonID]) AS [PrincipalID],
                CAST(1 AS BIT) AS [CanRead],
                CAST(0 AS BIT) AS [CanUpdate],
                CAST(0 AS BIT) AS [CanDelete],
                CAST(0 AS BIT) AS [CanShare],
                CAST(0 AS TINYINT) AS [MaxVisibilityTier],
                CAST(0 AS BIT) AS [InheritUpHierarchy],
                CAST(1 AS BIT) AS [PropagatesToLinked],
                CAST(N'Owner' AS NVARCHAR(30)) AS [SourceKind],
                CAST('95A23EED-0C13-4D65-965C-FD40C371C870' AS UNIQUEIDENTIFIER) AS [SourceEntityID],
                LOWER(CONVERT(NVARCHAR(36), i.[ID])) AS [SourceRecordKey],
                CAST(NULL AS DATETIMEOFFSET(7)) AS [ExpiresAt]
            FROM inserted AS i
            WHERE i.[ID] IS NOT NULL
  AND DATALENGTH(LOWER(CONVERT(NVARCHAR(36), i.[ID]))) > 0
  AND TRY_CONVERT(UNIQUEIDENTIFIER, i.[PersonID]) IS NOT NULL
            UNION ALL
            SELECT
                CAST('1409049B-3E4A-4D8D-81EF-E70D9CE50A88' AS UNIQUEIDENTIFIER) AS [EntityID],
                i.[ThreadID] AS [RecordUUID],
                LOWER(CONVERT(NVARCHAR(36), i.[ThreadID])) AS [RecordKey],
                CAST(N'Person' AS NVARCHAR(50)) AS [PrincipalType],
                TRY_CONVERT(UNIQUEIDENTIFIER, i.[PersonID]) AS [PrincipalID],
                CAST(1 AS BIT) AS [CanRead],
                CAST(1 AS BIT) AS [CanUpdate],
                CAST(0 AS BIT) AS [CanDelete],
                CAST(0 AS BIT) AS [CanShare],
                CAST(0 AS TINYINT) AS [MaxVisibilityTier],
                CAST(0 AS BIT) AS [InheritUpHierarchy],
                CAST(1 AS BIT) AS [PropagatesToLinked],
                CAST(N'Team' AS NVARCHAR(30)) AS [SourceKind],
                CAST('95A23EED-0C13-4D65-965C-FD40C371C870' AS UNIQUEIDENTIFIER) AS [SourceEntityID],
                LOWER(CONVERT(NVARCHAR(36), i.[ID])) AS [SourceRecordKey],
                CAST(NULL AS DATETIMEOFFSET(7)) AS [ExpiresAt]
            FROM inserted AS i
            WHERE i.[ThreadID] IS NOT NULL
  AND DATALENGTH(LOWER(CONVERT(NVARCHAR(36), i.[ThreadID]))) > 0
  AND EXISTS (SELECT 1 FROM [${flyway:defaultSchema}].[SecureThread] AS st WHERE st.[ID] = i.[ThreadID] AND st.[IsDeleted] = 0)
  AND TRY_CONVERT(UNIQUEIDENTIFIER, i.[PersonID]) IS NOT NULL
        ) AS u
        GROUP BY u.[EntityID], u.[RecordUUID], u.[RecordKey], u.[PrincipalType], u.[PrincipalID], u.[SourceKind], u.[SourceEntityID], u.[SourceRecordKey];
    END;
END;
GO

GRANT SELECT ON [${flyway:defaultSchema}].[SecureThread] TO [mj_rls_trigger_exec];
GO
SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE OR ALTER TRIGGER [${flyway:defaultSchema}].[trgSecureThread_ProjectEntityAccessPolicy]
ON [${flyway:defaultSchema}].[SecureThread]
WITH EXECUTE AS N'mj_rls_trigger_exec'
AFTER INSERT, UPDATE, DELETE
AS
-- @mj-rls-policy-hash: d102b71c2f57c150687ba8a6fbcf8ca182b5e00f2e8d50b9ef8a0841b8da32a1
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (SELECT 1 FROM inserted) AND NOT EXISTS (SELECT 1 FROM deleted)
        RETURN;

    IF EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted)
    BEGIN
        IF NOT (UPDATE([ContactID]) OR UPDATE([CreatedByUserID]) OR UPDATE([ID]) OR UPDATE([IsDeleted]))
            RETURN;
    END;

    DECLARE @AffectedKeys TABLE (SourceKey NVARCHAR(250) NOT NULL PRIMARY KEY);

    INSERT INTO @AffectedKeys (SourceKey)
    SELECT DISTINCT LOWER(CONVERT(NVARCHAR(36), src.[ID]))
    FROM (
        SELECT [ID] FROM deleted
        UNION ALL
        SELECT [ID] FROM inserted
    ) AS src;

    DELETE rag
    FROM [${mjSchema}].[RecordAccessGrant] AS rag
    INNER JOIN @AffectedKeys AS ak
        ON rag.[SourceRecordKey] = ak.SourceKey
    WHERE rag.[SourceEntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'
      AND rag.[SourceKind] IN (N'Owner');

    -- Purge ALL Owner and Team grants on hard-deleted or soft-deleted SecureThreads
    DELETE rag
    FROM [${mjSchema}].[RecordAccessGrant] AS rag
    WHERE rag.[EntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'
      AND rag.[SourceKind] IN (N'Owner', N'Team')
      AND rag.[RecordKey] IN (
          SELECT LOWER(CONVERT(NVARCHAR(36), d.[ID])) FROM deleted AS d WHERE NOT EXISTS (SELECT 1 FROM inserted AS i WHERE i.[ID] = d.[ID])
          UNION
          SELECT LOWER(CONVERT(NVARCHAR(36), i.[ID])) FROM inserted AS i WHERE i.[IsDeleted] = 1
      );

    IF EXISTS (SELECT 1 FROM inserted)
    BEGIN
        INSERT INTO [${mjSchema}].[RecordAccessGrant]
            ([EntityID], [RecordUUID], [RecordKey], [PrincipalType], [PrincipalID],
             [CanRead], [CanUpdate], [CanDelete], [CanShare],
             [MaxVisibilityTier], [InheritUpHierarchy], [PropagatesToLinked],
             [SourceKind], [SourceEntityID], [SourceRecordKey], [ExpiresAt])
        SELECT
            u.[EntityID],
            u.[RecordUUID],
            u.[RecordKey],
            u.[PrincipalType],
            u.[PrincipalID],
            CAST(MAX(CAST(u.[CanRead] AS TINYINT)) AS BIT),
            CAST(MAX(CAST(u.[CanUpdate] AS TINYINT)) AS BIT),
            CAST(MAX(CAST(u.[CanDelete] AS TINYINT)) AS BIT),
            CAST(MAX(CAST(u.[CanShare] AS TINYINT)) AS BIT),
            CAST(MAX(u.[MaxVisibilityTier]) AS TINYINT),
            CAST(MAX(CAST(u.[InheritUpHierarchy] AS TINYINT)) AS BIT),
            CAST(MAX(CAST(u.[PropagatesToLinked] AS TINYINT)) AS BIT),
            u.[SourceKind],
            u.[SourceEntityID],
            u.[SourceRecordKey],
            MAX(u.[ExpiresAt])
        FROM (
            SELECT
                CAST('1409049B-3E4A-4D8D-81EF-E70D9CE50A88' AS UNIQUEIDENTIFIER) AS [EntityID],
                i.[ID] AS [RecordUUID],
                LOWER(CONVERT(NVARCHAR(36), i.[ID])) AS [RecordKey],
                CAST(N'User' AS NVARCHAR(50)) AS [PrincipalType],
                TRY_CONVERT(UNIQUEIDENTIFIER, i.[CreatedByUserID]) AS [PrincipalID],
                CAST(1 AS BIT) AS [CanRead],
                CAST(1 AS BIT) AS [CanUpdate],
                CAST(0 AS BIT) AS [CanDelete],
                CAST(0 AS BIT) AS [CanShare],
                CAST(0 AS TINYINT) AS [MaxVisibilityTier],
                CAST(0 AS BIT) AS [InheritUpHierarchy],
                CAST(1 AS BIT) AS [PropagatesToLinked],
                CAST(N'Owner' AS NVARCHAR(30)) AS [SourceKind],
                CAST('1409049B-3E4A-4D8D-81EF-E70D9CE50A88' AS UNIQUEIDENTIFIER) AS [SourceEntityID],
                LOWER(CONVERT(NVARCHAR(36), i.[ID])) AS [SourceRecordKey],
                CAST(NULL AS DATETIMEOFFSET(7)) AS [ExpiresAt]
            FROM inserted AS i
            WHERE i.[ID] IS NOT NULL
  AND DATALENGTH(LOWER(CONVERT(NVARCHAR(36), i.[ID]))) > 0
  AND TRY_CONVERT(UNIQUEIDENTIFIER, i.[CreatedByUserID]) IS NOT NULL
  AND (i.[IsDeleted] = 0)
            UNION ALL
            SELECT
                CAST('1409049B-3E4A-4D8D-81EF-E70D9CE50A88' AS UNIQUEIDENTIFIER) AS [EntityID],
                i.[ID] AS [RecordUUID],
                LOWER(CONVERT(NVARCHAR(36), i.[ID])) AS [RecordKey],
                CAST(N'Person' AS NVARCHAR(50)) AS [PrincipalType],
                TRY_CONVERT(UNIQUEIDENTIFIER, i.[ContactID]) AS [PrincipalID],
                CAST(1 AS BIT) AS [CanRead],
                CAST(1 AS BIT) AS [CanUpdate],
                CAST(0 AS BIT) AS [CanDelete],
                CAST(0 AS BIT) AS [CanShare],
                CAST(0 AS TINYINT) AS [MaxVisibilityTier],
                CAST(0 AS BIT) AS [InheritUpHierarchy],
                CAST(1 AS BIT) AS [PropagatesToLinked],
                CAST(N'Owner' AS NVARCHAR(30)) AS [SourceKind],
                CAST('1409049B-3E4A-4D8D-81EF-E70D9CE50A88' AS UNIQUEIDENTIFIER) AS [SourceEntityID],
                LOWER(CONVERT(NVARCHAR(36), i.[ID])) AS [SourceRecordKey],
                CAST(NULL AS DATETIMEOFFSET(7)) AS [ExpiresAt]
            FROM inserted AS i
            WHERE i.[ID] IS NOT NULL
  AND DATALENGTH(LOWER(CONVERT(NVARCHAR(36), i.[ID]))) > 0
  AND TRY_CONVERT(UNIQUEIDENTIFIER, i.[ContactID]) IS NOT NULL
  AND (i.[IsDeleted] = 0)
        ) AS u
        GROUP BY u.[EntityID], u.[RecordUUID], u.[RecordKey], u.[PrincipalType], u.[PrincipalID], u.[SourceKind], u.[SourceEntityID], u.[SourceRecordKey];
    END;
END;
GO

-- Project PortalMagicLink wall-clock ExpiresAt (bounded by parent PortalSession.ExpiresAt) into __mj.RecordAccessGrant
GRANT SELECT ON [${flyway:defaultSchema}].[PortalMagicLink] TO [mj_rls_trigger_exec];
GO
SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE OR ALTER TRIGGER [${flyway:defaultSchema}].[trgPortalMagicLink_ProjectEntityAccessPolicy]
ON [${flyway:defaultSchema}].[PortalMagicLink]
WITH EXECUTE AS N'mj_rls_trigger_exec'
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM inserted) AND NOT EXISTS (SELECT 1 FROM deleted) RETURN;
    IF EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted)
       AND NOT (UPDATE([ID]) OR UPDATE([PortalSessionID]) OR UPDATE([Status]) OR UPDATE([ExpiresAt])) RETURN;

    DELETE rag
    FROM [${mjSchema}].[RecordAccessGrant] AS rag
    WHERE rag.[SourceEntityID] = '2B2E8762-39B4-488D-953C-BA1169E774D1'
      AND rag.[SourceKind] = N'Owner'
      AND rag.[SourceRecordKey] IN (
          SELECT LOWER(CONVERT(NVARCHAR(250), [ID])) FROM deleted
          UNION
          SELECT LOWER(CONVERT(NVARCHAR(250), [ID])) FROM inserted
      );

    IF EXISTS (SELECT 1 FROM inserted)
    BEGIN
        INSERT INTO [${mjSchema}].[RecordAccessGrant]
            ([EntityID], [RecordUUID], [RecordKey], [PrincipalType], [PrincipalID],
             [CanRead], [CanUpdate], [CanDelete], [CanShare],
             [MaxVisibilityTier], [InheritUpHierarchy], [PropagatesToLinked],
             [SourceKind], [SourceEntityID], [SourceRecordKey], [ExpiresAt])
        SELECT
            '2B2E8762-39B4-488D-953C-BA1169E774D1',
            i.[ID],
            LOWER(CONVERT(NVARCHAR(36), i.[ID])),
            N'Person',
            ps.[ContactID],
            1, 0, 0, 0, 0, 0, 0,
            N'Owner',
            '2B2E8762-39B4-488D-953C-BA1169E774D1',
            LOWER(CONVERT(NVARCHAR(250), i.[ID])),
            CASE WHEN ps.[ExpiresAt] < i.[ExpiresAt] THEN ps.[ExpiresAt] ELSE i.[ExpiresAt] END
        FROM inserted AS i
        INNER JOIN [${flyway:defaultSchema}].[PortalSession] AS ps ON ps.[ID] = i.[PortalSessionID]
        WHERE i.[Status] = N'Pending'
          AND ps.[Status] = N'Active'
          AND ps.[ContactID] IS NOT NULL;
    END;
END;
GO


-- 5. Atomic Backfill, Permission Binding & Fail-Closed RecordAccessModel Flip

BEGIN TRANSACTION;

-- Backfill policy: SecureThreads: Creator User Participant
INSERT INTO [${mjSchema}].[RecordAccessGrant]
    ([EntityID], [RecordUUID], [RecordKey], [PrincipalType], [PrincipalID],
     [CanRead], [CanUpdate], [CanDelete], [CanShare],
     [MaxVisibilityTier], [InheritUpHierarchy], [PropagatesToLinked],
     [SourceKind], [SourceEntityID], [SourceRecordKey], [ExpiresAt])
SELECT
    '1409049B-3E4A-4D8D-81EF-E70D9CE50A88',
    s.[ID],
    LOWER(CONVERT(NVARCHAR(36), s.[ID])),
    N'User',
    s.[CreatedByUserID],
    1, 1, 0, 0,
    CAST(0 AS TINYINT),
    0, 1,
    N'Owner',
    '1409049B-3E4A-4D8D-81EF-E70D9CE50A88',
    LOWER(CONVERT(NVARCHAR(250), s.[ID])),
    NULL
FROM [${flyway:defaultSchema}].[SecureThread] AS s
WHERE s.[ID] IS NOT NULL
  AND s.[CreatedByUserID] IS NOT NULL
  AND s.[IsDeleted] = 0
  AND NOT EXISTS (
      SELECT 1 FROM [${mjSchema}].[RecordAccessGrant] AS ex
      WHERE ex.[EntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'
        AND ex.[RecordKey] = LOWER(CONVERT(NVARCHAR(36), s.[ID]))
        AND ex.[PrincipalType] = N'User'
        AND ex.[PrincipalID] = s.[CreatedByUserID]
        AND ex.[SourceKind] = N'Owner'
        AND ex.[SourceEntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'
        AND ex.[SourceRecordKey] = LOWER(CONVERT(NVARCHAR(250), s.[ID]))
  );

-- Backfill policy: SecureThreads: Contact Person Participant
INSERT INTO [${mjSchema}].[RecordAccessGrant]
    ([EntityID], [RecordUUID], [RecordKey], [PrincipalType], [PrincipalID],
     [CanRead], [CanUpdate], [CanDelete], [CanShare],
     [MaxVisibilityTier], [InheritUpHierarchy], [PropagatesToLinked],
     [SourceKind], [SourceEntityID], [SourceRecordKey], [ExpiresAt])
SELECT
    '1409049B-3E4A-4D8D-81EF-E70D9CE50A88',
    s.[ID],
    LOWER(CONVERT(NVARCHAR(36), s.[ID])),
    N'Person',
    s.[ContactID],
    1, 1, 0, 0,
    CAST(0 AS TINYINT),
    0, 1,
    N'Owner',
    '1409049B-3E4A-4D8D-81EF-E70D9CE50A88',
    LOWER(CONVERT(NVARCHAR(250), s.[ID])),
    NULL
FROM [${flyway:defaultSchema}].[SecureThread] AS s
WHERE s.[ID] IS NOT NULL
  AND s.[ContactID] IS NOT NULL
  AND s.[IsDeleted] = 0
  AND NOT EXISTS (
      SELECT 1 FROM [${mjSchema}].[RecordAccessGrant] AS ex
      WHERE ex.[EntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'
        AND ex.[RecordKey] = LOWER(CONVERT(NVARCHAR(36), s.[ID]))
        AND ex.[PrincipalType] = N'Person'
        AND ex.[PrincipalID] = s.[ContactID]
        AND ex.[SourceKind] = N'Owner'
        AND ex.[SourceEntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'
        AND ex.[SourceRecordKey] = LOWER(CONVERT(NVARCHAR(250), s.[ID]))
  );

-- Backfill policy: SecureThreads: Message Sender Participant
INSERT INTO [${mjSchema}].[RecordAccessGrant]
    ([EntityID], [RecordUUID], [RecordKey], [PrincipalType], [PrincipalID],
     [CanRead], [CanUpdate], [CanDelete], [CanShare],
     [MaxVisibilityTier], [InheritUpHierarchy], [PropagatesToLinked],
     [SourceKind], [SourceEntityID], [SourceRecordKey], [ExpiresAt])
SELECT
    '1409049B-3E4A-4D8D-81EF-E70D9CE50A88',
    s.[ThreadID],
    LOWER(CONVERT(NVARCHAR(36), s.[ThreadID])),
    N'Person',
    s.[PersonID],
    1, 1, 0, 0,
    CAST(0 AS TINYINT),
    0, 1,
    N'Team',
    '95A23EED-0C13-4D65-965C-FD40C371C870',
    LOWER(CONVERT(NVARCHAR(250), s.[ID])),
    NULL
FROM [${flyway:defaultSchema}].[SecureMessage] AS s
WHERE s.[ThreadID] IS NOT NULL
  AND s.[PersonID] IS NOT NULL
  AND EXISTS (SELECT 1 FROM [${flyway:defaultSchema}].[SecureThread] AS st WHERE st.[ID] = s.[ThreadID] AND st.[IsDeleted] = 0)
  AND NOT EXISTS (
      SELECT 1 FROM [${mjSchema}].[RecordAccessGrant] AS ex
      WHERE ex.[EntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'
        AND ex.[RecordKey] = LOWER(CONVERT(NVARCHAR(36), s.[ThreadID]))
        AND ex.[PrincipalType] = N'Person'
        AND ex.[PrincipalID] = s.[PersonID]
        AND ex.[SourceKind] = N'Team'
        AND ex.[SourceEntityID] = '95A23EED-0C13-4D65-965C-FD40C371C870'
        AND ex.[SourceRecordKey] = LOWER(CONVERT(NVARCHAR(250), s.[ID]))
  );

-- Backfill policy: SecureThreads: FileRequest Staff Participant
INSERT INTO [${mjSchema}].[RecordAccessGrant]
    ([EntityID], [RecordUUID], [RecordKey], [PrincipalType], [PrincipalID],
     [CanRead], [CanUpdate], [CanDelete], [CanShare],
     [MaxVisibilityTier], [InheritUpHierarchy], [PropagatesToLinked],
     [SourceKind], [SourceEntityID], [SourceRecordKey], [ExpiresAt])
SELECT
    '1409049B-3E4A-4D8D-81EF-E70D9CE50A88',
    s.[ThreadID],
    LOWER(CONVERT(NVARCHAR(36), s.[ThreadID])),
    N'User',
    s.[RequestedByUserID],
    1, 1, 0, 0,
    CAST(0 AS TINYINT),
    0, 1,
    N'Team',
    '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27',
    LOWER(CONVERT(NVARCHAR(250), s.[ID])),
    NULL
FROM [${flyway:defaultSchema}].[FileRequest] AS s
WHERE s.[ThreadID] IS NOT NULL
  AND s.[RequestedByUserID] IS NOT NULL
  AND EXISTS (SELECT 1 FROM [${flyway:defaultSchema}].[SecureThread] AS st WHERE st.[ID] = s.[ThreadID] AND st.[IsDeleted] = 0)
  AND NOT EXISTS (
      SELECT 1 FROM [${mjSchema}].[RecordAccessGrant] AS ex
      WHERE ex.[EntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'
        AND ex.[RecordKey] = LOWER(CONVERT(NVARCHAR(36), s.[ThreadID]))
        AND ex.[PrincipalType] = N'User'
        AND ex.[PrincipalID] = s.[RequestedByUserID]
        AND ex.[SourceKind] = N'Team'
        AND ex.[SourceEntityID] = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'
        AND ex.[SourceRecordKey] = LOWER(CONVERT(NVARCHAR(250), s.[ID]))
  );

-- Backfill policy: SecureMessages: Author Person
INSERT INTO [${mjSchema}].[RecordAccessGrant]
    ([EntityID], [RecordUUID], [RecordKey], [PrincipalType], [PrincipalID],
     [CanRead], [CanUpdate], [CanDelete], [CanShare],
     [MaxVisibilityTier], [InheritUpHierarchy], [PropagatesToLinked],
     [SourceKind], [SourceEntityID], [SourceRecordKey], [ExpiresAt])
SELECT
    '95A23EED-0C13-4D65-965C-FD40C371C870',
    s.[ID],
    LOWER(CONVERT(NVARCHAR(36), s.[ID])),
    N'Person',
    s.[PersonID],
    1, 0, 0, 0,
    CAST(0 AS TINYINT),
    0, 1,
    N'Owner',
    '95A23EED-0C13-4D65-965C-FD40C371C870',
    LOWER(CONVERT(NVARCHAR(250), s.[ID])),
    NULL
FROM [${flyway:defaultSchema}].[SecureMessage] AS s
WHERE s.[ID] IS NOT NULL
  AND s.[PersonID] IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM [${mjSchema}].[RecordAccessGrant] AS ex
      WHERE ex.[EntityID] = '95A23EED-0C13-4D65-965C-FD40C371C870'
        AND ex.[RecordKey] = LOWER(CONVERT(NVARCHAR(36), s.[ID]))
        AND ex.[PrincipalType] = N'Person'
        AND ex.[PrincipalID] = s.[PersonID]
        AND ex.[SourceKind] = N'Owner'
        AND ex.[SourceEntityID] = '95A23EED-0C13-4D65-965C-FD40C371C870'
        AND ex.[SourceRecordKey] = LOWER(CONVERT(NVARCHAR(250), s.[ID]))
  );

-- Backfill policy: FileRequests: Requester User
INSERT INTO [${mjSchema}].[RecordAccessGrant]
    ([EntityID], [RecordUUID], [RecordKey], [PrincipalType], [PrincipalID],
     [CanRead], [CanUpdate], [CanDelete], [CanShare],
     [MaxVisibilityTier], [InheritUpHierarchy], [PropagatesToLinked],
     [SourceKind], [SourceEntityID], [SourceRecordKey], [ExpiresAt])
SELECT
    '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27',
    s.[ID],
    LOWER(CONVERT(NVARCHAR(36), s.[ID])),
    N'User',
    s.[RequestedByUserID],
    1, 1, 0, 0,
    CAST(0 AS TINYINT),
    0, 1,
    N'Owner',
    '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27',
    LOWER(CONVERT(NVARCHAR(250), s.[ID])),
    NULL
FROM [${flyway:defaultSchema}].[FileRequest] AS s
WHERE s.[ID] IS NOT NULL
  AND s.[RequestedByUserID] IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM [${mjSchema}].[RecordAccessGrant] AS ex
      WHERE ex.[EntityID] = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'
        AND ex.[RecordKey] = LOWER(CONVERT(NVARCHAR(36), s.[ID]))
        AND ex.[PrincipalType] = N'User'
        AND ex.[PrincipalID] = s.[RequestedByUserID]
        AND ex.[SourceKind] = N'Owner'
        AND ex.[SourceEntityID] = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'
        AND ex.[SourceRecordKey] = LOWER(CONVERT(NVARCHAR(250), s.[ID]))
  );

-- Backfill policy: PortalSessions: Active Contact Owner
INSERT INTO [${mjSchema}].[RecordAccessGrant]
    ([EntityID], [RecordUUID], [RecordKey], [PrincipalType], [PrincipalID],
     [CanRead], [CanUpdate], [CanDelete], [CanShare],
     [MaxVisibilityTier], [InheritUpHierarchy], [PropagatesToLinked],
     [SourceKind], [SourceEntityID], [SourceRecordKey], [ExpiresAt])
SELECT
    '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9',
    s.[ID],
    LOWER(CONVERT(NVARCHAR(36), s.[ID])),
    N'Person',
    s.[ContactID],
    1, 0, 0, 0,
    CAST(0 AS TINYINT),
    0, 0,
    N'Owner',
    '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9',
    LOWER(CONVERT(NVARCHAR(250), s.[ID])),
    s.[ExpiresAt]
FROM [${flyway:defaultSchema}].[PortalSession] AS s
WHERE s.[ID] IS NOT NULL
  AND s.[ContactID] IS NOT NULL
  AND s.[Status] = N'Active'
  AND NOT EXISTS (
      SELECT 1 FROM [${mjSchema}].[RecordAccessGrant] AS ex
      WHERE ex.[EntityID] = '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'
        AND ex.[RecordKey] = LOWER(CONVERT(NVARCHAR(36), s.[ID]))
        AND ex.[PrincipalType] = N'Person'
        AND ex.[PrincipalID] = s.[ContactID]
        AND ex.[SourceKind] = N'Owner'
        AND ex.[SourceEntityID] = '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'
        AND ex.[SourceRecordKey] = LOWER(CONVERT(NVARCHAR(250), s.[ID]))
  );

-- Backfill PortalMagicLink wall-clock ExpiresAt grants (bounded by parent PortalSession.ExpiresAt)
INSERT INTO [${mjSchema}].[RecordAccessGrant]
    ([EntityID], [RecordUUID], [RecordKey], [PrincipalType], [PrincipalID],
     [CanRead], [CanUpdate], [CanDelete], [CanShare],
     [MaxVisibilityTier], [InheritUpHierarchy], [PropagatesToLinked],
     [SourceKind], [SourceEntityID], [SourceRecordKey], [ExpiresAt])
SELECT
    '2B2E8762-39B4-488D-953C-BA1169E774D1',
    pml.[ID],
    LOWER(CONVERT(NVARCHAR(36), pml.[ID])),
    N'Person',
    ps.[ContactID],
    1, 0, 0, 0, 0, 0, 0,
    N'Owner',
    '2B2E8762-39B4-488D-953C-BA1169E774D1',
    LOWER(CONVERT(NVARCHAR(250), pml.[ID])),
    CASE WHEN ps.[ExpiresAt] < pml.[ExpiresAt] THEN ps.[ExpiresAt] ELSE pml.[ExpiresAt] END
FROM [${flyway:defaultSchema}].[PortalMagicLink] AS pml
INNER JOIN [${flyway:defaultSchema}].[PortalSession] AS ps ON ps.[ID] = pml.[PortalSessionID]
WHERE pml.[Status] = N'Pending'
  AND ps.[Status] = N'Active'
  AND ps.[ContactID] IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM [${mjSchema}].[RecordAccessGrant] AS ex
      WHERE ex.[EntityID] = '2B2E8762-39B4-488D-953C-BA1169E774D1'
        AND ex.[RecordKey] = LOWER(CONVERT(NVARCHAR(36), pml.[ID]))
        AND ex.[PrincipalType] = N'Person'
        AND ex.[PrincipalID] = ps.[ContactID]
        AND ex.[SourceKind] = N'Owner'
        AND ex.[SourceEntityID] = '2B2E8762-39B4-488D-953C-BA1169E774D1'
        AND ex.[SourceRecordKey] = LOWER(CONVERT(NVARCHAR(250), pml.[ID]))
  );

UPDATE [${mjSchema}].[EntityPermission]
SET [ReadRLSFilterID] = '8D526161-8B1E-4455-AB5B-8ABEC6DFB85E'
WHERE [EntityID] = '1409049B-3E4A-4D8D-81EF-E70D9CE50A88'
  AND [RoleID] = 'E0AFCCEC-6A37-EF11-86D4-000D3A4E707E'
  AND ([Type] IS NULL OR [Type] = N'Allow');

UPDATE [${mjSchema}].[EntityPermission]
SET [ReadRLSFilterID] = '7EB053CE-8D23-4F0C-82D7-29AF6F4D77B9'
WHERE [EntityID] = '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9'
  AND [RoleID] = 'E0AFCCEC-6A37-EF11-86D4-000D3A4E707E'
  AND ([Type] IS NULL OR [Type] = N'Allow');

UPDATE [${mjSchema}].[EntityPermission]
SET [ReadRLSFilterID] = '469B50A1-3DFE-47C2-B3B0-596599ED0257'
WHERE [EntityID] = '2B2E8762-39B4-488D-953C-BA1169E774D1'
  AND [RoleID] = 'E0AFCCEC-6A37-EF11-86D4-000D3A4E707E'
  AND ([Type] IS NULL OR [Type] = N'Allow');

UPDATE [${mjSchema}].[EntityPermission]
SET [ReadRLSFilterID] = 'FBB12C6E-4930-4DAB-A087-08CB9333D1B1'
WHERE [EntityID] = '95A23EED-0C13-4D65-965C-FD40C371C870'
  AND [RoleID] = 'E0AFCCEC-6A37-EF11-86D4-000D3A4E707E'
  AND ([Type] IS NULL OR [Type] = N'Allow');

UPDATE [${mjSchema}].[EntityPermission]
SET [ReadRLSFilterID] = '0BC1AA87-BE2E-4DA0-AB5D-7C1C5984BB75'
WHERE [EntityID] = 'C08C5B36-FFFD-455B-849E-9481C8E1286C'
  AND [RoleID] = 'E0AFCCEC-6A37-EF11-86D4-000D3A4E707E'
  AND ([Type] IS NULL OR [Type] = N'Allow');

UPDATE [${mjSchema}].[EntityPermission]
SET [ReadRLSFilterID] = '13C7C50F-BAE5-4D30-B105-C2527B015CB0'
WHERE [EntityID] = '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27'
  AND [RoleID] = 'E0AFCCEC-6A37-EF11-86D4-000D3A4E707E'
  AND ([Type] IS NULL OR [Type] = N'Allow');

UPDATE [${mjSchema}].[Entity]
SET [RecordAccessModel] = N'RecordGrant'
WHERE [ID] IN ('1409049B-3E4A-4D8D-81EF-E70D9CE50A88', '8A83C1E4-F2CB-4DAA-87B5-FA9573A2C1F9', '2B2E8762-39B4-488D-953C-BA1169E774D1', '95A23EED-0C13-4D65-965C-FD40C371C870', 'C08C5B36-FFFD-455B-849E-9481C8E1286C', '92B5FC8B-0F4C-47DC-B57D-5A56FF77FC27');

COMMIT TRANSACTION;
GO
