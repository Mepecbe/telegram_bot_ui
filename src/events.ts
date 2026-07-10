import { Chat } from "./tg/types/types";

export type OnMigrateChat = {
	readonly migrate_from_channel: Chat;
	readonly migrate_to_channel_id: number;
};

export type OnNewChatTitle = {
	readonly chat: Chat;
	readonly new_chat_title: string;
};