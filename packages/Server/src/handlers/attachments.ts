import { Request, Response } from 'express';
import { RunView, UserInfo } from '@memberjunction/core';
import { PortalRequest, assertThreadAccess, assertThreadWritable } from './middleware.js';
import { getFileStore, getSecureMessagingConfig } from '@mj-biz-apps/secure-messaging-core';

const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

/**
 * Object-level authorization for the OPTIONAL message linkage on uploads: when the caller names a
 * message to attach the uploaded file to, that message must belong to THIS thread. Without this
 * check, any authenticated contact could plant their uploaded file onto a message in someone
 * ELSE's conversation by supplying that message's ID — and message IDs are sequential GUIDs
 * (NEWSEQUENTIALID), so cross-thread IDs are predictable from the contact's own message IDs. The
 * planted file would then surface in the victim message's related "Message Files" view on the
 * staff side.
 */
async function messageBelongsToThread(
    entityName: string,
    messageId: string,
    threadId: string,
    systemUser: UserInfo
): Promise<boolean> {
    if (!UUID_REGEX.test(messageId) || !UUID_REGEX.test(threadId)) {
        return false;
    }
    const rv = new RunView();
    const res = await rv.RunView<{ ID: string }>({
        EntityName: entityName,
        ExtraFilter: `ID = '${messageId.replace(/'/g, "''")}' AND ThreadID = '${threadId.replace(/'/g, "''")}'`,
        Fields: ['ID'],
        MaxRows: 1,
        ResultType: 'simple',
    }, systemUser);
    return res.Success && res.Results.length > 0;
}

/**
 * GET /threads/:threadId/attachments
 *
 * Lists all files attached to messages in the thread.
 */
export async function getThreadAttachments(req: Request, res: Response): Promise<void> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const access = await assertThreadAccess(req as PortalRequest, res);
    if (!access) return;
    const { systemUser, threadId } = access;

    try {
        const files = await getFileStore().listThreadFiles(threadId, systemUser);
        res.json({
            attachments: files.map(f => ({
                id: f.messageFileId,
                artifactId: f.artifactId,
                fileId: f.fileId,
                filename: f.filename,
                contentType: f.contentType,
                size: f.size,
            })),
        });
    } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        console.error(`Secure Messaging get attachments error: ${msg}`);
        res.status(500).json({ error: 'Failed to load attachments' });
    }
}

/**
 * POST /threads/:threadId/attachments
 *
 * Uploads a file (multipart/form-data, field name "file") and attaches it to the thread.
 * Bytes are stored in core MJ File Storage and wrapped as an MJ Artifact.
 *
 * Optional body field "secureMessageId" or "externalMessageId" links the file to a
 * specific message; otherwise it is attached at the thread level.
 */
export async function uploadAttachment(req: Request, res: Response): Promise<void> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const access = await assertThreadAccess(req as PortalRequest, res);
    if (!access) return;
    if (!assertThreadWritable(access, res)) return;
    const { systemUser, threadId } = access;

    const file = (req as Request & { file?: Express.Multer.File }).file;
    if (!file || !file.buffer || file.buffer.length === 0) {
        res.status(400).json({ error: 'No file uploaded (expected multipart field "file")' });
        return;
    }

    const secureMessageId = typeof req.body?.secureMessageId === 'string' ? req.body.secureMessageId : undefined;
    const externalMessageId = typeof req.body?.externalMessageId === 'string' ? req.body.externalMessageId : undefined;

    try {
        // A caller-supplied message linkage must point at a message INSIDE this thread (see
        // messageBelongsToThread above). The external (Channel) linkage is only meaningful when
        // the channel backend is configured; otherwise it is rejected outright.
        if (secureMessageId && !(await messageBelongsToThread(
            'MJ_BizApps_SecureMessaging: Secure Messages', secureMessageId, threadId, systemUser))) {
            res.status(404).json({ error: 'Message not found in this thread' });
            return;
        }
        if (externalMessageId && (
            getSecureMessagingConfig().messageBackend !== 'channel'
            || !(await messageBelongsToThread('Channel Messages', externalMessageId, threadId, systemUser)))) {
            res.status(404).json({ error: 'Message not found in this thread' });
            return;
        }

        const stored = await getFileStore().store(
            {
                filename: file.originalname,
                contentType: file.mimetype || 'application/octet-stream',
                bytes: file.buffer,
            },
            {
                threadId,
                secureMessageId,
                externalMessageId,
            },
            systemUser
        );

        res.status(201).json({
            attachmentId: stored.messageFileId,
            artifactId: stored.artifactId,
            filename: stored.filename,
            contentType: stored.contentType,
            size: stored.size,
            status: 'created',
        });
    } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        console.error(`Secure Messaging upload attachment error: ${msg}`);
        // Configuration problems (no storage account) and size limits are client-actionable.
        if (/storage account|maximum size|empty/i.test(msg)) {
            res.status(400).json({ error: msg });
            return;
        }
        res.status(500).json({ error: 'Failed to upload attachment' });
    }
}

/**
 * GET /threads/:threadId/attachments/:attachmentId/download
 *
 * Returns a pre-authenticated download URL for a stored file.
 */
export async function downloadAttachment(req: Request, res: Response): Promise<void> {  // case-violation-ok-legacy-back-compat: Legacy public API (>14d) — preserved for backwards compatibility
    const access = await assertThreadAccess(req as PortalRequest, res);
    if (!access) return;
    const { systemUser, threadId } = access;
    const attachmentId = String(req.params.attachmentId);

    try {
        const url = await getFileStore().getDownloadUrl(attachmentId, threadId, systemUser);
        res.json({ url });
    } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        console.error(`Secure Messaging download attachment error: ${msg}`);
        if (/not found/i.test(msg)) {
            res.status(404).json({ error: msg });
            return;
        }
        res.status(500).json({ error: 'Failed to generate download URL' });
    }
}
