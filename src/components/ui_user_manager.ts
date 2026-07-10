/* eslint-disable @typescript-eslint/no-explicit-any */
import { FinishedFormResult, UserUiFormCacheRecord } from "../form-types";
import { UserHandlerResult, UserHandlerResultTypes } from "../user";
import { Message } from "../tg";
import { FormHandlersManager } from "./form-handler-manager";
import { TelegramMenuHandlerManager } from "./menu-handler-manager";
import { ITelegramUiCache, UserUiCacheRecord } from "../cache";
import { MenuData } from "../menu-types";
import { Context } from "..";
import delay from "delay";
import { Event } from "../events-listener";


export class TelegramUiUserManager {
	private cache: ITelegramUiCache;

	public onMenuChanged: Event<{ bot_id: number; telegram_id: number; menu: MenuData; }>;
	public onFormUpdated: Event<{ bot_id: number; telegram_id: number; formId: string; }>;
	public onFormFinished: Event<FinishedFormResult>;

	private formHandlerManager: FormHandlersManager;
	private menuHandlerManager: TelegramMenuHandlerManager;

	/**
	 * Обработчик сообщения пользователя в боте
	 * @param botId Идентификатор бота
	 * @param telegramId Идентификатор пользователя в телеграме
	 * @param msg 
	 * @returns 
	 */
	public async onMessageHandler(
		context: Context,
		telegramId: number,
		msg: Message
	): Promise<UserHandlerResult> {
		const form = await this.getCurrentForm(context.client.getId(), telegramId);

		if (form) {
			const result = await this.formHandlerManager.messageHandler(
				context,
				telegramId,
				msg,
				form
			);


			delay(1000).then(() => {
				this.onFormUpdated.emit({
					bot_id: context.client.getId(),
					telegram_id: telegramId,
					formId: form.formId,
				});
			});

			return {
				type: UserHandlerResultTypes.Form,
				data: result,
			};
		} else {
			// ACTIVE FORM NOT FOUND!
		}


		const menu = await this.getCurrentMenu(context.client.getId(), telegramId);

		if (menu != null) {
			const result = await this.menuHandlerManager.messageHandler(
				context,
				telegramId,
				menu,
				msg
			);

			return {
				type: UserHandlerResultTypes.Menu,
				data: result,
			};
		}

		return { type: UserHandlerResultTypes.None };
	}

	/**
	 * Создать пользователя (если не существует)
	 * @param telegramId 
	 */
	async createUser(
		botId: number,
		telegramId: number
	): Promise<void> {
		if (await this.hasUser(botId, telegramId)) {
			return;
		}

		const record: UserUiCacheRecord = {
			isFormPaused:
				false,
			user_current_menu:
				null,
			isProcessingInline:
				false,
			user_forms:
				[]
		}

		return await this.setUser(
			botId,
			telegramId,
			record
		);
	}

	async hasUser(botId: number, telegramId: number): Promise<boolean> {
		return await this.cache.userHasExists(botId, telegramId);
	}

	async getUser(botId: number, telegramId: number): Promise<UserUiCacheRecord | null> {
		return await this.cache.getUserCache(botId, telegramId);
	}

	async setUser(botId: number, telegramId: number, user: UserUiCacheRecord): Promise<void> {
		await this.cache.saveUserToCache(botId, {
			record_version:
				"v1",
			telegram_id:
				telegramId,

			isFormPaused:
				user.isFormPaused,
			isProcessingInline:
				user.isProcessingInline,
			user_current_menu:
				user.user_current_menu,
			user_forms:
				user.user_forms
		}
		);
	}

	async pauseForm(botId: number, telegramId: number): Promise<void> {
		await this.cache.setUserPauseFormState(botId, telegramId, true);
	}

	async resumeForm(botId: number, telegramId: number): Promise<void> {
		await this.cache.setUserPauseFormState(botId, telegramId, false);
	}

	async isFormPaused(botId: number, telegramId: number): Promise<boolean | null> {
		return await this.cache.getUserPauseFormState(botId, telegramId);
	}

	async isProcessingInline(botId: number, telegramId: number): Promise<boolean | null> {
		return await this.cache.getUserProcessingInlineState(botId, telegramId);
	}

	async getCurrentMenu(botId: number, telegramId: number): Promise<MenuData | null> {
		return this.cache.getCurrentMenu(telegramId, botId);
	}

	async setMenu(botId: number, telegramId: number, menu: MenuData): Promise<void> {
		await this.cache.setUserCurrentMenu(telegramId, botId, menu);
	}

	async dropMenu(botId: number, telegramId: number): Promise<void> {
		await this.cache.setUserCurrentMenu(telegramId, botId, null,);
	}

	async clearFormStack(botId: number, telegramId: number): Promise<void> {
		await this.cache.clearUserFormsStack(botId, telegramId);
	}

	async clearAllUiInfo(botId: number, telegramId: number): Promise<void> {
		await this.clearFormStack(botId, telegramId);
		await this.dropMenu(botId, telegramId);
	}

	async formFinished(
		result: FinishedFormResult
	): Promise<void> {
		this.onFormFinished.emit({
			context: result.context,
			user_id: result.user_id,
			form_id: result.form_id,
			result: result.result,
			customUserData: result.customUserData,
		});

		this.onFormUpdated.emit({
			bot_id: result.context.client.getId(),
			telegram_id: result.user_id,
			formId: result.form_id,
		});
	}


	async getFormStackLength(botId: number, telegramId: number): Promise<number> {
		return await this.formHandlerManager.redisCache.getFormStackLength(botId, telegramId);
	}

	async getFormFromStackByIndex(botId: number, telegramId: number, index: number): Promise<UserUiFormCacheRecord | undefined> {
		return await this.formHandlerManager.redisCache.getFormFromStackByIndex(botId, telegramId, index);
	}

	async getCurrentForm(botId: number, telegramId: number): Promise<UserUiFormCacheRecord | null> {
		const formStackEntry = await this.getFormFromStackByIndex(botId, telegramId, -1);

		if (formStackEntry == undefined) {
			return null;
		}

		if (await this.isFormPaused(botId, telegramId)) {
			return null;
		}

		return formStackEntry;
	}

	constructor(
		cache: ITelegramUiCache,

		formHandlerManager: FormHandlersManager,
		menuHandlerManager: TelegramMenuHandlerManager,

		events: {
			onMenuChanged: Event<{ telegram_id: number; bot_id: number; menu: MenuData }>;
			onFormUpdated: Event<{ telegram_id: number; bot_id: number; formId: string }>;
			onFormFinished: Event<FinishedFormResult>;
		}
	) {
		this.cache = cache;

		this.formHandlerManager = formHandlerManager;
		this.menuHandlerManager = menuHandlerManager;

		this.onMenuChanged = events.onMenuChanged;
		this.onFormUpdated = events.onFormUpdated;
		this.onFormFinished = events.onFormFinished;

		{
			this.onMenuChanged.on(
				async (changedMenuEvent) => {
					await cache.saveUserCurrentMenuToCache(
						changedMenuEvent.bot_id,
						changedMenuEvent.telegram_id,
						changedMenuEvent.menu
					);
				}
			);

			this.formHandlerManager.finished.on(this.formFinished.bind(this));
		}
	}
}