// Types only. Chats live in the RentCreeb backend; lib/adapters.ts converts them to this shape.

export interface SeenEntry {
  userId: string;
  seenAt: Date;
}

export type MessageType =
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'file'
  | 'location'
  | 'contact'
  | 'sticker'
  | 'deleted';

export type MessageStatus = 'sent' | 'delivered' | 'seen';

export interface MessageProps {
  _id: string;
  chatId: string;
  sender: string | any;  // populated `User` object or just id
  receiver: string | any;
  messageType?: MessageType;
  content?: string;
  mediaUrl?: string;
  mediaMimeType?: string;
  replyTo?: string | MessageProps;
  forwarded?: boolean;
  status?: MessageStatus;
  seenBy?: SeenEntry[];
  createdAt?: Date;
  updatedAt?: Date;
}
