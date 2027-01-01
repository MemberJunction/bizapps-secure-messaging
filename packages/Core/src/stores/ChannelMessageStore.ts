import { Metadata, RunView, UserInfo } from '@memberjunction/core';
import { PortalSessionContext } from '../services/PortalAuthService.js';
import {
    MessageStore,
    SecureMessageView,
    CreateMessageInput,
    CreateMessageResult,
    CreateOutboundMessageInput,
    ImportMessagesInput,
    ImportMessagesResult,
    notifyMessage,
} from './MessageStore.js';

interface ChannelMessageRow {
    ID: string;
    Sender: string;
    Recipient: string;
    Subject?: string | null;
    MessageContent: string;
    ReceivedAt: string;
    ApprovedReplyContent?: string | null;
    SentContent?: string | null;
    SentAt?: string | null;
    ParentID?: string | null;
    MessageFormat?: string | null;
}

interface ChannelMessageContextRow {
    ID: string;
    ChannelID: string;
    Sender: string;
    PersonID: string | null;
}

/**
 * Optional adapter that bridges secure messages to the 'Channel Messages' entity (provided
 * by Izzy / the MJ communication platform). Enabling this backend makes secure web messages
 * flow through MJ's standard ChannelMessage AI pipeline (generation, approval, audit).
 *
 * This store is NOT required for the app to function — it is selected via
 * SECURE_MESSAGING_MESSAGE_BACKEND=channel only when the Channel Messages entity exists.
 */
export class ChannelMessageStore implements MessageStore {
    async getThreadMessages(
        session: PortalSessionContext,
        threadId: string,
        systemUser: UserInfo
    ): Promise<SecureMessageView[]> {
        const rv = new RunView();
        const result = await rv.RunView<ChannelMessageRow>({
            EntityName: 'Channel Messages',
            ExtraFilter: `ThreadID = '${threadId.replace(/'/g, "''")}'`,
            Fields: [
                'ID',
                'Sender',
                'Recipient',
                'Subject',
                'MessageContent',
                'ReceivedAt',
                'ApprovedReplyContent',
                'SentContent',
                'SentAt',
                'ParentID',
                'MessageFormat',
            ],
            OrderBy: 'ReceivedAt ASC',
            ResultType: 'simple',
        }, systemUser);

        if (!result.Success) {
            throw new Error(result.ErrorMessage || 'Failed to load messages');
        }

        return result.Results.map(msg => ({
            id: msg.ID,
            sender: msg.Sender,
            recipient: msg.Recipient,
            subject: msg.Subject ?? undefined,
            content: msg.MessageContent,
            receivedAt: msg.ReceivedAt,
            // Contact-safe pipeline output only: the unapproved AI draft (GeneratedReplyContent)
            // and the Generation/Approval status columns are internal and never leave the server.
            approvedReply: msg.ApprovedReplyContent ?? undefined,
            sentContent: msg.SentContent ?? undefined,
            sentAt: msg.SentAt ?? undefined,
            parentId: msg.ParentID ?? undefined,
            messageFormat: msg.MessageFormat ?? undefined,
        }));
    }

    async createMessage(
        session: PortalSessionContext,
        threadId: string,
        input: CreateMessageInput,
        systemUser: UserInfo
    ): Promise<CreateMessageResult> {
        const md = new Metadata();
        const entity = await md.GetEntityObject('Channel Messages', systemUser);
        entity.NewRecord();
        // v2 has no session-level channel id; the thread is the conversation grouping, so the
        // Channel Messages ChannelID is keyed to the SecureThread id (matches the old per-thread id).
        entity.Set('ChannelID', threadId);
        entity.Set('ThreadID', threadId);
        entity.Set('Sender', session.contactEmail);
        entity.Set('Recipient', ''); // Org receives — no specific recipient address
        entity.Set('MessageContent', input.content.trim());
        entity.Set('ReceivedAt', new Date().toISOString());
        entity.Set('GenerationStatus', 'Read'); // triggers AI processing
        entity.Set('IsSecure', true);
        // The Channel Messages entity uses PersonID (FK to MJ_BizApps_Common: People),
        // not ContactID. The session's contactId holds the Person ID.
        entity.Set('PersonID', session.contactId);
        entity.Set('MessageFormat', 'text');

        if (input.subject) {
            entity.Set('Subject', input.subject.trim());
        }

        const saved = await entity.Save();
        if (!saved) {
            throw new Error(entity.LatestResult?.CompleteMessage || 'Failed to create message');
        }

        const messageId = entity.Get('ID') as string;
        await notifyMessage({
            threadId,
            messageId,
            direction: 'Inbound',
            sessionId: session.sessionId,
            contactEmail: session.contactEmail,
        });

        return { messageId };
    }

    async createOutboundMessage(
        threadId: string,
        input: CreateOutboundMessageInput,
        systemUser: UserInfo
    ): Promise<CreateMessageResult> {
        // Resolve the thread's channel + contact from its newest ChannelMessage.
        const rv = new RunView();
        const ctx = await rv.RunView<ChannelMessageContextRow>({
            EntityName: 'Channel Messages',
            ExtraFilter: `ThreadID = '${threadId.replace(/'/g, "''")}'`,
            Fields: ['ID', 'ChannelID', 'Sender', 'PersonID'],
            OrderBy: 'ReceivedAt DESC',
            MaxRows: 1,
            ResultType: 'simple',
        }, systemUser);
        const ref = ctx.Success ? ctx.Results?.[0] : undefined;
        if (!ref) {
            throw new Error(`No channel message found for thread ${threadId}`);
        }

        const md = new Metadata();
        const entity = await md.GetEntityObject('Channel Messages', systemUser);
        entity.NewRecord();
        entity.Set('ChannelID', ref.ChannelID);
        entity.Set('ThreadID', threadId);
        entity.Set('Sender', input.senderEmail);
        entity.Set('Recipient', ref.Sender); // reply goes back to the contact who wrote in
        entity.Set('MessageContent', input.content.trim());
        const sentAt = new Date();
        entity.Set('ReceivedAt', sentAt.toISOString());
        entity.Set('SentContent', input.content.trim());
        entity.Set('SentAt', sentAt.toISOString());
        entity.Set('IsSecure', true);
        entity.Set('PersonID', ref.PersonID);
        entity.Set('MessageFormat', 'text');
        if (input.subject) {
            entity.Set('Subject', input.subject.trim());
        }

        const saved = await entity.Save();
        if (!saved) {
            throw new Error(entity.LatestResult?.CompleteMessage || 'Failed to create outbound message');
        }

        await notifyMessage({
            threadId,
            messageId: entity.Get('ID') as string,
            direction: 'Outbound',
            contactEmail: ref.Sender as string | undefined,
            actorUserId: input.actorUserId,
            createdAt: sentAt,
        });

        return { messageId: entity.Get('ID') as string };
    }

    async importMessages(
        input: ImportMessagesInput,
        systemUser: UserInfo
    ): Promise<ImportMessagesResult> {
        const md = new Metadata();
        const messageIds: string[] = [];

        // Copy each prior message into the channel-backed secure thread, preserving direction /
        // sender / timestamp. Channel Messages is an external (Izzy) entity, so we use untyped
        // .Set() here as elsewhere in this adapter. No notifier fires (historical copies).
        for (const msg of input.messages) {
            const entity = await md.GetEntityObject('Channel Messages', systemUser);
            entity.NewRecord();
            // Channel-backed promotion is the optional path (owned store is default). We group
            // imported rows by the secure session id since this input carries no Izzy ChannelID.
            entity.Set('ChannelID', input.sessionId);
            entity.Set('ThreadID', input.threadId);
            entity.Set('Sender', msg.sender);
            entity.Set('Recipient', msg.recipient ?? '');
            entity.Set('MessageContent', msg.content);
            entity.Set('ReceivedAt', msg.receivedAt ?? new Date().toISOString());
            entity.Set('IsSecure', true);
            entity.Set('IsImported', true);
            entity.Set('SourceChannel', input.sourceChannel);
            entity.Set('PersonID', input.contactId);
            entity.Set('MessageFormat', 'text');
            if (msg.subject) {
                entity.Set('Subject', msg.subject);
            }

            if (!(await entity.Save())) {
                throw new Error(entity.LatestResult?.CompleteMessage || 'Failed to import message');
            }
            messageIds.push(entity.Get('ID') as string);
        }

        return { messageIds };
    }
}
