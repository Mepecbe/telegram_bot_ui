import * as http from "http";
import { URL } from "url";
import * as util from "util";
import { FormDataFile, getFormData } from "./form-data";
import {
	AnswerCallbackQueryOptions,
	BotCommand,
	BotDescription,
	BotName,
	BotShortDescription,
	CallbackQuery,
	Chat,
	ChatInviteLink,
	ChatJoinRequest,
	ChatMember,
	ChatMemberUpdated,
	CreateInvoiceSettings,
	EditMessageCaptionOptions,
	EditMessageTextOptions,
	File,
	ForwardMessageOptions,
	InlineKeyboardMarkup,
	InputMediaAudio,
	InputMediaDocument,
	InputMediaPhoto,
	InputMediaVideo,
	KickChatMemberOptions,
	LabeledPrice,
	Message,
	MessageEntity,
	Poll,
	PollAnswer,
	PreCheckoutQuery,
	ReplyMarkup,
	SendAnimationOptions,
	SendAudioOptions,
	SendDiceOptions,
	SendDocumentOptions,
	SendGameOptions,
	SendMediaGroupOptions,
	SendMessageOptions,
	SendPhotoOptions,
	SendPollOptions,
	SendStickerOptions,
	SendVideoNoteOptions,
	SendVideoOptions,
	SendVoiceOptions,
	SetChatMenuOptions,
	SetMyCommandsOptions,
	SetUserChatPermissions,
	ShippingOption,
	Sticker,
	TelegramPaymentsCurrency,
	TelegramResponse,
	UnbanChatMemberOptions,
	Update,
	User,
	UserProfilePhotos,
	WebhookInfo,
} from "./types/types";
import assert from "assert";
import { Event } from "../events-listener";
import axios, { Axios, AxiosInstance, AxiosRequestConfig } from "axios";
import { SafeResult } from "@mepecbe/safe-result";
import delay from "delay";
import { HttpStatusCode } from "axios";
import { InputRichMessage, SendRichMessageOptions } from "./types/input-rich-message";

export * from "./types/types";

export { FormDataFile };

type AnyObject = {
	[index: string]: any;
};

const RAW_QUERY = "/bot%s/%s";

export const enum ErrorCodes {
	CommunicationTimedOut,
	CommunicationError,
	InvalidResponse,
	ParseError,
	TelegramApiError,
	UnknownError,
}

export type TelegramSuccess<T> = {
	is_success: true;
	http_status_code: number;
	data: T;
};

export type TelegramCommunicationError = {
	is_success: false;
	error: {
		code: Exclude<ErrorCodes, ErrorCodes.TelegramApiError>;
		message?: string;
	};
};

export type TelegramApiError = {
	is_success: false;
	error: {
		code: ErrorCodes.TelegramApiError;
		http_status_code: number;
		message?: string;
		parameters?: {
			migrate_to_chat_id?: number;
			retry_after?: number;
		};
	};
};


export type TelegramError = TelegramCommunicationError | TelegramApiError;
export type TelegramResult<T> = TelegramSuccess<T> | TelegramError;

export class TelegramClient {
	private botId: number;

	private token: string;
	private offset = 0;

	private polling = false;
	private pollingState = false;

	private webClient: AxiosInstance;

	public messages = new Event<Message>();
	public channelPosts = new Event<Message>();
	public apiErrors = new Event<TelegramApiError>();
	public communicationErrors = new Event<TelegramCommunicationError>();

	public polls = new Event<Poll>();
	public pollAnswers = new Event<PollAnswer>();

	/**
	 * Новый входящий запрос перед оформлением заказа.
	 * Содержит полную информацию о кассе
	 * */
	public preCheckoutQueries = new Event<PreCheckoutQuery>();

	/**Входящий коллбэк */
	public callbackQueries = new Event<CallbackQuery>();

	/**
	 * Статус участника чата бота был обновлен в чате.
	 * Для приватных чатов это обновление приходит только тогда, когда бот заблокирован или разблокирован пользователем.
	 * */
	public myChatMemberUpdated = new Event<ChatMemberUpdated>();

	/**
	 * Статус участника чата был обновлен в чате.
	 * Бот должен быть администратором в чате.
	 */
	public chatMemberUpdated = new Event<ChatMemberUpdated>();

	/**
	 * Поступил запрос на вступление в чат отправлен.
	 * Чтобы получать эти обновления, бот должен иметь права администратора can_invite_users в чате.
	 * */
	public chatJoinRequest = new Event<ChatJoinRequest>();

	public debugMode: boolean;

	public debug = {
		// userid - time
		lastSendMessage: new Map<string, number>(),

		//method - count
		totalMethodRequests: new Map<string, number>(),

		//method_code - count
		requestsMetrics: new Map<string, number>(),

		lastRequests: [] as any[]
	}

	constructor(
		botId: number,
		token: string,
		private _tgBotApiBaseSettings: URL = new URL(`https://api.telegram.org:443`)
	) {
		this.botId = botId;
		this.token = token;
		this.webClient = axios.create({
			baseURL: _tgBotApiBaseSettings.href,
			"method": "GET"
		});

		this.debugMode = false;
	}

	public get tgBotApiSettings() {
		return this._tgBotApiBaseSettings;
	}

	public set tgBotApiSettings(newSettings: URL) {
		this._tgBotApiBaseSettings = newSettings;

		this.webClient = axios.create({
			url: this.tgBotApiSettings.href,
			"method": "GET"
		});
	}

	public get telegramToken() {
		return this.token;
	}

	public set telegramToken(newToken: string) {
		this.token = newToken;
	}

	public getId(): number {
		return this.botId;
	}

	public setDebugMode(enabled: boolean): void {
		this.debugMode = enabled;
	}

	/**Запустить получение обновлений методом Poll */
	public async startUsingPoll(): Promise<void> {
		await this.deleteWebhook();
		this.polling = true;

		if (!this.pollingState) {
			this.pollingState = true;
			this.poll();
		}
	}

	public stop(): void {
		this.polling = false;
	}

	public async getCustomEmojiStickers(emojiIds: string[]): Promise<SafeResult<Sticker[]>> {
		const getEmojiResult = await this.invoke(
			"getCustomEmojiStickers",
			{
				custom_emoji_ids: emojiIds,
			},
			{},
			25000,
		);

		if (getEmojiResult.is_success) {
			return {
				is_success: true,
				data: getEmojiResult.data as Sticker[],
			};
		} else {
			return getEmojiResult;
		}
	}

	/**
	 * Используйте этот метод для выхода из облачного сервера API бота перед локальным запуском бота. Вы должны выйти из системы бота перед его локальным запуском, иначе нет никакой гарантии, что бот будет получать обновления. После успешного звонка вы сразу сможете авторизоваться на локальном сервере, но не сможете зайти обратно на сервер Cloud Bot API в течение 10 минут. Возвращает True в случае успеха. Не требует параметров.
	 */
	public async logOut(): Promise<SafeResult<any>> {
		return await this.invoke("logOut", {}, {}, 25000);
	}

	/**
	 * Используйте этот метод для выхода из облачного сервера API бота перед локальным запуском бота.
	 * Вы должны выйти из системы бота перед его локальным запуском, иначе нет никакой гарантии, что бот будет получать обновления.
	 * После успешного звонка вы сразу сможете авторизоваться на локальном сервере, но не сможете зайти обратно на сервер Cloud Bot API в течение 10 минут.
	 * Возвращает True в случае успеха. Не требует параметров.
	 */
	public async logOutUsingCustomServer(
		server: URL
	): Promise<SafeResult<{ http_code: number; data?: string }>> {
		server.pathname = util.format(RAW_QUERY, this.token, "logOut");

		const result = await axios.get(
			server.href
		);

		if (result.status == 200) {
			return {
				is_success: true,
				data: {
					http_code: result.status,
					data: result.data,
				},
			};
		} else {
			return {
				is_success: false,
				error: {
					code: result.status,
					message: result.data,
				},
			};
		}

	}

	/**
	 * Используйте этот метод, чтобы закрыть экземпляр бота перед его перемещением с одного локального сервера на другой. Вам необходимо удалить веб-перехватчик перед вызовом этого метода, чтобы гарантировать, что бот не запустится снова после перезапуска сервера. Метод вернет ошибку 429 в первые 10 минут после запуска бота. Возвращает True в случае успеха. Не требует параметров.
	 * @returns
	 */
	public async close(): Promise<SafeResult<any>> {
		return await this.invoke("close", {}, {}, 25000);
	}

	/**
	 * Используйте этот метод, чтобы закрыть экземпляр бота перед его перемещением с одного локального сервера на другой. Вам необходимо удалить веб-перехватчик перед вызовом этого метода, чтобы гарантировать, что бот не запустится снова после перезапуска сервера. Метод вернет ошибку 429 в первые 10 минут после запуска бота. Возвращает True в случае успеха. Не требует параметров.
	 * @returns
	 */
	public async closeUsingCustomServer(
		tgApiServer: URL
	): Promise<SafeResult<{ http_code: number; data?: string }>> {
		tgApiServer.pathname = util.format(RAW_QUERY, this.token, "close");

		const result = await axios.get(
			tgApiServer.href,
		);

		if (result.status == 200) {
			return {
				is_success: true,
				data: {
					http_code: result.status,
					data: result.data,
				},
			};
		} else {
			return {
				is_success: false,
				error: {
					code: result.status,
					message: result.data,
				},
			};
		}
	}

	/**
	 * Установить вебхук для получения обновлений
	 * @param url URL-адрес HTTPS для отправки обновлений
	 * @param maxConnections Максимально допустимое количество одновременных подключений HTTPS к веб-перехватчику для доставки обновлений: 1–100. По умолчанию 40 . Используйте более низкие значения, чтобы ограничить нагрузку на сервер вашего бота, и более высокие значения, чтобы увеличить пропускную способность вашего бота.
	 * @param ip_address Фиксированный IP-адрес, который будет использоваться для отправки запросов веб-перехватчика вместо IP-адреса, разрешенного через DNS.
	 * @param drop_pending_updates Передайте True , чтобы удалить все ожидающие обновления
	 */
	public async setWebhook(
		url: string,
		maxConnections = 40,
		ip_address?: string,
		drop_pending_updates?: boolean,
		secret_token?: string,
		allowed_updates: string[] = [
			"message",
			"callback_query",
			"pre_checkout_query",
			"channel_post",
			"poll",
			"poll_answer",
			"my_chat_member",
			"chat_member",
			"chat_join_request",

			"inline_query",
			"selected_inline_result"
		]
	): Promise<SafeResult<any>> {
		return await this.invoke(
			"setWebhook",
			{
				url,
				max_connections: maxConnections,
				ip_address,
				drop_pending_updates,
				secret_token,
				allowed_updates
			},
			{},
			25000,
		);
	}

	public async getWebhookInfo(): Promise<SafeResult<WebhookInfo>> {
		const result = await this.invoke("getWebhookInfo", {}, {}, 25000);

		if (result.is_success) {
			return {
				is_success: true,
				data: result.data as WebhookInfo
			};
		}

		return result;
	}

	public async deleteWebhook(dropPendingUpdates = false): Promise<SafeResult<boolean>> {
		const result = await this.invoke("deleteWebhook", {
			drop_pending_updates: dropPendingUpdates,
		});

		if (result.is_success) {
			assert(typeof result.data === "boolean");

			return {
				is_success: true,
				data: result.data
			};
		}

		return result;
	}

	/**Получить обновление */
	private async poll(): Promise<void> {
		while (this.polling) {
			try {
				const updatesResult = await this.getUpdates(this.offset);

				if (!updatesResult.is_success) {
					let errMsg: string | null = null;
					let timeout: number | null = null;

					if (updatesResult.error.code !== ErrorCodes.TelegramApiError) {
						errMsg =
							"Telegram communication problem. Code: " +
							updatesResult.error.code +
							"\n" +
							updatesResult.error.message;

						timeout = 500;
						this.communicationErrors.emit({
							is_success: false,
							error: {
								//code: updatesResult.error.code,
								code: 0,
								message: errMsg,
							},
						});
					} else {
						errMsg =
							"Telegram API long poll problem. Code: " +
							updatesResult.error.code +
							"\n" +
							updatesResult.error.message;

						timeout = 2000;

						this.apiErrors.emit({
							is_success: false,
							error: {
								code: updatesResult.error.code,
								message: updatesResult.error.message,
								http_status_code: updatesResult.error.code,
							},
						});
					}

					await delay(timeout);
					continue;
				}

				await this.updateHandler(updatesResult.data);
			} catch (error) {
				console.error(`Error pooling tg updates: ${error}`);
				continue;
			}
		}

		this.pollingState = false;
	}

	public getPollingState(): boolean {
		return this.polling;
	}

	public async updateHandler(updates: Update[]): Promise<void> {
		let maxUpdateId = 0;

		for (const update of updates) {
			const updateId = update.update_id;

			if (maxUpdateId < updateId) {
				maxUpdateId = updateId;
			}

			if (update.callback_query) {
				this.callbackQueries.emit(update.callback_query);
			}

			if (update.pre_checkout_query) {
				this.preCheckoutQueries.emit(update.pre_checkout_query);
			}

			if (update.channel_post) {
				this.channelPosts.emit(update.channel_post);
			}

			if (update.message) {
				this.messages.emit(update.message);
			}

			if (update.poll) {
				this.polls.emit(update.poll);
			}

			if (update.poll_answer) {
				this.pollAnswers.emit(update.poll_answer);
			}

			if (update.my_chat_member) {
				this.myChatMemberUpdated.emit(update.my_chat_member);
			}

			if (update.chat_member) {
				this.chatMemberUpdated.emit(update.chat_member);
			}

			if (update.chat_join_request) {
				this.chatJoinRequest.emit(update.chat_join_request);
			}
		}

		if (maxUpdateId) {
			this.offset = maxUpdateId + 1;
		}
	}

	/**Запросить обновления у телеграмма */
	public async getUpdates(offset: number | null = null): Promise<SafeResult<Update[]>> {
		const result = await this.invoke(
			"getUpdates",
			{
				offset: offset,
				timeout: 24,
				allowed_updates: [
					"message",
					"callback_query",
					"pre_checkout_query",
					"channel_post",
					"poll",
					"poll_answer",
					"my_chat_member",
					"chat_member",
					"chat_join_request",

					"inline_query",
					"selected_inline_result",
				],
			},
			{},
			25000,
		);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Update[]>result.data,
		};
	}

	public async answerCallbackQuery(
		callbackQueryId: string,
		options: AnswerCallbackQueryOptions = {},
	): Promise<SafeResult<boolean>> {
		const params: AnyObject = options;

		params.callback_query_id = callbackQueryId;

		const result = await this.invoke("answerCallbackQuery", options);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <boolean>(<unknown>result.data),
		};
	}

	/**Редактировать сообщение содержащее в своём составе медиа контент
	 * @argument editOptions.media - Медиа контент
	 * @argument editOptions.reply_markup - Инлайн клавиатура
	 */
	public async editMessageMedia(
		oldMessage: Message,
		editOptions: {
			media: InputMediaPhoto | InputMediaVideo;
			reply_markup?: InlineKeyboardMarkup;
		},
	): Promise<SafeResult<any>> {
		return await this.invoke("editMessageMedia", {
			chat_id: oldMessage.chat.id,
			message_id: oldMessage.message_id,
			media: editOptions.media,
			reply_markup: editOptions.reply_markup,
		});
	}

	public async editMessageCaption(
		options: EditMessageCaptionOptions = {},
	): Promise<SafeResult<Message>> {
		const result = await this.invoke("editMessageCaption", options);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message>result.data,
		};
	}

	public async editMessageReplyMarkup(
		chatId: number,
		messageId: number,
		replyMarkup: ReplyMarkup,
	): Promise<SafeResult<Message | true>> {
		const result = await this.invoke("editMessageReplyMarkup", {
			chat_id: chatId,
			message_id: messageId,
			reply_markup: replyMarkup,
		});

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message | true>result.data,
		};
	}

	public async editMessageText(
		text: string,
		options: EditMessageTextOptions = {},
	): Promise<SafeResult<Message>> {
		const params: AnyObject = options;

		params.text = text;

		const result = await this.invoke("editMessageText", params);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message>result.data,
		};
	}

	public async forwardMessage(
		chatId: number | string,
		fromChatId: number | string,
		messageId: number,
		options: ForwardMessageOptions = {},
	): Promise<SafeResult<Message>> {
		const params: AnyObject = options;

		params.chat_id = chatId;
		params.from_chat_id = fromChatId;
		params.message_id = messageId;

		const result = await this.invoke("forwardMessage", params);
		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message>result.data,
		};
	}

	public async sendMediaGroup(
		chatId: number | string,
		media: (InputMediaPhoto | InputMediaVideo | InputMediaDocument | InputMediaAudio)[],
		options: SendMediaGroupOptions = {},
	): Promise<SafeResult<Message[]>> {
		const params: AnyObject = options;

		params.chat_id = chatId;
		params.media = media;

		const result = await this.invoke("sendMediaGroup", params);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message[]>result.data,
		};
	}

	public async sendVoice(
		chatId: number | string,
		voice: string,
		options: SendVoiceOptions,
	): Promise<SafeResult<Message>> {
		const params: AnyObject = options;

		params.chat_id = chatId;
		params.voice = voice;

		const result = await this.invoke("sendVoice", params);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message>result.data,
		};
	}

	public async sendVideoNote(
		chatId: number | string,
		videoNote: string,
		options: SendVideoNoteOptions = {},
	): Promise<SafeResult<Message>> {
		const params: AnyObject = options;

		params.chat_id = chatId;
		params.video_note = videoNote;

		const result = await this.invoke("sendVideoNote", params);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message>result.data,
		};
	}

	public async sendDocument(
		chatId: number | string,
		document:
			| string
			| {
				data: Buffer;
				filename: string;
			},
		options: SendDocumentOptions = {},
	): Promise<SafeResult<Message>> {
		const params: AnyObject = options;

		params.chat_id = chatId;

		let result: SafeResult<AnyObject>;

		if (typeof document === "string") {
			params.document = document;
			result = await this.invoke("sendDocument", params);
		} else {
			const file: FormDataFile = document;

			params.document = file;

			const formData = getFormData(params);

			const headers: http.IncomingHttpHeaders = {
				"content-type": "multipart/form-data; boundary=" + formData.boundary,
			};

			result = await this.invoke("sendDocument", formData.data, headers, 60_000);
		}

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message>result.data,
		};
	}

	public async sendGame(
		chatId: number,
		gameShortName: string,
		options: SendGameOptions = {},
	): Promise<SafeResult<Message>> {
		const params: AnyObject = options;
		params.chat_id = chatId;
		params.game_short_name = gameShortName;

		const result = await this.invoke("sendGame", params);
		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: result.data as Message,
		};
	}

	public async sendPhoto(
		chatId: number | string,
		photo:
			| string
			| {
				data: Buffer;
				filename: string;
			},
		options: SendPhotoOptions = {},
	): Promise<SafeResult<Message>> {
		const params: AnyObject = options;
		params.parse_mode = "HTML";
		params.chat_id = chatId;

		let result: SafeResult<AnyObject>;

		if (typeof photo === "string") {
			params.photo = photo;
			result = await this.invoke("sendPhoto", params);
		} else {
			const file: FormDataFile = photo;

			params.photo = file;

			const formData = getFormData(params);

			const headers: http.IncomingHttpHeaders = {
				"content-type": "multipart/form-data; boundary=" + formData.boundary,
			};

			result = await this.invoke("sendPhoto", formData.data, headers, 60_000);
		}

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message>result.data,
		};
	}

	public async sendVideo(
		chatId: number | string,
		video: string | { filename: string; data: Buffer },
		options: SendVideoOptions = {},
	): Promise<SafeResult<Message>> {
		const params: AnyObject = options;
		params.chat_id = chatId;

		let result: SafeResult<AnyObject>;

		if (typeof video === "string") {
			params.video = video;
			result = await this.invoke("sendVideo", params);
		} else {
			const file: FormDataFile = video;

			params.video = file;

			const formData = getFormData(params);

			const headers: http.IncomingHttpHeaders = {
				"content-type": "multipart/form-data; boundary=" + formData.boundary,
			};

			result = await this.invoke("sendVideo", formData.data, headers, 60_000);
		}

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message>result.data,
		};
	}

	public async sendAudio(
		chatId: number | string,
		audio: string | { filename: string; data: Buffer },
		options: SendAudioOptions = {},
	): Promise<SafeResult<Message>> {
		const params: AnyObject = options;

		params.chat_id = chatId;
		params.audio = audio;

		let result: SafeResult<AnyObject>;

		if (typeof audio === "string") {
			params.audio = audio;
			result = await this.invoke("sendAudio", params);
		} else {
			const file: FormDataFile = audio;

			params.audio = file;

			const formData = getFormData(params);

			const headers: http.IncomingHttpHeaders = {
				"content-type": "multipart/form-data; boundary=" + formData.boundary,
			};

			result = await this.invoke("sendAudio", formData.data, headers, 60_000);
		}

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message>result.data,
		};
	}

	public async sendSticker(
		chatId: number | string,
		sticker: string,
		options: SendStickerOptions = {},
	): Promise<SafeResult<Message>> {
		const params: AnyObject = options;

		params.chat_id = chatId;
		params.sticker = sticker;

		const result = await this.invoke("sendSticker", params);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message>result.data,
		};
	}

	public async sendAnimation(
		chatId: number | string,
		animation: string,
		options: SendAnimationOptions = {},
	): Promise<SafeResult<Message>> {
		const params: AnyObject = options;

		params.chat_id = chatId;
		params.animation = animation;

		const result = await this.invoke("sendAnimation", params);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message>result.data,
		};
	}

	public async deleteMessage(
		chatId: number | string,
		messageId: number,
	): Promise<SafeResult<boolean>> {
		const result = await this.invoke("deleteMessage", {
			chat_id: chatId,
			message_id: messageId,
		});

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <boolean>(<unknown>result.data),
		};
	}

	public async setChatMenuButton(
		chatId?: number,
		menuButtons?: SetChatMenuOptions,
	): Promise<SafeResult<any>> {
		const params: AnyObject = {
			chat_id: chatId,
			menu_buttons: menuButtons,
		};

		const result = await this.invoke("setChatMenuButton", params);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: result.data,
		};
	}

	public async setMyCommands(
		commands: BotCommand[],
		options: SetMyCommandsOptions = {},
	): Promise<SafeResult<any>> {
		const result = await this.invoke("setMyCommands", {
			commands,
			...options,
		});

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: result.data,
		};
	}

	public async deleteMyCommands(
		options: SetMyCommandsOptions = {},
	): Promise<SafeResult<any>> {
		const result = await this.invoke("deleteMyCommands", {
			...options,
		});

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: result.data,
		};
	}

	public async getChatMenuButton(chatId: number): Promise<SafeResult<any>> {
		const params: AnyObject = {
			chat_id: chatId,
		};

		const result = await this.invoke("getChatMenuButton", params);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: result.data,
		};
	}

	public async sendMessage(
		chatId: number | string,
		text: string,
		options: SendMessageOptions = {},
	): Promise<SafeResult<Message>> {
		const params: AnyObject = options;

		params.chat_id = chatId;
		params.text = text;

		const result = await this.invoke("sendMessage", params);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message>result.data,
		};
	}

	/**
	 * @description Use this method to send rich messages. If the message contains a block with a media element, then the bot must have the right to send the media to the chat. On success, the sent Message is returned.
	 * @param chatId 
	 * @param richMessage 
	 * @param options 
	 */
	public async sendRichMessage(
		chatId: number | string,
		richMessage: InputRichMessage,
		options: SendRichMessageOptions = {}
	): Promise<SafeResult<Message>> {
		const params: AnyObject = options;
		params.chat_id = chatId;
		params.rich_message = richMessage;
		
		const result = await this.invoke("sendRichMessage", params);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message>result.data,
		};
	}

	/**
	 * @description Use this method to stream a partial rich message to a user while the message is being generated.Note that the streamed draft is ephemeral and acts as a temporary 30-second preview - once the output is finalized, you must call sendRichMessage with the complete message to persist it in the user's chat. Returns True on success.
	 * @param chatId Unique identifier for the target private chat
	 * @param draft_id Unique identifier of the message draft; must be non-zero. Changes to drafts with the same identifier are animated.
	 * @param richMessage The partial message to be streamed
	 * @param options Unique identifier for the target message thread
	 * @returns 
	 */
	public async sendRichMessageDraft(
		chatId: number | string,
		draftId: number,
		richMessage: InputRichMessage,
		options: {
			message_thread_id?: number;
		} = {}
	): Promise<SafeResult<any>> {
		const params: AnyObject = options;
		params.chat_id = chatId;
		params.draft_id = draftId;
		params.rich_message = richMessage;

		const result = await this.invoke("sendRichMessageDraft", params);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message>result.data,
		};
	}

	public async sendDice(
		chatId: number | string,
		options: SendDiceOptions = {},
	): Promise<SafeResult<Message>> {
		const params: AnyObject = options;

		params.chat_id = chatId;

		const result = await this.invoke("sendDice", params);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message>result.data,
		};
	}

	public async getChat(chatId: number | string): Promise<SafeResult<Chat>> {
		const result = await this.invoke("getChat", {
			chat_id: chatId,
		});

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Chat>result.data,
		};
	}

	public async getChatMembersCount(chatId: number | string): Promise<SafeResult<number>> {
		const result = await this.invoke("getChatMembersCount", {
			chat_id: chatId,
		});

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <number>(<unknown>result.data),
		};
	}

	public async unbanChatMember(
		chatId: number | string,
		userId: number,
		options: UnbanChatMemberOptions = {},
	): Promise<SafeResult<boolean>> {
		const params: AnyObject = options;

		params.chat_id = chatId;
		params.user_id = userId;

		const result = await this.invoke("unbanChatMember", params);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <boolean>(<unknown>result.data),
		};
	}

	/** https://core.telegram.org/bots/api#restrictchatmember */
	public async restrictChatMember(
		chatId: number | string,
		userId: number,
		permissions: SetUserChatPermissions,
		use_independent_chat_permissions?: boolean,
		until_date?: number,
	): Promise<SafeResult<boolean>> {
		const params: AnyObject = {
			permissions,
			chat_id: chatId,
			user_id: userId,
			use_independent_chat_permissions,
			until_date,
		};

		const result = await this.invoke("restrictChatMember", params);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <boolean>(<unknown>result.data),
		};
	}

	public async kickChatMember(
		chatId: number | string,
		userId: number,
		options: KickChatMemberOptions = {},
	): Promise<SafeResult<boolean>> {
		const params: AnyObject = options;

		params.chat_id = chatId;
		params.user_id = userId;

		const result = await this.invoke("kickChatMember", params);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <boolean>(<unknown>result.data),
		};
	}

	public async getChatMember(
		chatId: number | string,
		userId: number,
	): Promise<SafeResult<ChatMember>> {
		const result = await this.invoke("getChatMember", {
			chat_id: chatId,
			user_id: userId,
		});

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <ChatMember>result.data,
		};
	}

	public async sendPoll(
		chatId: number | string,
		question: string,
		answers: string[],
		options: SendPollOptions = {},
	): Promise<SafeResult<Message>> {
		const params: AnyObject = options;

		params.chat_id = chatId;
		params.question = question;
		params.options = answers;

		const result = await this.invoke("sendPoll", params);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <Message>result.data,
		};
	}

	public async exportChatInviteLink(chatId: number | string): Promise<SafeResult<string>> {
		const result = await this.invoke("exportChatInviteLink", {
			chat_id: chatId,
		});

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <string>(<unknown>result.data),
		};
	}

	/**
	 * Используйте этот метод, чтобы создать дополнительную ссылку для приглашения в чат.
	 * Чтобы это работало, бот должен быть администратором в чате и иметь соответствующие права администратора.
	 * @param chatId Уникальный идентификатор целевого чата или имя пользователя целевого канала
	 * @param name Имя пригласительной ссылки, 0-32 символа
	 * @param creates_join_request True , если пользователи, присоединяющиеся к чату по ссылке, должны быть одобрены администраторами чата. Если True, member_limit не может быть указан
	 * @param member_limit Максимальное количество пользователей, которые могут быть участниками чата одновременно после присоединения к чату по данной ссылке-приглашению 1-99999
	 * @param expire_date Момент времени (временная метка Unix), когда срок действия ссылки истечет.
	 * @returns Возвращает новую ссылку-приглашение
	 */
	public async createChatInviteLink(
		chatId: number | string,
		name?: string,
		creates_join_request?: boolean,
		member_limit?: number,
		expire_date?: number,
	): Promise<SafeResult<ChatInviteLink>> {
		if (creates_join_request != undefined && member_limit != undefined) {
			member_limit = undefined;
		}

		const result = await this.invoke("createChatInviteLink", {
			chat_id: chatId,
			name,
			creates_join_request,
			member_limit,
			expire_date,
		});

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <ChatInviteLink>(<unknown>result.data),
		};
	}

	/**Отозвать ссылку-приглашение */
	public async revokeChatInviteLink(
		chatId: number | string,
		invite_link: string,
	): Promise<SafeResult<ChatInviteLink>> {
		const result = await this.invoke("revokeChatInviteLink", {
			chat_id: chatId,
			invite_link,
		});

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <ChatInviteLink>(<unknown>result.data),
		};
	}

	/**Подтвердить заявку пользователя на вступление в чат */
	public async approveChatJoinRequest(
		chatId: number | string,
		userId: number,
	): Promise<SafeResult<boolean>> {
		const result = await this.invoke("approveChatJoinRequest", {
			chat_id: chatId,
			user_id: userId,
		});

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <boolean>(<unknown>result.data),
		};
	}

	/**Отклонить заявку пользователя на вступление в чат */
	public async declineChatJoinRequest(
		chatId: number | string,
		userId: number,
	): Promise<SafeResult<boolean>> {
		const result = await this.invoke("declineChatJoinRequest", {
			chat_id: chatId,
			user_id: userId,
		});

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <boolean>(<unknown>result.data),
		};
	}

	/* ============= PAYMENTS ============= */

	/**
	 * @argument chatId Айди чата, в который будет отправлен инвойс
	 * @argument title Наименование счета
	 * @argument description Описание счета
	 * @argument payload Полезная нагрузка платежа
	 * @argument providerToken Платёжный токен
	 * @argument currency Валюта
	 * @argument settings Настройки счета
	 */
	public async sendInvoice(
		chatId: number | string,
		title: string,
		description: string,
		payload: string,
		provider_token: string,
		currency: TelegramPaymentsCurrency,
		prices: LabeledPrice[],
		settings?: CreateInvoiceSettings,
	): Promise<SafeResult<string>> {
		const reqPayload = Object.assign(
			{
				chat_id: chatId,
				title,
				description,
				payload,
				currency,
				prices: prices,
				provider_token,
			},
			settings,
		);

		const result = await this.invoke("sendInvoice", reqPayload);

		console.log(`[sendInvoice] REQUEST PAYLOAD ->`, reqPayload);

		if (!result.is_success) {
			console.log(`[sendInvoice] REQUEST ERROR ->`, result.error);
			return result;
		}

		console.log(`[sendInvoice] REQUEST SUCCESS ->`, result);

		return {
			is_success: true,
			data: <string>(<unknown>result.data),
		};
	}

	/**
	 * @argument chatId Айди чата, в который будет отправлен инвойс
	 * @argument title Наименование счета
	 * @argument description Описание счета
	 * @argument payload Полезная нагрузка платежа
	 * @argument providerToken Платёжный токен
	 * @argument currency Валюта
	 * @argument settings Настройки счета
	 */
	public async createInvoiceLink(
		chatId: number | string,
		title: string,
		description: string,
		payload: string,
		provider_token: string,
		currency: TelegramPaymentsCurrency,
		prices: LabeledPrice[],
		settings?: CreateInvoiceSettings,
	): Promise<SafeResult<string>> {
		const reqPayload = Object.assign(
			{
				chat_id: chatId,
				title,
				description,
				payload,
				currency,
				prices: prices,
				provider_token,
			},
			settings,
		);

		const result = await this.invoke("createInvoiceLink", reqPayload);

		console.log(`[createInvoiceLink] REQUEST PAYLOAD ->`, reqPayload);

		if (!result.is_success) {
			console.log(`[createInvoiceLink] REQUEST ERROR ->`, result.error);
			return result;
		}

		console.log(`[createInvoiceLink] REQUEST SUCCESS ->`, result);

		return {
			is_success: true,
			data: <string>(<unknown>result.data),
		};
	}

	//**Ответ на запрос возможности доставки по указанному адресу */
	public async answerShippingQuery(
		shippingQueryId: string,
		ok: boolean,
		shippingOptions?: ShippingOption[],
		errorMessage?: string,
	): Promise<SafeResult<any>> {
		return await this.invoke("answerShippingQuery", {
			shipping_query_id: shippingQueryId,
			ok,
			shipping_options: shippingOptions,
			error_message: errorMessage,
		});
	}

	/**Подтверждение платежа */
	public async answerPreCheckoutQuery(
		preCheckoutQueryId: string,
		ok: boolean,
		errorMessage?: string,
	): Promise<SafeResult<any>> {
		return await this.invoke("answerPreCheckoutQuery", {
			pre_checkout_query_id: preCheckoutQueryId,
			ok,
			error_message: errorMessage,
		});
	}

	public async refundStarPayment(
		userTelegramId: number,
		telegram_payment_charge_id: string,
	): Promise<SafeResult<any>> {
		const result = await this.invoke("refundStarPayment", {
			user_id: userTelegramId,
			telegram_payment_charge_id: telegram_payment_charge_id,
		});

		return result;
	}

	/* ============= PAYMENTS ============= */

	public async setMyName(
		name?: string,
		languageCode?: string,
	): Promise<SafeResult<boolean>> {
		const result = await this.invoke("setMyName", { language_code: languageCode, name });
		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: true,
		};
	}

	public async getMyName(languageCode?: string): Promise<SafeResult<BotName>> {
		const result = await this.invoke("getMyName", { language_code: languageCode });
		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: result.data as BotName,
		};
	}

	public async getMyDescription(languageCode?: string): Promise<SafeResult<BotDescription>> {
		const result = await this.invoke("getMyDescription", { language_code: languageCode });
		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: result.data as BotDescription,
		};
	}

	public async setMyDescription(
		description?: string,
		languageCode?: string,
	): Promise<SafeResult<boolean>> {
		const result = await this.invoke("getMyDescription", {
			language_code: languageCode,
			description,
		});
		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: true,
		};
	}

	public async getMyShortDescription(
		languageCode?: string,
	): Promise<SafeResult<BotShortDescription>> {
		const result = await this.invoke("getMyShortDescription", {
			language_code: languageCode,
		});
		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: result.data as BotShortDescription,
		};
	}

	public async setMyShortDescription(
		description?: string,
		languageCode?: string,
	): Promise<SafeResult<boolean>> {
		const result = await this.invoke("setMyShortDescription", {
			language_code: languageCode,
			short_description: description,
		});
		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: true,
		};
	}

	public async getUserProfilePhotos(
		userId: number,
		offset?: number,
		limit?: number,
	): Promise<SafeResult<UserProfilePhotos>> {
		const result = await this.invoke("getUserProfilePhotos", {
			user_id: userId,
			offset,
			limit,
		});
		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: result.data as UserProfilePhotos,
		};
	}

	public async getFile(fileId: string, timeout = 60_000): Promise<SafeResult<File>> {
		const result = await this.invoke("getFile", { file_id: fileId }, undefined, timeout);
		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: result.data as File,
		};
	}

	public async getDownloadFileUrl(fileId: string): Promise<SafeResult<string>> {
		const fileInfo = await this.getFile(fileId, 500_000);

		if (fileInfo.is_success == false) {
			return fileInfo;
		} else if (fileInfo.data.file_path == undefined) {
			return {
				is_success: false,
				error: {
					code: 1,
					message: `file_path is undefined`,
				},
			};
		}

		if (this.tgBotApiSettings.host == "api.telegram.org") {
			return {
				is_success: true,
				data: `https://api.telegram.org/file/bot${this.token}/${fileInfo.data.file_path}`,
			};
		} else {
			return {
				is_success: true,
				data: `${this.tgBotApiSettings.href}/${fileInfo.data.file_path}`,
			};
		}
	}

	public async getMe(timeout = 10_000): Promise<SafeResult<User>> {
		const result = await this.invoke("getMe", undefined, undefined, timeout);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <User>result.data,
		};
	}

	public async copyMessage(
		chatId: number,
		from_chat_id: number,
		message_id: number,
		options: {
			message_thread_id?: number;
			caption?: string;
			parse_mode?: string;
			caption_entities?: MessageEntity[];
			show_caption_above_media?: boolean;
			disable_notification?: boolean;
			protect_content?: boolean;
			reply_markup?: InlineKeyboardMarkup;
		},
		timeout = 10_000,
	): Promise<SafeResult<User>> {
		const params: AnyObject = options;

		params.chat_id = chatId;
		params.from_chat_id = from_chat_id;
		params.message_id = message_id;

		const result = await this.invoke("copyMessage", params, undefined, timeout);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: <User>result.data,
		};
	}

	/**
	 * Используйте этот метод для получения токена управляемого бота. В случае успеха возвращает токен в виде строки .
	 * @param userId 
	 * @returns 
	 */
	public async getManagedBotToken(userId: number): Promise<SafeResult<string>> {
		const params: AnyObject = { user_id: userId };

		const result = await this.invoke("getManagedBotToken", params, undefined, 5_000);

		console.log(`[getManagedBotToken] ${userId} ->`, result.is_success ? result.data : result.error);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: result.data.toString()
		};
	}

	/**
	 * Этот метод позволяет отозвать текущий токен управляемого бота и сгенерировать новый. В случае успеха возвращает новый токен в виде строки 
	 * @param userId 
	 * @returns 
	 */
	public async replaceManagedBotToken(userId: number): Promise<SafeResult<string>> {
		const params: AnyObject = { user_id: userId };

		const result = await this.invoke("replaceManagedBotToken", params, undefined, 5_000);

		if (!result.is_success) {
			return result;
		}

		return {
			is_success: true,
			data: result.data.toString()
		};
	}

	public getBotTelegramId(): number {
		return parseInt(this.token.split(":")[0]);
	}

	private async invoke(
		method: string,
		params: AnyObject | Buffer = {},
		headers: http.IncomingHttpHeaders = {},
		timeout = 20000,
	): Promise<SafeResult<AnyObject>> {
		let requestPayload: Buffer;

		if (!Buffer.isBuffer(params)) {
			requestPayload = Buffer.from(
				JSON.stringify(params)
			);
		} else {
			requestPayload = params;
		}

		const path: string = util.format(RAW_QUERY, this.token, method);
		const data = params;

		const options: AxiosRequestConfig = {
			timeout: timeout,
			headers: Object.assign(
				{
					"content-type": "application/json",
					"content-length": requestPayload.byteLength,
				},
				headers,
			),
			validateStatus: (status) => true
		};

		const result = await this.webClient.post(
			encodeURI(path),
			requestPayload,
			options
		);


		if (this.debugMode) {
			let requestsCount = this.debug.totalMethodRequests.get(method) || 0;
			requestsCount++;
			this.debug.totalMethodRequests.set(method, requestsCount);

			this.debug.lastRequests.push({
				time: Date.now(),
				method: method,
				resp_code: result.status,
				response: result.status == HttpStatusCode.Ok ? result.data : result.statusText
			});

			if (Array.isArray(this.debug.lastRequests) == false) {
				this.debug.lastRequests = [];
			}

			if (this.debug.lastRequests.length > 50) {
				this.debug.lastRequests.shift();
			}
		}

		if (result.headers["content-type"] !== "application/json") {
			return {
				is_success: false,
				error: {
					code: ErrorCodes.InvalidResponse,
					message: "Response headers does not have expected key",
				},
			};
		}

		let telegramResponse: TelegramResponse | null = null;

		if (typeof result.data == "object") {
			telegramResponse = result.data;
		} else {
			try {
				telegramResponse = JSON.parse(result.data);
			} catch (err: any) {
				return {
					is_success: false,
					error: {
						code: ErrorCodes.ParseError,
						message: "Telegram response cannot be parsed: " + err.message,
					},
				};
			}
		}

		assert(telegramResponse !== null);

		if (!telegramResponse.ok) {
			const err: TelegramApiError = {
				is_success: false,
				error: {
					code: ErrorCodes.TelegramApiError,
					http_status_code: result.status,
					message: telegramResponse.description,
					parameters: telegramResponse.parameters,
				},
			};

			this.apiErrors.emit(err);

			return err;
		}

		return {
			is_success: true,
			data: telegramResponse.result,
		};
	}
}
