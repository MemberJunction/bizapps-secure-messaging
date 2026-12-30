import { Metadata, RunView, UserInfo } from '@memberjunction/core';
import { FileStorageEngine } from '@memberjunction/storage';
import type {
    MJArtifactEntity,
    MJArtifactVersionEntity,
    MJFileEntity,
} from '@memberjunction/core-entities';
import {
    mjBizAppsSecureMessagingMessageFileEntity,
    SecureMessagingEngineBase,
} from '@mj-biz-apps/secure-messaging-entities';

/** Maximum upload size, mirroring the cap MJ's attachment pipeline uses. */
export const MAX_FILE_BYTES = 25 * 1024 * 1024;

/** Canonical UUID shape (8-4-4-4-12 hex). */
const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

interface MessageFileRow {
    ID: string;
    ArtifactID: string | null;
    FileID: string | null;
    Filename: string;
    ContentType: string | null;
    Size: number | null;
}

interface ArtifactVersionRow {
    ID: string;
    FileID: string | null;
    FileName: string | null;
    MimeType: string | null;
}

interface MessageFileLinkRow {
    ID: string;
    FileID: string | null;
}

/**
 * Asserts that a caller-supplied ID is a well-formed UUID before it is interpolated into a SQL
 * filter. These IDs arrive from request params/body, so this is the injection guard.
 */
function assertUuid(value: string, label: string): string {
    if (!UUID_REGEX.test(value)) {
        throw new Error(`${label} is not a valid ID`);
    }
    return value;
}

/**
 * Normalizes a caller-supplied filename before it reaches the storage path or any persisted
 * record: strips path separators (`/`, `\`), ASCII control characters, and Unicode
 * bidirectional-override characters (U+202A–U+202E, U+2066–U+2069, which can visually spoof
 * an extension), replacing each with `_`. Uploaded filenames are attacker-controlled input.
 */
export function sanitizeFilename(filename: string): string {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    // eslint-disable-next-line no-control-regex
    const cleaned = filename.replace(/[/\\\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, '_').trim();
    if (!cleaned || cleaned === '.' || cleaned === '..') {
        return 'file';
    }
    return cleaned;
}

export interface StoreFileInput {  // case-violation-ok-legacy-back-compat: Legacy exported type contract (>14d) — renaming breaks consumers
    filename: string;
    contentType: string;
    bytes: Buffer;
}

export interface StoreFileContext {  // case-violation-ok-legacy-back-compat: Legacy exported type contract (>14d) — renaming breaks consumers
    threadId: string;
    /** The owned SecureMessage ID, when the file attaches to an owned-store message. */
    secureMessageId?: string;
    /** The external (Channel) message ID, when using the channel adapter. */
    externalMessageId?: string;
}

export interface StoredFile {  // case-violation-ok-legacy-back-compat: Legacy exported type contract (>14d) — renaming breaks consumers
    messageFileId: string;
    artifactId: string;
    fileId: string;
    filename: string;
    contentType: string;
    size: number;
}

/**
 * Stores uploaded file bytes using only **core** MemberJunction primitives, so the app
 * is app-agnostic:
 *   1. bytes → MJ: Files via FileStorageEngine (lands in the configured storage provider)
 *   2. wrap in MJ: Artifacts + MJ: Artifact Versions (ContentMode='File') — when present,
 *      Izzy's AI attachment pipeline picks these up automatically
 *   3. link to a secure message via __mj_BizAppsSecureMessaging.MessageFile
 *
 * Requires a FileStorageAccount to be configured in the host instance.
 */
export class ArtifactFileStore {
    /** Resolves the Artifact Type ID best matching a MIME type via SecureMessagingEngineBase cache. */
    private async resolveArtifactTypeId(contentType: string, systemUser: UserInfo): Promise<string> {
        await SecureMessagingEngineBase.Instance.Config(false, systemUser);
        const typeId = SecureMessagingEngineBase.Instance.ResolveArtifactTypeId(contentType);
        if (!typeId) {
            throw new Error('No enabled MJ Artifact Types are configured');
        }
        return typeId;
    }

    /** Stores a file and links it to a secure message. */
    async store(input: StoreFileInput, ctx: StoreFileContext, systemUser: UserInfo): Promise<StoredFile> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
        if (input.bytes.length === 0) {
            throw new Error('Uploaded file is empty');
        }
        if (input.bytes.length > MAX_FILE_BYTES) {
            throw new Error(`File exceeds the maximum size of ${MAX_FILE_BYTES} bytes`);
        }

        // The uploaded filename flows into the storage provider path and persisted records —
        // normalize it before ANY use (path traversal / control chars / bidi spoofing).
        const filename = sanitizeFilename(input.filename);

        const engine = FileStorageEngine.Instance;
        await engine.Config(false, systemUser);
        if (!engine.HasStorageAccounts) {
            throw new Error('No file storage account is configured in this MemberJunction instance');
        }

        // 1. bytes → MJ: Files (provider holds the actual bytes)
        const upload = await engine.UploadFile({
            content: input.bytes,
            fileName: filename,
            mimeType: input.contentType,
            contextUser: systemUser,
        });

        const md = new Metadata();

        // 2a. MJ: Artifacts
        const typeId = await this.resolveArtifactTypeId(input.contentType, systemUser);
        const artifact = await md.GetEntityObject<MJArtifactEntity>('MJ: Artifacts', systemUser);
        artifact.NewRecord();
        artifact.Name = filename;
        artifact.TypeID = typeId;
        artifact.UserID = systemUser.ID;
        if (!(await artifact.Save())) {
            throw new Error(artifact.LatestResult?.CompleteMessage || 'Failed to create artifact');
        }

        // 2b. MJ: Artifact Versions (file mode → references MJ: Files)
        const version = await md.GetEntityObject<MJArtifactVersionEntity>('MJ: Artifact Versions', systemUser);
        version.NewRecord();
        version.ArtifactID = artifact.ID;
        version.VersionNumber = 1;
        version.ContentMode = 'File';
        version.FileID = upload.FileID;
        version.MimeType = input.contentType;
        version.FileName = filename;
        version.ContentSizeBytes = input.bytes.length;
        version.UserID = systemUser.ID;
        if (!(await version.Save())) {
            throw new Error(version.LatestResult?.CompleteMessage || 'Failed to create artifact version');
        }

        // 3. __mj_BizAppsSecureMessaging.MessageFile link
        const link = await md.GetEntityObject<mjBizAppsSecureMessagingMessageFileEntity>(
            'MJ_BizApps_SecureMessaging: Message Files',
            systemUser
        );
        link.NewRecord();
        if (ctx.secureMessageId) link.SecureMessageID = ctx.secureMessageId;
        if (ctx.externalMessageId) link.ExternalMessageID = ctx.externalMessageId;
        link.ThreadID = ctx.threadId;
        link.ArtifactID = artifact.ID;
        link.FileID = upload.FileID;
        link.Filename = filename;
        link.ContentType = input.contentType;
        link.Size = input.bytes.length;
        if (!(await link.Save())) {
            throw new Error(link.LatestResult?.CompleteMessage || 'Failed to link file to message');
        }

        return {
            messageFileId: link.ID,
            artifactId: artifact.ID,
            fileId: upload.FileID,
            filename,
            contentType: input.contentType,
            size: input.bytes.length,
        };
    }

    /** Lists files attached to a thread. */
    async listThreadFiles(threadId: string, systemUser: UserInfo): Promise<StoredFile[]> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
        const rv = new RunView();
        const result = await rv.RunView<MessageFileRow>({
            EntityName: 'MJ_BizApps_SecureMessaging: Message Files',
            ExtraFilter: `ThreadID = '${threadId.replace(/'/g, "''")}'`,
            Fields: ['ID', 'ArtifactID', 'FileID', 'Filename', 'ContentType', 'Size'],
            OrderBy: '__mj_CreatedAt ASC',
            ResultType: 'simple',
        }, systemUser);

        if (!result.Success) {
            throw new Error(result.ErrorMessage || 'Failed to load files');
        }

        return result.Results.map(r => ({
            messageFileId: r.ID,
            artifactId: r.ArtifactID ?? '',
            fileId: r.FileID ?? '',
            filename: r.Filename,
            contentType: r.ContentType ?? '',
            size: Number(r.Size ?? 0),
        }));
    }

    /**
     * Loads the raw bytes + metadata of an artifact's latest version (file mode). Used by
     * integrations (e.g. e-signature) that need the actual document content.
     */
    async loadArtifactDocument(  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
        artifactId: string,
        systemUser: UserInfo
    ): Promise<{ bytes: Buffer; filename: string; contentType: string }> {
        const rv = new RunView();
        const versionResult = await rv.RunView<ArtifactVersionRow>({
            EntityName: 'MJ: Artifact Versions',
            ExtraFilter: `ArtifactID = '${assertUuid(artifactId, 'artifactId')}'`,
            Fields: ['ID', 'FileID', 'FileName', 'MimeType'],
            OrderBy: 'VersionNumber DESC',
            MaxRows: 1,
            ResultType: 'simple',
        }, systemUser);

        if (!versionResult.Success || versionResult.Results.length === 0) {
            throw new Error('Artifact has no versions');
        }
        const version = versionResult.Results[0];
        const fileId = version.FileID;
        if (!fileId) {
            throw new Error('Artifact version is not stored as a file (ContentMode is not File)');
        }

        const md = new Metadata();
        const file = await md.GetEntityObject<MJFileEntity>('MJ: Files', systemUser);
        if (!(await file.Load(fileId))) {
            throw new Error('Underlying file record not found');
        }

        const engine = FileStorageEngine.Instance;
        await engine.Config(false, systemUser);
        const resolved = engine.ResolveStorageAccount();
        if (!resolved) {
            throw new Error('No file storage account is configured');
        }
        const driver = await engine.GetDriver(resolved.account.ID, systemUser);
        const bytes = await driver.GetObject({ fullPath: file.ProviderKey || file.Name });

        return {
            bytes,
            filename: version.FileName || file.Name,
            contentType: version.MimeType || file.ContentType || 'application/octet-stream',
        };
    }

    /**
     * Returns a pre-authenticated download URL for a stored file (by MessageFile ID),
     * resolving the underlying MJ: Files record and its storage provider.
     */
    async getDownloadUrl(messageFileId: string, threadId: string, systemUser: UserInfo): Promise<string> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
        const rv = new RunView();
        const linkResult = await rv.RunView<MessageFileLinkRow>({
            EntityName: 'MJ_BizApps_SecureMessaging: Message Files',
            ExtraFilter: `ID = '${assertUuid(messageFileId, 'messageFileId')}' AND ThreadID = '${threadId.replace(/'/g, "''")}'`,
            Fields: ['ID', 'FileID'],
            MaxRows: 1,
            ResultType: 'simple',
        }, systemUser);

        if (!linkResult.Success || linkResult.Results.length === 0) {
            throw new Error('File not found in this thread');
        }
        const fileId = linkResult.Results[0].FileID;
        if (!fileId) {
            throw new Error('Underlying file record not found');
        }

        const md = new Metadata();
        const file = await md.GetEntityObject<MJFileEntity>('MJ: Files', systemUser);
        if (!(await file.Load(fileId))) {
            throw new Error('Underlying file record not found');
        }

        // Use the engine's INITIALIZED driver (built with the account's decrypted credential),
        // exactly as getFileBytes does. The standalone createDownloadUrl(provider, …) util builds
        // a credential-less, uninitialized driver (its `_client` is undefined) — which crashes on
        // providers like Box that need an authenticated client to resolve the path.
        const engine = FileStorageEngine.Instance;
        await engine.Config(false, systemUser);
        const resolved = engine.ResolveStorageAccount();
        if (!resolved) {
            throw new Error('No file storage account is configured');
        }
        const driver = await engine.GetDriver(resolved.account.ID, systemUser);
        return driver.CreatePreAuthDownloadUrl(file.ProviderKey || file.Name);
    }
}

let _fileStore: ArtifactFileStore | null = null;

/** Returns the singleton file store. */
export function getFileStore(): ArtifactFileStore {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    if (!_fileStore) {
        _fileStore = new ArtifactFileStore();
    }
    return _fileStore;
}
