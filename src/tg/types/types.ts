/* eslint-disable max-len */

import { FormDataFile } from "../form-data";
import { BusinessIntro, BusinessLocation, BusinessOpeningHours } from "./business-types";
import { AcceptedGiftTypes, UniqueGiftColors } from "./gift-types";
import { ReactionType } from "./reaction-types";
import { RichMessage } from "./rich-message-types";

/* eslint-disable @typescript-eslint/naming-convention */
export type User = {
	readonly id: number;
	readonly is_bot: boolean;
	readonly first_name: string;
	readonly last_name?: string;
	readonly username?: string;
	// https://en.wikipedia.org/wiki/IETF_language_tag
	readonly language_code?: string;
	readonly is_premium?: true;
	readonly added_to_attachment_menu?: true;
	readonly can_join_groups?: boolean;
	readonly can_read_all_group_messages?: boolean;
	readonly supports_inline_queries?: boolean;
	readonly can_connect_to_business?: boolean;
	readonly has_main_web_app?: boolean;
	readonly has_topics_enabled?: boolean;
	readonly allows_users_to_create_topics?: boolean;
	readonly can_manage_bots?: boolean;
	readonly supports_join_request_queries?: boolean;
};

export enum TelegramUpdatesMethod {
	Webhook = 1,
	Poll = 2,
}

export type ChatTypes = "private" | "group" | "supergroup" | "channel";

export type ChatMemberStatuses =
	| "creator"
	| "administrator"
	| "member"
	| "restricted"
	| "left"
	| "kicked";

export const TelegramPaymentsSupportedCurrencies = [
	"AED",
	"AFN",
	"ALL",
	"AMD",
	"ANG",
	"AOA",
	"ARS",
	"AUD",
	"AWG",
	"AZN",
	"BAM",
	"BBD",
	"BDT",
	"BGN",
	"BHD",
	"BIF",
	"BMD",
	"BND",
	"BOB",
	"BOV",
	"BRL",
	"BSD",
	"BWP",
	"BYR",
	"BZD",
	"CAD",
	"CDF",
	"CHE",
	"CHF",
	"CHW",
	"CLF",
	"CLP",
	"CNY",
	"COP",
	"COU",
	"CRC",
	"CUC",
	"CUP",
	"CVE",
	"CZK",
	"DJF",
	"DKK",
	"DOP",
	"DZD",
	"EGP",
	"ERN",
	"ETB",
	"EUR",
	"FJD",
	"FKP",
	"GBP",
	"GEL",
	"GHS",
	"GIP",
	"GMD",
	"GNF",
	"GTQ",
	"GYD",
	"HKD",
	"HNL",
	"HRK",
	"HTG",
	"HUF",
	"IDR",
	"ILS",
	"INR",
	"IQD",
	"IRR",
	"ISK",
	"JMD",
	"JOD",
	"JPY",
	"KES",
	"KGS",
	"KHR",
	"KMF",
	"KPW",
	"KRW",
	"KWD",
	"KYD",
	"KZT",
	"LAK",
	"LBP",
	"LKR",
	"LRD",
	"LSL",
	"LTL",
	"LVL",
	"LYD",
	"MAD",
	"MDL",
	"MGA",
	"MKD",
	"MMK",
	"MNT",
	"MOP",
	"MRO",
	"MUR",
	"MVR",
	"MWK",
	"MXN",
	"MXV",
	"MYR",
	"MZN",
	"NAD",
	"NGN",
	"NIO",
	"NOK",
	"NPR",
	"NZD",
	"OMR",
	"PAB",
	"PEN",
	"PGK",
	"PHP",
	"PKR",
	"PLN",
	"PYG",
	"QAR",
	"RON",
	"RSD",
	"RUB",
	"RWF",
	"SAR",
	"SBD",
	"SCR",
	"SDG",
	"SEK",
	"SGD",
	"SHP",
	"SLL",
	"SOS",
	"SRD",
	"SSP",
	"STD",
	"SYP",
	"SZL",
	"THB",
	"TJS",
	"TMT",
	"TND",
	"TOP",
	"TRY",
	"TTD",
	"TWD",
	"TZS",
	"UAH",
	"UGX",
	"USD",
	"USN",
	"USS",
	"UYI",
	"UYU",
	"UZS",
	"VEF",
	"VND",
	"VUV",
	"WST",
	"XAF",
	"XAG",
	"XAU",
	"XBA",
	"XBB",
	"XBC",
	"XBD",
	"XCD",
	"XDR",
	"XFU",
	"XOF",
	"XPD",
	"XPF",
	"XPT",
	"XTS",
	"XXX",
	"YER",
	"ZAR",
	"ZMW",
	"BTN",

	/**TG START PAYMENTS */
	"XTR",
] as const;

export type TelegramPaymentsCurrency = (typeof TelegramPaymentsSupportedCurrencies)[number];

export type WebhookInfo = {
	url: string;
	has_custom_certificate: boolean;
	pending_update_count: number;
	ip_address?: string;
	last_error_date?: number;
	last_error_message?: string;
	allowed_updates?: string[];
};

export type ChatMemberUpdated = {
	chat: Chat;
	from: User;
	date: number;
	old_chat_member: ChatMember;
	new_chat_member: ChatMember;
	invite_link?: ChatInviteLink;
};

/**Параметры создания инвойса оплаты */
export type CreateInvoiceSettings = {
	/**Максимально возможное значение чаевых */
	max_tip_amount?: number;
	/**Значения чаевых */
	suggested_tip_amounts?: number[];
	start_parameter?: string;
	provider_data?: string;
	photo_url?: string;
	photo_size?: number;
	photo_width?: number;
	photo_height?: number;
	need_name?: boolean;
	need_phone_number?: boolean;
	need_email?: boolean;
	need_shipping_address?: boolean;
	send_phone_number_to_provider?: boolean;
	send_email_to_provider?: boolean;
	is_flexible?: boolean;
	disable_notification?: boolean;
	reply_to_message_id?: number;
	allow_sending_without_reply?: boolean;
	reply_markup?: InlineKeyboardMarkup;
	protect_content?: boolean;
};

export type LabeledPrice = {
	label: string;
	amount: number;
};

export type ChatInviteLink = {
	invite_link: string;
	creator: User;
	creates_join_request: boolean;
	is_primary: boolean;
	is_revoked: boolean;
	name?: string;
	expire_date?: number;
	member_limit?: number;
	pending_join_request_count?: number;
};

export type ShippingOption = {
	id: string;
	title: string;
	prices: LabeledPrice[];
};

export type PhotoSize = {
	readonly file_id: string;
	readonly file_unique_id: string;
	readonly width: number;
	readonly height: number;
	readonly file_size?: number;
};

export type File = {
	readonly file_id: string;
	readonly file_unique_id: string;
	readonly file_size?: number;
	readonly file_path?: string;
};

export type ChatPhoto = {
	readonly small_file_id: string;
	readonly small_file_unique_id: string;
	readonly big_file_id: string;
	readonly big_file_unique_id: string;
};

export type ChatMember = {
	readonly user: User;
	readonly status: ChatMemberStatuses;
	readonly custom_title?: string;
	readonly until_date?: number;
	readonly can_be_edited?: boolean;
	readonly can_post_messages?: boolean;
	readonly can_edit_messages?: boolean;
	readonly can_delete_messages?: boolean;
	readonly can_restrict_members?: boolean;
	readonly can_promote_members?: boolean;
	readonly can_change_info?: boolean;
	readonly can_invite_users?: boolean;
	readonly can_pin_messages?: boolean;
	readonly is_member?: boolean;
	readonly can_send_messages?: boolean;
	readonly can_send_media_messages?: boolean;
	readonly can_send_polls?: boolean;
	readonly can_send_other_messages?: boolean;
	readonly can_add_web_page_previews?: boolean;
};

export type ChatAdministratorRights = {
	readonly is_anonymous?: boolean;
	readonly can_manage_chat?: boolean;
	readonly can_delete_messages?: boolean;
	readonly can_manage_video_chats?: boolean;
	readonly can_restrict_members?: boolean;
	readonly can_promote_members?: boolean;

	readonly can_change_info?: boolean;
	readonly can_invite_users?: boolean;
	readonly can_post_messages?: boolean;
	readonly can_edit_messages?: boolean;
	readonly can_pin_messages?: boolean;
	readonly can_manage_topics?: boolean;
	readonly can_post_stories?: boolean;
	readonly can_edit_stories?: boolean;
	readonly can_delete_stories?: boolean;
};

export type ChatPermissions = {
	readonly can_send_messages?: boolean;
	readonly can_send_media_messages?: boolean;
	readonly can_send_polls: boolean;
	readonly can_send_other_messages: boolean;
	readonly can_add_web_page_previews: boolean;
	readonly can_change_info: boolean;
	readonly can_invite_users: boolean;
	readonly can_pin_messages: boolean;
};

export type SetUserChatPermissions = {
	readonly can_send_messages?: boolean;
	readonly can_send_audios?: boolean;
	readonly can_send_documents?: boolean;
	readonly can_send_photos?: boolean;
	readonly can_send_videos?: boolean;
	readonly can_send_video_notes?: boolean;
	readonly can_send_voice_notes?: boolean;
	readonly can_manage_topics?: boolean;
	readonly can_send_media_messages?: boolean;
	readonly can_send_polls?: boolean;
	readonly can_send_other_messages?: boolean;
	readonly can_add_web_page_previews?: boolean;
	readonly can_change_info?: boolean;
	readonly can_invite_users?: boolean;
	readonly can_pin_messages?: boolean;
};

export type Chat = {
	readonly id: number;
	readonly type: ChatTypes;
	readonly title?: string;
	readonly username?: string;
	readonly first_name?: string;
	readonly last_name?: string;
	readonly photo?: ChatPhoto;
	readonly description?: string;
	readonly invite_link?: string;
	readonly pinned_message?: Message;
	readonly permissions?: ChatPermissions;
	readonly slow_mode_delay?: number;
	readonly sticker_set_name?: number;
	readonly can_set_sticker_set?: boolean;
};

export type Birthdate = {
	day: number;
	month: number;
	year?: number;
}

export type ChatLocation = {
	location: Location;
	address: string;
}

export type UserRating = {
	level: number;
	rating: number;
	current_level_rating: number;
	next_level_rating?: number;
}

/**
 * This object contains full information about a chat.
 */
export type ChatFullInfo = {
	readonly id: number;
	readonly type: ChatTypes;
	readonly title?: string;
	readonly username?: string;
	readonly first_name?: string;
	readonly last_name?: string;
	readonly is_forum?: true;
	readonly is_direct_messages?: true;
	readonly accent_color_id?: number;
	readonly max_reaction_count?: number;
	readonly photo?: ChatPhoto;
	readonly active_usernames?: string[];
	readonly birthdate?: Birthdate;
	readonly business_intro?: BusinessIntro;
	business_location?: BusinessLocation;
	business_opening_hours?: BusinessOpeningHours;
	personal_chat?: Chat;
	parent_chat?: Chat;
	available_reactions?: ReactionType[];
	background_custom_emoji_id?: string;
	profile_accent_color_id?: number;
	profile_background_custom_emoji_id?: string;
	emoji_status_custom_emoji_id?: string;
	emoji_status_expiration_date?: number;
	bio?: string;
	has_private_forwards?: true;
	has_restricted_voice_and_video_messages?: true;
	join_to_send_messages?: true;
	join_by_request?: true;
	description?: string;
	invite_link?: string;
	pinned_message?: Message;
	permissions?: ChatPermissions;
	accepted_gift_types?: AcceptedGiftTypes;
	can_send_paid_media?: true;
	slow_mode_delay?: number;
	unrestrict_boost_count?: number;
	message_auto_delete_time?: number;
	has_aggressive_anti_spam_enabled?: true;
	has_hidden_members?: true;
	has_protected_content?: true;
	has_visible_history?: true;
	sticker_set_name?: string;
	can_set_sticker_set?: true;
	custom_emoji_sticker_set_name?: string;
	linked_chat_id?: number;
	location?: ChatLocation;
	rating?: UserRating;
	first_profile_audio?: Audio;
	unique_gift_colors?: UniqueGiftColors;
	paid_message_star_count?: number;
	guard_bot?: User;
}


export type MessageEntity = {
	readonly type: string;
	readonly offset: number;
	readonly length: number;
	readonly url?: string;
	readonly user?: User;
	readonly language?: string;
	readonly custom_emoji_id?: string;
};

export type Audio = {
	readonly file_id: string;
	readonly file_unique_id: string;
	readonly duration: number;
	readonly performer?: string;
	readonly title?: string;
	readonly mime_type?: string;
	readonly file_size?: number;
	readonly thumb?: PhotoSize;
};

export type Document = {
	readonly file_id: string;
	readonly file_unique_id: string;
	readonly thumb?: PhotoSize;
	readonly file_name?: string;
	readonly mime_type?: string;
	readonly file_size?: number;
};

export type Animation = {
	readonly file_id: string;
	readonly file_unique_id: string;
	readonly width: number;
	readonly height: number;
	readonly duration: number;
	readonly thumb?: PhotoSize;
	readonly file_name?: string;
	readonly mime_type?: string;
	readonly file_size?: number;
};

export type Game = {
	readonly title: string;
	readonly description: string;
	readonly photo: PhotoSize[];
	readonly text?: string;
	readonly text_entities?: MessageEntity[];
	readonly animation?: Animation;
};

export type MaskPosition = {
	readonly point: string;
	readonly x_shift: number;
	readonly y_shift: number;
	readonly scale: number;
};

export type Sticker = {
	readonly file_id: string;
	readonly file_unique_id: string;
	readonly width: number;
	readonly height: number;
	readonly is_animated: boolean;
	readonly thumb?: PhotoSize;
	readonly emoji?: string;
	readonly set_name?: string;
	readonly mask_position?: MaskPosition;
	readonly file_size?: number;
};

export type Video = {
	readonly file_id: string;
	readonly file_unique_id: string;
	readonly width: number;
	readonly height: number;
	readonly duration: number;
	readonly thumb?: PhotoSize;
	readonly mime_type?: string;
	readonly file_size?: number;
	readonly file_name?: string;
};

export type Voice = {
	readonly file_id: string;
	readonly file_unique_id: string;
	readonly duration: number;
	readonly mime_type?: string;
	readonly file_size?: number;
};

export type VideoNote = {
	readonly file_id: string;
	readonly file_unique_id: string;
	readonly length: number;
	readonly duration: number;
	readonly thumb?: PhotoSize;
	readonly file_size?: number;
};

export type Contact = {
	readonly phone_number: string;
	readonly first_name: string;
	readonly last_name?: string;
	readonly user_id?: number;
	readonly vcard?: string;
};

export type Location = {
	readonly longitude: number;
	readonly latitude: number;
};

export type Venue = {
	readonly location: Location;
	readonly title: string;
	readonly address: string;
	readonly foursquare_id?: string;
	readonly foursquare_type?: string;
};

export type PollOption = {
	readonly text: string;
	readonly voter_count: number;
};

export type Poll = {
	readonly id: string;
	readonly question: string;
	readonly options: PollOption[];
	readonly total_voter_count: number;
	readonly is_closed: boolean;
	readonly is_anonymous: boolean;
	readonly type: string;
	readonly allows_multiple_answers: boolean;
	readonly correct_option_id?: number;
};

export type Dice = {
	readonly emoji: string;
	readonly value: number;
};

export type Invoice = {
	readonly title: string;
	readonly description: string;
	readonly start_parameter: string;
	readonly currency: string;
	readonly total_amount: number;
};

export type SuccessfulPayment = {
	readonly currency: TelegramPaymentsCurrency;
	readonly total_amount: number;
	readonly invoice_payload: string;
	readonly shipping_option_id?: string;
	readonly order_info?: string;
	readonly telegram_payment_charge_id: string;
	readonly provider_payment_charge_id: string;
};

export type LoginUrl = {
	url: string;
	forward_text?: string;
	bot_username?: string;
	request_write_access?: boolean;
};

export type WebApp = {
	//c
	url: string;
};

export type InlineKeyboardButton = {
	readonly text: string;
	readonly url?: string;
	readonly callback_data?: string;
	readonly web_app?: WebApp;
	readonly login_url?: LoginUrl;
	readonly switch_inline_query?: string;
	readonly switch_inline_query_current_chat?: string;
	readonly pay?: boolean;
};

export type InlineKeyboardMarkup = {
	inline_keyboard: InlineKeyboardButton[][];
};

export type KeyboardButtonChatRequest = {
	request_id: number;
	chat_is_channel?: boolean;
	chat_is_forum?: boolean;
	chat_has_username?: boolean;
	chat_is_created?: boolean;
	bot_is_member?: boolean;

	user_administrator_rights?: ChatAdministratorRights;
	bot_administrator_rights?: ChatAdministratorRights;
};

export type KeyboardButtonUserRequest = {
	request_id: number;
	user_is_bot?: boolean;
	user_is_premium?: boolean;
};

export type KeyboardButton = {
	text: string;
	request_contact?: boolean;
	request_location?: boolean;
	request_chat?: KeyboardButtonChatRequest;
	request_user?: KeyboardButtonUserRequest;
	web_app?: WebApp;
};

export type ReplyKeyboardMarkup = {
	keyboard: KeyboardButton[][];
	resize_keyboard?: boolean;
	one_time_keyboard?: boolean;
	selective?: boolean;
};

export type ChatShared = {
	request_id: number;
	chat_id: number;
};

export type UserShared = {
	request_id: number;
	user_id: number;
};

export type MessageOriginUser = {
	type: "user";
	date: number;
	sender_user: User;
};

export type MessageOriginHiddenUser = {
	type: "hidden_user";
	date: number;
	sender_user_name: string;
};

export type MessageOriginChat = {
	type: "chat";
	date: number;
	sender_chat: Chat;
	author_signature?: string;
};

export type MessageOriginChannel = {
	type: "channel";
	date: number;
	chat: Chat;
	message_id: number;
	author_signature?: string;
};

export type MessageOrigin =
	| MessageOriginUser
	| MessageOriginHiddenUser
	| MessageOriginChat
	| MessageOriginChannel;

export type Message = {
	readonly message_id: number;
	readonly from?: User;
	readonly date: number;
	readonly chat: Chat;
	readonly forward_origin?: MessageOrigin;
	readonly is_topic_message?: boolean;
	readonly is_automatic_forward?: boolean;
	readonly forward_from?: User;
	readonly forward_from_chat?: Chat;
	readonly forward_from_message_id?: number;
	readonly forward_signature?: string;
	readonly forward_sender_name?: string;
	readonly forward_date?: number;
	readonly reply_to_message?: Message;
	readonly managed_bot_created?: ManagedBotCreated;
	readonly edit_date?: number;
	readonly media_group_id?: string;
	readonly author_signature?: string;
	text?: string;
	readonly entities?: MessageEntity[];
	readonly caption_entities?: MessageEntity[];
	readonly audio?: Audio;
	readonly document?: Document;
	readonly animation?: Animation;
	readonly game?: Game;
	readonly photo?: PhotoSize[];
	readonly sticker?: Sticker;
	readonly video?: Video;
	readonly voice?: Voice;
	readonly video_note?: VideoNote;
	caption?: string;
	readonly show_caption_above_media?: boolean;
	readonly has_media_spoiler?: boolean;
	readonly contact?: Contact;
	readonly location?: Location;
	readonly venue?: Venue;
	readonly poll?: Poll;
	readonly dice?: Dice;
	readonly new_chat_members?: User[];
	readonly left_chat_member?: User;
	readonly new_chat_title?: string;
	readonly new_chat_photo?: PhotoSize[];
	readonly delete_chat_photo?: true;
	readonly group_chat_created?: true;
	readonly supergroup_chat_created?: true;
	readonly channel_chat_created?: true;
	readonly migrate_to_chat_id?: number;
	readonly migrate_from_chat_id?: number;
	readonly pinned_message?: Message;
	readonly invoice?: Invoice;
	readonly successful_payment?: SuccessfulPayment;
	readonly connected_website?: string;
	readonly reply_markup?: InlineKeyboardMarkup;
	readonly chat_shared?: ChatShared;
	readonly user_shared?: UserShared;
	readonly web_app_data?: WebAppData;
	readonly write_access_allowed?: {
		from_request?: boolean;
		web_app_name?: string;
		from_attachment_menu?: boolean;
	};

	readonly rich_message?: RichMessage;
};

export type WebAppData = {
	data: string;
	button_text: string;
};

export type InlineQuery = {
	readonly id: string;
	readonly from: User;
	readonly location?: Location;
	readonly query: string;
	readonly offset: string;
};

export type ChosenInlineResult = {
	readonly result_id: string;
	readonly from: User;
	readonly location?: Location;
	readonly inline_message_id: string;
	readonly query: string;
};

export type CallbackQuery = {
	readonly id: string;
	readonly from: User;
	readonly message?: Message;
	readonly inline_message_id?: string;
	readonly chat_instance?: string;
	readonly data?: string;
	readonly game_short_name?: string;
};

export type ShippingAddress = {
	readonly country_code: string;
	readonly state: string;
	readonly city: string;
	readonly street_line1: string;
	readonly street_line2: string;
	readonly post_code: string;
};

export type OrderInfo = {
	readonly name?: string;
	readonly phone_number?: string;
	readonly email?: string;
	readonly shipping_address?: ShippingAddress;
};

export type PreCheckoutQuery = {
	readonly id: string;
	readonly from: User;
	readonly currency: string;
	readonly total_amount: number;
	readonly invoice_payload: string;
	readonly shipping_option_id?: string;
	readonly order_info?: OrderInfo;
};

export type PollAnswer = {
	readonly poll_id: string;
	readonly user: User;
	readonly option_ids: number[];
};

export type Update = {
	readonly update_id: number;
	readonly message?: Message;
	readonly edited_message?: Message;
	readonly channel_post?: Message;
	readonly edited_channel_post?: Message;
	readonly inline_query?: InlineQuery;
	readonly chosen_inline_result?: ChosenInlineResult;
	readonly callback_query?: CallbackQuery;
	readonly pre_checkout_query?: PreCheckoutQuery;
	readonly poll?: Poll;
	readonly poll_answer?: PollAnswer;
	readonly my_chat_member?: ChatMemberUpdated;
	readonly chat_member?: ChatMemberUpdated;
	readonly chat_join_request?: ChatJoinRequest;
	readonly managed_bot?: ManagedBotUpdated
};

export type ChatJoinRequest = {
	chat: Chat;
	from: User;
	date: number;
	bio?: string;
	invite_link: ChatInviteLink;
	query_id?: string;
};

export type InputMediaPhoto = {
	type: "photo";
	media: string | FormDataFile;
	caption?: string;
	parse_mode?: ParseModes;
	show_caption_above_media?: boolean;
	has_spoiler?: boolean;
};

export type InputMediaVideo = {
	type: "video";
	media: string | FormDataFile;
	thumb?: string;
	caption?: string;
	parse_mode?: ParseModes;
	width?: number;
	height?: number;
	duration?: number;
	supports_streaming?: boolean;

	show_caption_above_media?: boolean;
	has_spoiler?: boolean;
};

export type InputMediaDocument = {
	type: "document";
	media: string | FormDataFile;
	thumbnail?: string;
	caption?: string;
	parse_mode?: ParseModes;
	caption_entities?: MessageEntity;
	disable_content_type_detection?: boolean;
};

export type InputMediaAudio = {
	type: "audio";
	media: string | FormDataFile;
	thumbnail?: string;
	caption?: string;
	parse_mode?: ParseModes;
	caption_entities?: MessageEntity;
	duration?: number;
	performer?: string;
	title?: string;
};

export type ParseModes = "HTML" | "Markdown" | "MarkdownV2";

export type ReplyKeyboardRemove = {
	remove_keyboard: true;
	selective?: boolean;
};

export type ReplyMarkup = InlineKeyboardMarkup | ReplyKeyboardMarkup | ReplyKeyboardRemove;

export type SendMessageOptions = {
	parse_mode?: ParseModes;
	disable_web_page_preview?: boolean;
	disable_notification?: boolean;
	reply_to_message_id?: number;
	reply_markup?: ReplyMarkup;
	allow_paid_broadcast?: boolean;
};

export type SendDocumentOptions = {
	caption?: string;
	parse_mode?: ParseModes;
	disable_notification?: boolean;
	reply_to_message_id?: number;
	reply_markup?: ReplyMarkup;
};

export type SendGameOptions = {
	disable_notification?: boolean;
	reply_to_message_id?: number;
	reply_markup?: ReplyMarkup;
};

export type SendPhotoOptions = {
	caption?: string;
	parse_mode?: ParseModes;
	disable_notification?: boolean;
	reply_to_message_id?: number;
	reply_markup?: ReplyMarkup;

	/**
	 * True, если заголовок должен отображаться над медиафайлом сообщения.
	 */
	show_caption_above_media?: boolean;

	/**
	 * True, если фотографию необходимо закрыть анимацией спойлера.
	 */
	has_spoiler?: boolean;
};

export type SendVideoOptions = {
	caption?: string;
	parse_mode?: ParseModes;
	disable_notification?: boolean;
	reply_to_message_id?: number;
	reply_markup?: ReplyMarkup;

	/**
	 * True, если заголовок должен отображаться над медиафайлом сообщения.
	 */
	show_caption_above_media?: boolean;

	/**
	 * True, если видео необходимо закрыть анимацией спойлера.
	 */
	has_spoiler?: boolean;
};

export type SendAudioOptions = {
	caption?: string;
	parse_mode?: ParseModes;
	disable_notification?: boolean;
	reply_to_message_id?: number;
	reply_markup?: ReplyMarkup;
};

export type SendAnimationOptions = {
	caption?: string;
	parse_mode?: ParseModes;
	disable_notification?: boolean;
	reply_to_message_id?: number;
	reply_markup?: ReplyMarkup;
};

export type SendStickerOptions = {
	disable_notification?: boolean;
	reply_to_message_id?: number;
	reply_markup?: ReplyMarkup;
};

export type EditMessageTextOptions = {
	chat_id?: number | string;
	message_id?: number;
	inline_message_id?: number;
	parse_mode?: ParseModes;
	disable_web_page_preview?: boolean;
	reply_markup?: ReplyMarkup;
};

export type EditMessageCaptionOptions = {
	chat_id?: number | string;
	message_id?: number;
	inline_message_id?: number;
	caption?: string;
	parse_mode?: ParseModes;
	reply_markup?: ReplyMarkup;
};

export type AnswerCallbackQueryOptions = {
	text?: string;
	show_alert?: boolean;
	url?: string;
	cache_time?: number;
};

export type SendDiceOptions = {
	emoji?: "🎲" | "🎯";
	disable_notification?: boolean;
	reply_to_message_id?: number;
	reply_markup?: ReplyMarkup;
};

export type SendPollOptionsBase = {
	is_anonymous?: boolean;
	explanation?: string;
	explanation_parse_mode?: ParseModes;
	is_closed?: boolean;
	disable_notification?: boolean;
	reply_to_message_id?: number;
	reply_markup?: ReplyMarkup;
};

export type SendPollOptionsQuiz = {
	type?: "quiz";
	correct_option_id: number;
};

export type SendPollOptionsRegular = {
	type?: "regular";
	allows_multiple_answers?: boolean;
};

export type SendPollOpenPeriod = {
	open_period?: number;
	close_date?: undefined;
};

export type SendPollCloseDate = {
	close_date?: number;
	open_period?: undefined;
};

export type SendPollOptions = SendPollOptionsBase &
	(SendPollOptionsQuiz | SendPollOptionsRegular) &
	(SendPollOpenPeriod | SendPollCloseDate);

export type SendVideoNoteOptions = {
	duration?: number;
	length?: number;
	thumb?: string;
	disable_notification?: boolean;
	reply_to_message_id?: number;
	reply_markup?: ReplyMarkup;
};

export type SendVoiceOptions = {
	caption?: string;
	parse_mode?: ParseModes;
	duration?: number;
	disable_notification?: boolean;
	reply_to_message_id?: number;
	reply_markup?: ReplyMarkup;
};

export type SendMediaGroupOptions = {
	disable_notification?: boolean;
	protect_content?: boolean;
	reply_to_message_id?: number;
	message_thread_id?: number;
	business_connection_id?: string;
	message_effect_id?: string;
};

export type ForwardMessageOptions = {
	disable_notification?: boolean;
};

export type KickChatMemberOptions = {
	until_date?: number;
};

export type UnbanChatMemberOptions = {
	only_if_banned?: boolean;
};

export type TelegramResponseSuccess = {
	readonly ok: true;
	readonly result: any;
};

export type TelegramResponseError = {
	readonly ok: false;
	readonly description?: string;
	readonly parameters?: {
		migrate_to_chat_id?: number;
	};
};

export type TelegramResponse = TelegramResponseSuccess | TelegramResponseError;

export type BotDescription = {
	description: string;
};

export type BotName = {
	name: string;
};

export type BotShortDescription = {
	short_description: string;
};

export type UserProfilePhotos = {
	total_count: number;
	photos: PhotoSize[][];
};

export type BotCommand = {
	command: string;
	description: string;
};

export type BotCommandScopeDefault = {
	type: "default";
};

export type BotCommandScopeChat = {
	type: "chat";
	chat_id: number | string;
};

export type BotCommandScopeAllPrivateChats = {
	type: "all_private_chats";
};

/**
 * Добавить больше скоупов https://core.telegram.org/bots/api#botcommandscopedefault
 */
export type BotCommandScope =
	| BotCommandScopeDefault
	| BotCommandScopeChat
	| BotCommandScopeAllPrivateChats;

export type SetMyCommandsOptions = {
	scope?: BotCommandScope;
	language_code?: string;
};

export type MenuButtonCommands = {
	type: "commands";
};

export type MenuButtonWebApp = {
	type: "web_app";
	text: string;
	web_app: WebApp;
};

export type MenuButtonDefault = {
	type: "default";
};

export type MenuButton = MenuButtonCommands | MenuButtonWebApp | MenuButtonDefault;

export type SetChatMenuOptions = {
	menu_button?: MenuButton;
};

export type ManagedBotCreated = {
	bot: User;
}

export type ManagedBotUpdated = {
	user: User;
	bot: User;
}