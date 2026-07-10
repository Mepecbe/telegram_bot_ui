/* eslint-disable @typescript-eslint/naming-convention */
import { Context } from ".";
import { Attachment } from "./attachments";
import { InlineButton } from "./inline-types";
import { CallbackQuery, KeyboardButton, Message, ParseModes } from "./tg";

export type Layout = number[] | number | null;

export const enum MessageKeyboardTypes {
	Reply,
	Inline,
	Remove,
}

export type MessageKeyboardBase = {
	layout?: Layout;
};

export type MessageReplyKeyboard = MessageKeyboardBase & {
	type: MessageKeyboardTypes.Reply;
	buttons: KeyboardButton[];
};

export type MessageInlineKeyboard = MessageKeyboardBase & {
	type: MessageKeyboardTypes.Inline;
	label?: string;
	buttons: InlineButton[];
};

export type MessageRemoveKeyboard = {
	type: MessageKeyboardTypes.Remove;
};

export type MessageKeyboard = MessageReplyKeyboard | MessageInlineKeyboard | MessageRemoveKeyboard;

export type LinkPreviewOption = {
	/**
	 * True, если предварительный просмотр ссылки отключен
	 */
	is_disabled?: boolean;

	/**
	 * URL для использования в предварительном просмотре ссылки.
	 * Если пусто, то будет использован первый URL, найденный в тексте сообщения
	 */
	url?: string;

	/**
	 * True, если предполагается, что медиа в предварительном просмотре ссылки будет сжато;
	 * Игнорируется, если URL явно не указан или изменение размера медиа не поддерживается для предварительного просмотра.
	 */
	prefer_small_media?: boolean;

	/**
	 * True, если предполагается, что медиа в предварительном просмотре ссылки будет увеличено;
	 * Игнорируется, если URL явно не указан или изменение размера медиа не поддерживается для предварительного просмотра.
	 */
	prefer_large_media?: boolean;

	/*
	 * True, если предварительный просмотр ссылки должен отображаться над текстом сообщения
	 * В противном случае предварительный просмотр ссылки будет отображаться под текстом сообщения.
	 * */
	show_above_text?: boolean;
};

export type InterfaceMessage = {
	text?: string;
	attachment?: Attachment | Attachment[];
	keyboard?: MessageKeyboard;
	options?: CommonMessageOptions;
	protect_content?: boolean;
	message_effect_id?: string;
	link_preview_options?: LinkPreviewOption;
};

export type PreHandler = (context: Context, msg: Message) => Promise<boolean> | boolean;

export type PreCallbackHandler = (context: Context, callbackQuery: CallbackQuery) => Promise<boolean> | boolean;

export type CommonMessageOptions = {
	parse_mode?: ParseModes;
	disable_web_page_preview?: boolean;
	disable_notification?: boolean;
	reply_to_message?: Message;

	/**
	 * True, если необходимо закрыть медиа анимацией спойлера
	 */
	has_spoiler?: boolean;

	/**
	 * True, если необходимо отображать описание перед медиа
	 */
	show_caption_above_media?: boolean;
};

export interface ITgUserManager {
	findTgUser(userTgId: number): void;
}
export { Context };

