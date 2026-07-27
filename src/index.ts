import { AttachmentTypes, SendAttachmentOptions } from "./attachments";
import { ITelegramFormsManagerCache, ITelegramUiCache } from "./cache";
import { CommandTerminal, CommandTerminalController } from "./command-terminal";
import { FormHandlersManager } from "./components/form-handler-manager";
import { TelegramMenuHandlerManager } from "./components/menu-handler-manager";
import { TelegramUiUserManager } from "./components/ui_user_manager";
import { FinishedFormResult, FormEntry, FormErrorCodes, FormOptions } from "./form-types";
import { DELIMETER, InlineManager } from "./inline-manager";
import {
	InlineButtonClosure,
	InlineButtonHandler,
	InlineFunctionHandle,
	InlineMenu,
	InlineMenuClosure,
	InlineMenuHandle,
	InlineMenuLabeled,
	isInlineHandle,
} from "./inline-types";
import { getInlineKeyboard, getKeyboadFromStrings } from "./keyboards";
import { MenuButtonsHandlerManager } from "./menu-buttons-handler-manager";
import { MenuData } from "./menu-types";
import {
	AnswerCallbackQueryOptions,
	CallbackQuery,
	Chat,
	ChatJoinRequest,
	ChatMember,
	ChatMemberUpdated,
	Dice,
	File,
	FormDataFile,
	InlineKeyboardButton,
	InputMediaAudio,
	InputMediaDocument,
	InputMediaPhoto,
	InputMediaVideo,
	KickChatMemberOptions,
	Message,
	Poll,
	PollAnswer,
	PreCheckoutQuery,
	ReplyMarkup,
	SendDiceOptions,
	SendDocumentOptions,
	SendMessageOptions,
	SuccessfulPayment,
	TelegramApiError,
	TelegramClient,
	TelegramError,
	ErrorCodes as TelegramErrorCodes,
	TelegramUpdatesMethod,
	User as TelegramUser,
	UnbanChatMemberOptions,
} from "./tg/index";
import {
	CommonMessageOptions,
	InterfaceMessage,
	Layout,
	MessageKeyboardTypes,
	PreCallbackHandler,
	PreHandler,
} from "./types";
import { UserHandlerResultTypes } from "./user";
import { Event } from "./events-listener";
import assert from "node:assert";
import delay from "delay";
import { SafeResult } from "@mepecbe/safe-result";

export * from "./tg/index"
export * from "./types";
export * from "./form-types";
export * from "./menu-types";
export * from "./inline-types";
export { CommandArgTypes } from "./command-terminal";
export * from "./ui-components/interface-manager";
export * from "./ui-components/types";
export * from "./ui-components/ui-menu-types";
export * from "./storage/tg-cache";

export type EditMessageTextMessage = {
	chat: {
		id: number;
	};
	message_id: number;
};

export type EditMessageOptions = {
	/**
	 * Использовать ли редактирование сообщения,
	 * вместо удаления и отправки нового
	 */
	edit?: boolean;
	editKeyboard: boolean;
	editCaption: boolean;
};

export type Context = {
	client: TelegramClient;
};

type DefaultHandler = (context: Context, msg: Message) => Promise<void> | void;
type MainMenuConstructor = (msg: Message) => MenuData;
type RouteHandler = (msg: Message) => void;

export type QuizDisposableResultData = {
	readonly correct: boolean;
	readonly message: Message;
};

export type QuizDisposableResultSuccess = {
	readonly is_success: true;
	readonly data: QuizDisposableResultData;
};

export const enum QuizDisposableErrorCodes {
	TimedOut,
	TelegramError,
}

export type QuizDisposableCommonError = {
	readonly code: Exclude<QuizDisposableErrorCodes, QuizDisposableErrorCodes.TelegramError>;
	readonly message: string;
};

export type QuizDisposableTelegramError = {
	readonly code: QuizDisposableErrorCodes.TelegramError;
	readonly message: string;
};

export type QuizDisposableError = QuizDisposableCommonError | QuizDisposableTelegramError;

export type QuizDisposableResultError = {
	readonly is_success: false;
	readonly error: QuizDisposableError;
};

export type OnMigrateChat = {
	readonly migrate_from_channel: Chat;
	readonly migrate_to_channel_id: number;
};

export type OnNewChatTitle = {
	readonly chat: Chat;
	readonly new_chat_title: string;
};

export type QuizDisposableResult = QuizDisposableResultSuccess | QuizDisposableResultError;

type PendingPoll = {
	correctAnswer: number;
	promiseResolve: (result: boolean) => void;
};

/**
 * Запрос разрешения обработать сообщение
 */
export type RequestPermissionToProcessMessage = (telegramId: number) => Promise<boolean>;

/**
 * Экспериментальный контроллер интерфейса ботов
 */
export class Telegram {
	public readonly tg: Map<number, TelegramClient>;

	private inlineManager: InlineManager;
	public cache: ITelegramUiCache;

	public menuButtonsHandler: MenuButtonsHandlerManager;
	public formsHandlerManager: FormHandlersManager;
	public menuHandlerManager: TelegramMenuHandlerManager;
	public telegramUsersUiManager: TelegramUiUserManager;

	private routes: Record<number, RouteHandler> = {};
	private commandTerminals: Record<number, CommandTerminal> = {};

	/**
	 * Предварительный обработчик СООБЩЕНИЯ, определяет, можно ли обрабатывать сообщение события далее по конвейеру
	 */
	private preHandler: PreHandler | null = null;

	/**
	 * Предварительный обработчик для КОЛЛБЭКА, определяет, можно ли обрабатывать коллбэк далее по конвейеру
	 */
	private preCallbackHandler: PreCallbackHandler | null = null;

	/**
	 * Стандартный обработчик, вызывается, если действие пользователя не было обработано его менеджером интерфейса (метод onMessageHandler)
	 */
	private defaultHandler: DefaultHandler | null = null;

	/**
	 * Стандартное меню, которое устанавливается в менеджере интерфейса пользователя
	 */
	private defaultMenu: MenuData | null = null;

	/**
	 * Стандартные опции(параметры) для запроса
	 */
	private defaultOptions: CommonMessageOptions = {};

	/**
	 * Конструктор стандартного меню(можно установить вместо defaultMenu, но имеет вторичный приоритет)
	 */
	private mainMenuConstructor: MainMenuConstructor | null = null;

	/**
	 * Обработчики каких то обновлений....
	 */
	private pendingPolls = new Map<string, PendingPoll>();

	/**
	 * Обработчики команд
	 */
	private commands: Record<string, DefaultHandler> = {};

	public messages: Event<{ context: Context; message: Message }>;
	public channelPosts: Event<{ context: Context; message: Message }>;
	public callbackQueries: Event<{ context: Context; callback: CallbackQuery }>;
	public preCheckoutQueries: Event<{ context: Context; query: PreCheckoutQuery }>;
	public apiErrors: Event<{ context: Context; error: TelegramApiError }>;
	public polls: Event<{ context: Context; poll: Poll }>;
	public pollAnswer: Event<{ context: Context; pollAnswer: PollAnswer }>;
	public myChatMemberUpdated = new Event<{
		context: Context;
		myMemberUpdatedInfo: ChatMemberUpdated;
	}>();
	public chatMemberUpdated = new Event<{
		context: Context;
		memberUpdatedInfo: ChatMemberUpdated;
	}>();
	public сhatJoinRequest = new Event<{ context: Context; request: ChatJoinRequest }>();
	public onFormFinished: Event<FinishedFormResult>;

	public onMigrateFromChat: Event<{ context: Context; eventInfo: OnMigrateChat }>;
	public onNewChatTitle: Event<{ context: Context; eventInfo: OnNewChatTitle }>;
	public onSuccessfullPayment: Event<{ context: Context; payment: SuccessfulPayment }>;

	private globalBanCheckUser?: RequestPermissionToProcessMessage;

	constructor(
		cache: ITelegramUiCache,
		formsCache: ITelegramFormsManagerCache,

		processMessagePermissionHandler?: RequestPermissionToProcessMessage,
	) {
		this.cache = cache;

		this.globalBanCheckUser = processMessagePermissionHandler;

		this.inlineManager = new InlineManager(cache);
		this.menuButtonsHandler = new MenuButtonsHandlerManager();

		this.formsHandlerManager = new FormHandlersManager(formsCache);
		this.menuHandlerManager = new TelegramMenuHandlerManager(
			this.menuButtonsHandler,
		);

		this.tg = new Map();
		this.polls = new Event();
		this.pollAnswer = new Event();
		this.messages = new Event();
		this.channelPosts = new Event();
		this.callbackQueries = new Event();
		this.apiErrors = new Event();
		this.onMigrateFromChat = new Event();
		this.onNewChatTitle = new Event();
		this.onSuccessfullPayment = new Event();
		this.onFormFinished = new Event();
		this.preCheckoutQueries = new Event();

		{
			this.messages.on(this.onMessageHandler.bind(this));
			this.callbackQueries.on(this.onCallbackQuery.bind(this));
			this.polls.on(this.onPoll.bind(this));
			this.pollAnswer.on(this.onPollAnswer.bind(this));
		}

		{
			this.telegramUsersUiManager = new TelegramUiUserManager(
				cache,
				this.formsHandlerManager,
				this.menuHandlerManager,
				{
					onFormFinished: this.onFormFinished,
					onFormUpdated: new Event(),
					onMenuChanged: new Event(),
				},
			);
		}
	}

	public async addBot(
		id: number,
		token: string,
		tgBotApiBaseSettings?: URL,
		enableDebugMode = false
	): Promise<TelegramClient> {
		const botClient = this.tg.get(id);

		if (botClient) {
			return botClient;
		}

		const newBotClient = new TelegramClient(id, token, tgBotApiBaseSettings);

		if (enableDebugMode) {
			newBotClient.setDebugMode(true);
		}

		newBotClient.polls.on((poll) => {
			this.polls.emit({
				context: {
					client: newBotClient,
				},
				poll: poll,
			});
		});

		newBotClient.pollAnswers.on((pollAnswer) => {
			this.pollAnswer.emit({
				context: {
					client: newBotClient,
				},
				pollAnswer: pollAnswer,
			});
		});

		newBotClient.messages.on((message) => {
			this.messages.emit({
				context: {
					client: newBotClient,
				},
				message: message,
			});
		});

		newBotClient.channelPosts.on((message) => {
			this.channelPosts.emit({
				context: {
					client: newBotClient,
				},
				message: message,
			});
		});

		newBotClient.callbackQueries.on((callback) => {
			this.callbackQueries.emit({
				context: {
					client: newBotClient,
				},
				callback: callback,
			});
		});

		newBotClient.apiErrors.on((errorEvent) => {
			this.apiErrors.emit({
				context: {
					client: newBotClient,
				},
				error: errorEvent,
			});
		});

		newBotClient.myChatMemberUpdated.on((event) => {
			this.myChatMemberUpdated.emit({
				context: {
					client: newBotClient,
				},
				myMemberUpdatedInfo: event,
			});
		});

		newBotClient.chatMemberUpdated.on((event) => {
			this.chatMemberUpdated.emit({
				context: {
					client: newBotClient,
				},
				memberUpdatedInfo: event,
			});
		});

		newBotClient.chatJoinRequest.on((event) => {
			this.сhatJoinRequest.emit({
				context: {
					client: newBotClient,
				},
				request: event,
			});
		});

		this.tg.set(id, newBotClient);

		return newBotClient;
	}

	public botAlreadyAdded(botId: number): boolean {
		return this.tg.has(botId);
	}

	public async startAllUsingLongPoll(): Promise<void>{
		for (const [botId, tgClient] of this.tg){
			tgClient.startUsingPoll();
		}
	}

	public async longPollStopAll(): Promise<void>{
		for (const [botId, tgClient] of this.tg){
			tgClient.stop();
		}
	}

	public async clearUsersUiData(botId: number, usersTgId: number[]): Promise<void> {
		for (const userId of usersTgId) {
			const user = await this.telegramUsersUiManager.getUser(botId, userId);

			if (user) {
				await this.telegramUsersUiManager.clearAllUiInfo(botId, userId);
			}
		}
	}

	public async clearUsersFormStack(botId: number, usersTgId: number[]): Promise<void> {
		for (const userId of usersTgId) {
			await this.telegramUsersUiManager.clearFormStack(botId, userId);
		}
	}

	public createCommandTerminal(chatId: number): CommandTerminalController {
		const commandTerminal = new CommandTerminal();
		this.commandTerminals[chatId] = commandTerminal;

		return commandTerminal.createController();
	}

	public setCommand(command: string, handler: DefaultHandler): void {
		assert(!this.commands[command]);
		this.commands[command] = handler;
	}

	public setRoute(chatId: number, handler: RouteHandler): void {
		this.routes[chatId] = handler;
	}

	public setDefaultOptions(options: CommonMessageOptions): void {
		this.defaultOptions = options;
	}

	public setPreHandler(preHandler: PreHandler): void {
		this.preHandler = preHandler;
	}

	public setPreCallbackHandler(preCallbackHandler: PreCallbackHandler): void {
		this.preCallbackHandler = preCallbackHandler;
	}

	public setDefaultMenu(menu: MenuData): void {
		this.defaultMenu = menu;
	}

	public setDefaultHandler(handler: DefaultHandler): void {
		this.defaultHandler = handler;
	}

	public setMainMenuConstructor(mainMenuConstructor: MainMenuConstructor): void {
		this.mainMenuConstructor = mainMenuConstructor;
	}

	public async getBotInformation(
		botId: number,
		timeout = 10_000,
	): Promise<SafeResult<TelegramUser>> {
		const client = this.tg.get(botId);

		if (client) {
			return client.getMe(timeout);
		}

		return {
			is_success: false,
			error: {
				code: 1,
				message: `Bot ${botId} client not found!`,
			},
		};
	}

	public async getFile(botId: number, fileId: string): Promise<SafeResult<File>> {
		const client = this.tg.get(botId);

		if (client) {
			return client.getFile(fileId);
		}

		return {
			is_success: false,
			error: {
				code: 1,
				message: `Bot ${botId} client not found!`,
			},
		};
	}

	private async regUser(botId: number, userId: number, msg?: Message): Promise<boolean> {
		{
			const userIsExists = await this.telegramUsersUiManager.hasUser(botId, userId);

			if (userIsExists) {
				return false;
			}
		}

		await this.telegramUsersUiManager.createUser(botId, userId);

		if (this.defaultMenu) {
			await this.telegramUsersUiManager.setMenu(botId, userId, this.defaultMenu);
		} else if (this.mainMenuConstructor && msg) {
			const rawMenu = this.mainMenuConstructor(msg);
			await this.telegramUsersUiManager.setMenu(botId, userId, rawMenu);
		}

		return true;
	}

	private onPollAnswer(event: { context: Context; pollAnswer: PollAnswer }): void {
		const pendingPoll = this.pendingPolls.get(event.pollAnswer.poll_id);

		if (!pendingPoll) {
			return;
		}

		const lastOptionIndex = event.pollAnswer.option_ids.length - 1;
		const lastOption = event.pollAnswer.option_ids[lastOptionIndex];

		pendingPoll.promiseResolve(lastOption == pendingPoll.correctAnswer);
	}

	private onPoll(event: { context: Context; poll: Poll }): void {
		const pendingPoll = this.pendingPolls.get(event.poll.id);

		if (!pendingPoll) {
			return;
		}

		let optionIndex = -1;

		for (let i = 0; i < event.poll.options.length; i++) {
			const option = event.poll.options[i];

			if (option.voter_count !== 0) {
				optionIndex = i;
			}
		}

		if (optionIndex === -1) {
			return;
		}

		pendingPoll.promiseResolve(optionIndex === pendingPoll.correctAnswer);
	}

	private async onCallbackQuery(event: {
		context: Context;
		callback: CallbackQuery;
	}): Promise<void> {
		if (this.globalBanCheckUser != undefined) {
			if (await this.globalBanCheckUser(event.callback.from.id)) {
				return;
			}
		}

		if (this.preCallbackHandler) {
			const isProceedAllowed = await this.preCallbackHandler(
				event.context,
				event.callback,
			);

			if (!isProceedAllowed) {
				return;
			}
		}

		const handler = this.inlineManager.onCallbackQuery.bind(this.inlineManager);

		await this.regUser(event.context.client.getId(), event.callback.from.id);
		const user = await this.telegramUsersUiManager.getUser(
			event.context.client.getId(),
			event.callback.from.id,
		);
		assert(user);

		if (user.isProcessingInline) {
			return;
		}

		await this.cache.setUserProcessingInlineState(
			event.context.client.getId(),
			event.callback.from.id,
			true,
		);

		let next: InlineMenuLabeled | undefined = undefined;

		try {
			next = await handler(event.context, event.callback);
		} finally {
			await this.cache.setUserProcessingInlineState(
				event.context.client.getId(),
				event.callback.from.id,
				false,
			);
		}

		if (!next) {
			return;
		}

		this.sendCommonInline(
			event.context.client.getId(),
			event.callback.from.id,
			next,
			event.callback,
		);
	}

	private getCommandTerminalByChatId(chatId: number): CommandTerminal | undefined {
		return this.commandTerminals[chatId];
	}

	private getRouteByChatId(chatId: number): RouteHandler | undefined {
		return this.routes[chatId];
	}

	private getCommandHandler(command: string): DefaultHandler | undefined {
		return this.commands[command];
	}

	private async onMessageHandler(event: { context: Context; message: Message }): Promise<void> {
		if (event.message.migrate_to_chat_id) {
			this.onMigrateFromChat.emit({
				context: event.context,
				eventInfo: {
					migrate_from_channel: event.message.chat,
					migrate_to_channel_id: event.message.migrate_to_chat_id,
				},
			});
		}

		if (event.message.new_chat_title) {
			this.onNewChatTitle.emit({
				context: event.context,
				eventInfo: {
					chat: event.message.chat,
					new_chat_title: event.message.new_chat_title,
				},
			});
		}

		if (event.message.successful_payment) {
			this.onSuccessfullPayment.emit({
				context: event.context,
				payment: event.message.successful_payment,
			});
		}

		if (event.message.from && this.globalBanCheckUser != undefined) {
			const userIsGlobalBanned = await this.globalBanCheckUser(event.message.from.id);

			if (userIsGlobalBanned) {
				return;
			}
		}

		const terminal = this.getCommandTerminalByChatId(event.message.chat.id);

		if (terminal) {
			const result = await terminal.handler(event.context, event.message);
			const options = terminal.getOptions();

			if (result) {
				const sendTextMessageResult = await this.sendTextMessage(
					event.context.client.getId(),
					event.message.chat.id,
					result,
					options,
				);

				if (sendTextMessageResult.is_success == false) {
					//Если произошла ошибка при отправке текстового сообщения(например если текст слишком длинный), то отправляем документом

					await this.sendDocument(
						event.context.client.getId(),
						event.message.chat.id,
						{
							filename: `Result ${event.message.text || ``}.txt`,
							data: Buffer.from(result),
						},
					);
				}
			}

			return;
		}
 
		const route = this.getRouteByChatId(event.message.chat.id);

		if (route) {
			route(event.message);
			return;
		}

		let user = await this.telegramUsersUiManager.getUser(
			event.context.client.getId(),
			event.message.chat.id,
		);

		if (!user) {
			await this.regUser(
				event.context.client.getId(),
				event.message.chat.id,
				event.message,
			);

			user = await this.telegramUsersUiManager.getUser(
				event.context.client.getId(),
				event.message.chat.id,
			);

			assert(user);
		}

		if (this.preHandler) {
			const isProceedAllowed = await this.preHandler(event.context, event.message);

			if (!isProceedAllowed) {
				return;
			}
		}

		if (event.message.text) {
			const command = this.getCommandHandler(event.message.text);

			if (command) {
				command(event.context, event.message);
				return;
			}
		}

		const result = await this.telegramUsersUiManager.onMessageHandler(
			event.context,
			event.message.chat.id,
			event.message,
		);

		if (result.type === UserHandlerResultTypes.None) {
			if (this.defaultHandler) {
				await this.defaultHandler(event.context, event.message);
			}

			return;
		}

		if (!result.data) {
			return;
		}

		const message = result.data;

		if (!message.text && !message.attachment) {
			return;
		}

		await this.sendMessage(event.context.client.getId(), event.message.chat.id, message);
	}

	public getRawTelegram(botId: number): TelegramClient | null {
		const client = this.tg.get(botId);

		return client ?? null;
	}

	public getAssertedRawTelegram(botId: number): TelegramClient {
		const client = this.tg.get(botId);

		if (client == undefined) {
			throw new Error(
				`Bot ${botId} telegram client not found! Available bot clients -> ${Array.from(this.tg.keys()).join(", ")}`,
			);
		}

		return client;
	}

	public removeTelegramClient(botId: number): void {
		this.tg.delete(botId);
	}

	public onApiError(err: TelegramApiError): void {
		if (err.error.http_status_code === 403) {
			return;
		}

		//console.error("Telegram API Error ", err.error);
	}

	public defineInlineCallback(
		label: string,
		callback: InlineButtonHandler,
	): InlineFunctionHandle {
		return this.inlineManager.setCallback(label, callback);
	}

	public defineInline(menu: InlineMenuLabeled): InlineMenuHandle {
		return this.inlineManager.setHandler(menu);
	}

	public sendInline(
		botId: number,
		userId: number,
		menu: InlineMenuClosure | InlineMenuHandle,
		callbackQuery?: CallbackQuery,
		options?: CommonMessageOptions,
	): Promise<SafeResult<Message>> {
		let menuToSend: InlineMenu | null = null;

		if (isInlineHandle(menu)) {
			const resolved = this.inlineManager.getEntryByHandle(menu);

			if (!resolved) {
				throw new Error("Invalid inline handle");
			}

			const handler = this.inlineManager.getHandler(resolved);

			assert(handler);
			assert(typeof handler !== "function");

			menuToSend = handler;
		} else {
			menuToSend = menu;
		}

		return this.sendCommonInline(botId, userId, menuToSend, callbackQuery, options);
	}

	private sendCommonInline(
		botId: number,
		userId: number,
		menu: InlineMenu,
		callbackQuery?: CallbackQuery,
		options?: CommonMessageOptions,
	): Promise<SafeResult<Message>> {
		const message: InterfaceMessage = {
			text: menu.message,
			keyboard: {
				type: MessageKeyboardTypes.Inline,
				buttons: menu.buttons,
				layout: menu.layout,
			},
			options: options,
		};

		if (menu.photo) {
			message.attachment = {
				type: AttachmentTypes.Photo,
				photo: menu.photo,
			};
		}

		if (menu.video) {
			message.attachment = {
				type: AttachmentTypes.Video,
				video: menu.video,
			};
		}

		if (menu.document) {
			message.attachment = {
				type: AttachmentTypes.Document,
				document: menu.document,
			};
		}

		const inlineMenuLabeled = <InlineMenuLabeled>menu;

		if (inlineMenuLabeled.label) {
			assert(message.keyboard);
			assert(message.keyboard.type === MessageKeyboardTypes.Inline);

			message.keyboard.label = inlineMenuLabeled.label;
		}

		this.inlineManager.deferenceButtons(menu.buttons);

		if (callbackQuery && callbackQuery.message?.message_id) {
			this.getAssertedRawTelegram(botId).deleteMessage(
				callbackQuery.from.id,
				callbackQuery.message?.message_id,
			);
			//return this.editCallbackQuery(callbackQuery, message);
		}

		return this.sendMessage(botId, userId, message);
	}

	public async dropForm(botId: number, userId: number): Promise<void> {
		await this.telegramUsersUiManager.clearFormStack(botId, userId);
	}

	/**
	 * Drop the user current menu
	 * @param botId 
	 * @param userId 
	 */
	public async dropMenu(botId: number, userId: number): Promise<void> {
		await this.telegramUsersUiManager.dropMenu(botId, userId);
	}

	public async sendMenu(
		botId: number,
		userId: number,
		rawMenu: MenuData,
		options?: CommonMessageOptions | undefined,
		text?: string,
	): Promise<SafeResult<Message>> {
		const form = await this.telegramUsersUiManager.getCurrentForm(botId, userId);

		if (form) {
			this.dropForm(botId, userId);
		}

		await this.telegramUsersUiManager.setMenu(botId, userId, rawMenu);

		const message = await this.menuHandlerManager.start(
			botId,
			userId,
			rawMenu,
		);

		if (text) {
			message.text = text;
		}

		if (options) {
			message.options = options;
		}

		return this.sendMessage(botId, userId, message);
	}

	public async sendForm(
		context: Context,
		userId: number,
		formId: string,
		questions: FormEntry[],
		options: FormOptions = {},
		customData?: any,
	): Promise<SafeResult<Message> | null> {
		const form = await this.formsHandlerManager.createForm(
			context.client.getId(),
			userId,
			formId,
			questions,
			{
				back_btn: options.back_btn,
				cancel_btn: options.cancel_btn,
				default_btn: options.default_btn,
				is_branch: options.is_branch ?? false,
				branch_name: options.branch_name ?? undefined,
			},
			customData,
		);

		const message = await this.formsHandlerManager.start(
			context,
			userId,
			form,
		);

		if (!message) {
			throw new Error(`[sendForm] message is undefined`);
			//return <Promise<RgResult<T>>> ret;
		}

		if (message.options) {
			message.options.disable_web_page_preview = true;
			message.options.parse_mode = "HTML";
		} else {
			message.options = { disable_web_page_preview: true, parse_mode: "HTML" };
		}

		const result = await this.sendMessage(context.client.getId(), userId, message);

		if (!result.is_success) {
			this.onFormFinished.emit({
				form_id: formId,
				user_id: userId,
				context: context,
				customUserData: customData,
				result: {
					is_success: false,
					error: {
						code: FormErrorCodes.SendingMessageError,
						message: result.error.message,
					},
				},
			});
		}

		//return <Promise<RgResult<T>>> ret;*/
		return null;
	}

	/**
	 * Отредактировать текст текстового сообщения
	 *
	 * @param message Текстовое сообщение, которое необходимо отредактировать
	 * @param text Новый текст
	 */
	public editMessageText(
		botId: number,
		message: EditMessageTextMessage,
		text: string,
	): Promise<SafeResult<Message>> {
		const options = {
			chat_id: message.chat.id,
			message_id: message.message_id,
		};

		Object.assign(options, this.defaultOptions);

		return this.getAssertedRawTelegram(botId).editMessageText(text, options);
	}

	public convertButtons(
		buttons: InlineButtonClosure[],
		layout: Layout,
	): InlineKeyboardButton[][] {
		//const inlineKeyboard: InlineKeyboardButton[][] = [];

		{
			const keyboard: InlineKeyboardButton[][] = [];

			if (!layout) {
				for (let i = 0; i < buttons.length; i++) {
					const btn = buttons[i];
					const obj = <InlineFunctionHandle>btn.handler;

					const label = this.inlineManager.getHandlerByNumber(
						obj.inline_function_handle,
					);

					keyboard.push([
						{
							text: btn.text,
							callback_data:
								label +
								(btn.arguments && btn.arguments.length > 0
									? DELIMETER + btn.arguments.join(DELIMETER)
									: ""),
						},
					]);
				}
			}

			if (Array.isArray(layout)) {
				let buttonsCounter = 0;

				for (const layoutEntry of layout) {
					keyboard.push([]);

					for (
						let layoutCounter = 0;
						buttonsCounter < buttons.length && layoutCounter < layoutEntry;
						layoutCounter++, buttonsCounter++
					) {
						const btn = buttons[buttonsCounter];

						if (btn.url) {
							keyboard[keyboard.length - 1].push({
								text: btn.text,
								url: btn.url,
							});
						} else {
							const obj = <InlineFunctionHandle>btn.handler;

							const label = this.inlineManager.getHandlerByNumber(
								obj.inline_function_handle,
							);

							keyboard[keyboard.length - 1].push({
								text: btn.text,
								callback_data:
									label +
									(btn.arguments && btn.arguments.length > 0
										? DELIMETER + btn.arguments.join(DELIMETER)
										: ""),
							});
						}
					}
				}
			}

			if (typeof layout === "number") {
				let c = 0;

				for (let i = 0; i < buttons.length; i++) {
					if (c === 0) {
						keyboard.push([]);
					}

					const btn = buttons[i];

					if (btn.url) {
						keyboard[keyboard.length - 1].push({
							text: btn.text,
							url: btn.url,
						});

						c++;

						if (c === layout) {
							c = 0;
						}
					} else if (btn.web_app) {
						keyboard[keyboard.length - 1].push({
							text: btn.text,
							web_app: btn.web_app,
						});

						c++;

						if (c === layout) {
							c = 0;
						}
					} else {
						const obj = <InlineFunctionHandle>btn.handler;

						const label = this.inlineManager.getHandlerByNumber(
							obj.inline_function_handle,
						);

						keyboard[keyboard.length - 1].push({
							text: btn.text,
							callback_data:
								label +
								(btn.arguments && btn.arguments.length > 0
									? DELIMETER + btn.arguments.join(DELIMETER)
									: ""),
						});
						c++;

						if (c === layout) {
							c = 0;
						}
					}
				}
			}

			return keyboard;
		}

		/*
		for (const btn of buttons){
			 if (btn.url){
				  inlineKeyboard.push([{
					   text:
							btn.text,
					   url:
							btn.url
				  }]);
			 } else if (btn.handler){
				  const obj = <InlineFunctionHandle>btn.handler;

				  let label = this.inlineManager.getHandlerByNumber(obj.inline_function_handle);

				  inlineKeyboard.push([{
					   text:
							btn.text,
					   callback_data:
							label + (btn.arguments && btn.arguments.length > 0 ? DELIMETER + btn.arguments.join(DELIMETER) : "")
				  }]);
			 }
		}*/

		//return inlineKeyboard;
	}

	/**Отредактировать Инлайн клавиатуру в сообщении */
	public async editInlineKeyboard(
		botId: number,
		oldMessage: Message,
		newKeyboard: InlineButtonClosure[],
		layout: Layout,
	): Promise<SafeResult<Message | true>> {
		const inline_keyboard: InlineKeyboardButton[][] = this.convertButtons(
			newKeyboard,
			layout,
		);

		return await this.getAssertedRawTelegram(botId).editMessageReplyMarkup(
			oldMessage.chat.id,
			oldMessage.message_id,
			{
				inline_keyboard,
			},
		);
	}

	/**ТЕСТОВАЯ ФУНКЦИЯ, редактировать сообщение
	 * Исходя из заданных параметров функция подбирает нужное редактирование
	 * Задано редактирование текста - editCaption/editText
	 * Задано редактирование медиа - editMediaContent
	 * ЛЮБАЯ ИЗ ФУНКЦИЙ РЕДАКТИРОВАНИЯ(редактирования текста/подписи/медиа сообщения) ПОДДЕРЖИВАЕТ И РЕДАКТИРОВАНИЕ ИНЛАЙН КЛАВИАТУРЫ
	 * если инлайн клавиатуру не указать - она исчезнет
	 * ЛАЙОУТ НЕ РАБОТАЕТ!!!
	 */
	public async editMessage(
		botId: number,
		oldMessage: Message,
		newMessage: {
			text?: string;
			media?: InputMediaPhoto | InputMediaVideo;
			keyboard?: {
				buttons: InlineButtonClosure[];
				layout: Layout;
			};
			disable_web_page_preview?: boolean;
		},
	): Promise<SafeResult<Message>> {
		if (!newMessage.text && !newMessage.keyboard && !newMessage.media) {
			return {
				is_success: false,
				error: {
					code: 1,
					message: "Необходимо указать редактируемый контент",
				},
			};
		}

		const client = this.getAssertedRawTelegram(botId);

		if (newMessage.text && newMessage.media) {
			let editedMessage: SafeResult<Message> | undefined = undefined;

			{
				if (newMessage.keyboard && newMessage.keyboard.buttons.length > 0) {
					editedMessage = await client.editMessageMedia(oldMessage, {
						media: newMessage.media,
						reply_markup: {
							inline_keyboard: this.convertButtons(
								newMessage.keyboard.buttons,
								newMessage.keyboard.layout,
							),
						},
					});
				} else {
					editedMessage = await client.editMessageMedia(oldMessage, {
						media: newMessage.media,
					});
				}
			}

			{
				if (oldMessage.caption) {
					editedMessage = await client.editMessageCaption({
						message_id: oldMessage.message_id,
						chat_id: oldMessage.chat.id,
						caption: newMessage.text,
						//Мы можем отредактировать клавиатуру, только если в старом сообщении она есть
						reply_markup:
							newMessage.keyboard &&
								oldMessage.reply_markup &&
								oldMessage.reply_markup.inline_keyboard.length > 0
								? {
									inline_keyboard: this.convertButtons(
										newMessage.keyboard.buttons,
										newMessage.keyboard.layout,
									),
								}
								: undefined,
						parse_mode: "HTML"
					});
				} else if (oldMessage.text) {
					//Необходимо отредактировать сообщение имеющее текст и(или) клавиатуру
					editedMessage = await client.editMessageText(newMessage.text, {
						reply_markup: newMessage.keyboard
							? {
								inline_keyboard: this.convertButtons(
									newMessage.keyboard.buttons,
									newMessage.keyboard.layout,
								),
							}
							: undefined,
						message_id: oldMessage.message_id,
						chat_id: oldMessage.chat.id,
						disable_web_page_preview: newMessage.disable_web_page_preview,
						parse_mode: "HTML",
					});
				}
			}

			if (editedMessage == undefined) {
				return {
					is_success: false,
					error: {
						code: 1,
						message: "Неизвестная ошибка исполнения",
					},
				};
			} else {
				return editedMessage;
			}
		}

		if (newMessage.text) {
			if (oldMessage.caption) {
				return await client.editMessageCaption({
					message_id: oldMessage.message_id,
					chat_id: oldMessage.chat.id,
					caption: newMessage.text,
					//Мы можем отредактировать клавиатуру, только если в старом сообщении она есть
					reply_markup:
						newMessage.keyboard &&
							oldMessage.reply_markup &&
							oldMessage.reply_markup.inline_keyboard.length > 0
							? {
								inline_keyboard: this.convertButtons(
									newMessage.keyboard.buttons,
									newMessage.keyboard.layout,
								),
							}
							: undefined,
				});
			} else if (oldMessage.text) {
				//Необходимо отредактировать сообщение имеющее текст и(или) клавиатуру
				return await client.editMessageText(newMessage.text, {
					reply_markup: newMessage.keyboard
						? {
							inline_keyboard: this.convertButtons(
								newMessage.keyboard.buttons,
								newMessage.keyboard.layout,
							),
						}
						: undefined,
					message_id: oldMessage.message_id,
					chat_id: oldMessage.chat.id,
				});
			}
		} else if (newMessage.media) {
			if (newMessage.keyboard && newMessage.keyboard.buttons.length > 0) {
				return await client.editMessageMedia(oldMessage, {
					media: newMessage.media,
					reply_markup: {
						inline_keyboard: this.convertButtons(
							newMessage.keyboard.buttons,
							newMessage.keyboard.layout,
						),
					},
				});
			} else {
				return await client.editMessageMedia(oldMessage, {
					media: newMessage.media,
				});
			}
		} else if (!newMessage.text && !newMessage.media && newMessage.keyboard) {
			//Необходимо отредактировать только клавиатуру
			const res = await this.editInlineKeyboard(
				botId,
				oldMessage,
				newMessage.keyboard.buttons,
				newMessage.keyboard.layout,
			);

			if (res.is_success) {
				if (res.data) {
					/*return {
						 is_success: true,
						 data: res.data
					};*/
					throw new Error("Unknown value `true`");
				} else {
					return res.data;
				}
			}
		}

		return {
			is_success: false,
			error: {
				code: 0,
				message: `Unknow error`,
			},
		};
	}

	public sendTextMessage(
		botId: number,
		userId: number,
		text: string,
		options?: CommonMessageOptions,
	): Promise<SafeResult<Message>> {
		return this.sendMessage(botId, userId, {
			text,
			options,
		});
	}

	public sendDocument(
		botId: number,
		chatId: number | string,
		document: string | FormDataFile,
		text?: string,
		options: SendDocumentOptions = {},
	): Promise<SafeResult<Message>> {
		const message: InterfaceMessage = {
			attachment: {
				type: AttachmentTypes.Document,
				document,
			},
			text,
			options,
		};

		return this.sendMessage(botId, chatId, message);
	}

	public async sendMessage(
		botId: number,
		chatId: number | string,
		message: InterfaceMessage,
	): Promise<SafeResult<Message>> {
		const client = this.getAssertedRawTelegram(botId);
		const options = message.options;

		let keyboard: ReplyMarkup | null = null;

		if (message.keyboard) {
			if (message.keyboard.type === MessageKeyboardTypes.Reply) {
				keyboard = getKeyboadFromStrings(
					message.keyboard.buttons,
					message.keyboard.layout,
				);
			} else if (message.keyboard.type === MessageKeyboardTypes.Inline) {
				keyboard = getInlineKeyboard(
					message.keyboard.buttons,
					message.keyboard.layout,
					message.keyboard.label,
				);
			} else {
				keyboard = {
					remove_keyboard: true,
				};
			}
		}

		if (message.attachment) {
			if (Array.isArray(message.attachment)) {
				const media: (
					| InputMediaPhoto
					| InputMediaVideo
					| InputMediaDocument
					| InputMediaAudio
				)[] = [];

				message.attachment.forEach((attachment) => {
					switch (attachment.type) {
						case AttachmentTypes.Photo: {
							media.push({
								type: "photo",
								media: attachment.photo,
							});

							break;
						}

						case AttachmentTypes.Document: {
							media.push({
								type: "document",
								media: attachment.document,
							});

							break;
						}

						case AttachmentTypes.Video: {
							media.push({
								type: "video",
								media: attachment.video,
							});

							break;
						}

						case AttachmentTypes.Audio: {
							media.push({
								type: "audio",
								media: attachment.audio,
							});

							break;
						}

						default: {
							console.error(`Unknown attachment type! ->`, attachment);
							break;
						}
					}
				});

				if (message.text && media.length > 0) {
					media[0].caption = message.text;

					if (media.length > 1) {
						for (let index = 1; index < media.length; index++) {
							media[index].caption = undefined;
						}
					}
				}

				const sendMediaGroupResult = await client.sendMediaGroup(chatId, media);

				if (sendMediaGroupResult.is_success) {
					return {
						is_success: true,
						data: sendMediaGroupResult.data[0],
					};
				} else {
					return sendMediaGroupResult;
				}
			} else {
				const attachmentOptions: SendAttachmentOptions = Object.assign(
					{},
					this.defaultOptions,
				);

				if (keyboard) {
					attachmentOptions.reply_markup = keyboard;
				}

				if (message.text) {
					attachmentOptions.caption = message.text;
				}

				if (options) {
					Object.assign(attachmentOptions, options);
				}

				if (message.attachment.type === AttachmentTypes.Document) {
					return client.sendDocument(
						chatId,
						message.attachment.document,
						attachmentOptions,
					);
				}

				if (message.attachment.type === AttachmentTypes.Video) {
					return client.sendVideo(
						chatId,
						message.attachment.video,
						attachmentOptions,
					);
				}

				if (message.attachment.type === AttachmentTypes.Audio) {
					return client.sendAudio(
						chatId,
						message.attachment.audio,
						attachmentOptions,
					);
				}

				return client.sendPhoto(chatId, message.attachment.photo, attachmentOptions);
			}
		}

		assert(message.text);

		const sendMessageOptions: SendMessageOptions = {};

		if (keyboard) {
			sendMessageOptions.reply_markup = keyboard;
		}

		if (options) {
			Object.assign(sendMessageOptions, options);

			const reply = options.reply_to_message;

			if (reply) {
				sendMessageOptions.reply_to_message_id = reply.message_id;
			}
		} else {
			Object.assign(sendMessageOptions, this.defaultOptions);
		}

		return client.sendMessage(chatId, message.text, sendMessageOptions);
	}

	public deleteMessage(
		botId: number,
		chatId: number,
		messageId: number,
	): Promise<SafeResult<boolean>> {
		return this.getAssertedRawTelegram(botId).deleteMessage(chatId, messageId);
	}

	public answerAlert(
		botId: number,
		callbackQuery: CallbackQuery,
		text: string,
	): Promise<SafeResult<boolean>> {
		return this.answerCallbackQuery(botId, callbackQuery, { text });
	}

	public answerCallbackQuery(
		botId: number,
		callbackQuery: CallbackQuery,
		options: AnswerCallbackQueryOptions,
	): Promise<SafeResult<boolean>> {
		if (typeof options.show_alert !== "boolean") {
			if (options.text) {
				options.show_alert = true;
			}
		}

		return this.getAssertedRawTelegram(botId).answerCallbackQuery(callbackQuery.id, options);
	}

	public getChat(botId: number, chatId: number | string): Promise<SafeResult<Chat>> {
		return this.getAssertedRawTelegram(botId).getChat(chatId);
	}

	public async sendDice(
		botId: number,
		chatId: number | string,
		options: SendDiceOptions = {},
	): Promise<SafeResult<Dice>> {
		const result = await this.getAssertedRawTelegram(botId).sendDice(chatId, options);

		if (!result.is_success) {
			return result;
		}

		if (!result.data.dice) {
			console.error("dice is expected in result message", result.data);

			return {
				is_success: false,
				error: {
					code: TelegramErrorCodes.UnknownError,
				},
			};
		}

		return {
			is_success: true,
			data: result.data.dice,
		};
	}

	/**
	 * Проверить, является ли пользователь подписчиком указанного чата или канала
	 *
	 * @param userId Идентификатор пользователя
	 * @param chatId Идентификатор чата или канала
	 */
	public async isSubscriber(
		botId: number,
		userId: number,
		chatId: number | string,
	): Promise<SafeResult<boolean>> {
		const chatMemberResult = await this.getAssertedRawTelegram(botId).getChatMember(
			chatId,
			userId,
		);

		if (!chatMemberResult.is_success) {
			return chatMemberResult;
		}

		const chatMember = chatMemberResult.data;

		return {
			is_success: true,
			data: chatMember.status !== "left",
		};
	}

	public unbanChatMember(
		botId: number,
		chatId: string | number,
		userId: number,
		options: UnbanChatMemberOptions = {},
	): Promise<SafeResult<boolean>> {
		return this.getAssertedRawTelegram(botId).unbanChatMember(chatId, userId, options);
	}

	public kickChatMember(
		botId: number,
		chatId: string | number,
		userId: number,
		options: KickChatMemberOptions = {},
	): Promise<SafeResult<boolean>> {
		return this.getAssertedRawTelegram(botId).kickChatMember(chatId, userId, options);
	}

	/**
	 * Получить информацию об участнике чата или канала
	 *
	 * @param chatId Идентификатор чата или канала
	 * @param userId Идентификатор пользователя
	 */
	public getChatMember(
		botId: number,
		chatId: string | number,
		userId: number,
	): Promise<SafeResult<ChatMember>> {
		return this.getAssertedRawTelegram(botId).getChatMember(chatId, userId);
	}

	/**
	 * Создать пригласительную ссылку для чата или канала
	 *
	 * @param chatId Идентификатор чата или канала
	 */
	public exportChatInviteLink(
		botId: number,
		chatId: number | string,
	): Promise<SafeResult<string>> {
		return this.getAssertedRawTelegram(botId).exportChatInviteLink(chatId);
	}

	public getChatMembersCount(
		botId: number,
		chatId: string | number,
	): Promise<SafeResult<number>> {
		return this.getAssertedRawTelegram(botId).getChatMembersCount(chatId);
	}

	/**
	 * Отправить одноразовый вопрос викторины пользователю
	 * @param chatId Идентификатор пользователя
	 * @param question Текст вопроса
	 * @param answers Варианты ответа
	 * @param correctOptionIndex Индекс правильного варианта (начинается с 0)
	 * @param timeout Количество секунд на решение вопроса
	 */
	public async sendDisposableQuizQuestion(
		botId: number,
		chatId: string | number,
		question: string,
		answers: string[],
		correctOptionIndex: number,
		time: number,
	): Promise<QuizDisposableResult> {
		const result = await this.getAssertedRawTelegram(botId).sendPoll(
			chatId,
			question,
			answers,
			{
				open_period: time,
				type: "quiz",
				correct_option_id: correctOptionIndex,
				is_anonymous: false,
			},
		);

		if (!result.is_success) {
			return {
				is_success: false,
				error: {
					code: QuizDisposableErrorCodes.TelegramError,
					message: `Telegram Error: ${result.error.code} ${result.error.message ?? ""}`,
				},
			};
		}

		const promise = new Promise<boolean>((resolve) => {
			assert(result.data.poll);

			this.pendingPolls.set(result.data.poll.id, {
				correctAnswer: correctOptionIndex,
				promiseResolve: resolve,
			});
		});

		const data = await Promise.race([promise, delay(time * 1000)]);

		if (typeof data !== "boolean") {
			return {
				is_success: false,
				error: {
					code: QuizDisposableErrorCodes.TimedOut,
					message: "Timed out",
				},
			};
		}

		return {
			is_success: true,
			data: {
				correct: data,
				message: result.data,
			},
		};
	}
}

export type BotRunSettings =
	| {
		updatesMethod: TelegramUpdatesMethod.Webhook;
	}
	| {
		updatesMethod: TelegramUpdatesMethod.Poll;
	};
