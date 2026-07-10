import { MessageEntity, ReplyMarkup } from "./types";

/**
 * Describes a rich message to be sent. Exactly one of the fields html or markdown must be used.
 */
export type InputRichMessage = {
	/**
	 * Optional. Content of the rich message to send described using HTML formatting. See rich message formatting options for more details.
	 */
	html?: string;

	markdown?: string;

	/**
	 * Optional. Pass True if the rich message must be shown right-to-left
	 */
	is_rtl?: boolean;

	/**
	 * Optional. Pass True to skip automatic detection of entities (e.g., URLs, email addresses, username mentions, hashtags, cashtags, bot commands, or phone numbers) in the text
	 */
	skip_entity_detection?: boolean;
}

export type SuggestedPostPrice = {
	/**
	 * Currency in which the post will be paid. Currently, must be one of “XTR” for Telegram Stars or “TON” for toncoins.
	 */
	currency: "XTR" | "TON";

	/**
	 * The amount of the currency that will be paid for the post in the smallest units of the currency, i.e. Telegram Stars or nanotoncoins. Currently, price in Telegram Stars must be between 5 and 100000, and price in nanotoncoins must be between 10000000 and 10000000000000.
	 */
	amount: number;
}

export type SuggestedPostParameters = {
	/**
	 * Optional. Proposed price for the post. If the field is omitted, then the post is unpaid.
	 */
	price: SuggestedPostPrice;

	/**
	 * 	Optional. Proposed send date of the post. If specified, then the date must be between 300 second and 2678400 seconds (30 days) in the future. If the field is omitted, then the post can be published at any time within 30 days at the sole discretion of the user who approves it.
	 */
	send_date?: number;
}

export type ReplyParameters = {
	message_id: number;
	chat_id?: number | string;
	allow_sending_without_reply?: boolean;
	quote?: string;
	quote_parse_mode?: string;
	quote_entities?: MessageEntity;
	quote_position?: number;
	checklist_task_id?: number;
	poll_option_id?: string;
}

export type SendRichMessageOptions = {
	message_thread_id?: number;
	direct_messages_topic_id?: number;
	disable_notification?: boolean;
	protect_content?: boolean;
	allow_paid_broadcast?: boolean;
	message_effect_id?: string;
	suggested_post_parameters?: SuggestedPostParameters;
	reply_parameters?: ReplyParameters;
	reply_markup?: ReplyMarkup;
}