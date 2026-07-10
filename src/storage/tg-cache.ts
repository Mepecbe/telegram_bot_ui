
import {
	ITelegramFormsManagerCache,
	ITelegramInlineManagerCache,
	ITelegramUiCache,
	TelegramUserCacheRecord,
	UserUiCacheRecord,
} from "../cache";
import { FormEntry, FormOptions, FormResult, UserUiFormCacheRecord } from "../form-types";
import { Button, MenuData } from "../menu-types";
import { v4 } from "uuid";
import { ITelegramBotUiFrameworkDataStorage } from "./types";


export
	class
	TelegramUiCache
	implements
	ITelegramUiCache,
	ITelegramInlineManagerCache,
	ITelegramFormsManagerCache {
	private storage: ITelegramBotUiFrameworkDataStorage;

	async getUserCache(
		botTelegramId: number,
		userTelegramId: number
	): Promise<UserUiCacheRecord | null> {
		try {
			const getResult = (await this.storage.get(
				`tg_bot_cache_bot${botTelegramId}_user${userTelegramId}`
			)) as TelegramUserCacheRecord | null;

			return getResult;
		} catch {
			return null;
		}
	}

	async userHasExists(
		botTelegramId: number,
		userTelegramId: number
	): Promise<boolean> {
		try {
			const getResult = (await this.storage.get(
				`tg_bot_cache_bot${botTelegramId}_user${userTelegramId}`
			)) as TelegramUserCacheRecord | null;

			return getResult != null;
		} catch {
			return false;
		}

	}

	async saveUserToCache(
		botTelegramId: number,
		user: TelegramUserCacheRecord
	): Promise<void> {
		await this.storage.set(
			`tg_bot_cache_bot${botTelegramId}_user${user.telegram_id}`,
			user
		);
	}

	async saveUserCurrentMenuToCache(
		botTelegramId: number,
		userTelegramId: number,
		user_current_menu: MenuData
	): Promise<void> {
		const currentData = await this.storage.get<UserUiCacheRecord>(`tg_bot_cache_bot${botTelegramId}_user${userTelegramId}`);

		if (currentData) {
			currentData.user_current_menu = user_current_menu;
			await this.storage.set(
				`tg_bot_cache_bot${botTelegramId}_user${userTelegramId}`,
				currentData
			);
		} else {
			const defaultSettings: TelegramUserCacheRecord = {
				record_version: "v1",
				telegram_id: userTelegramId,

				isFormPaused: false,
				isProcessingInline: false,

				user_current_menu,
				user_forms: []
			};

			await this.saveUserToCache(botTelegramId, defaultSettings);
		}
	}

	async getUserPauseFormState(
		botTelegramId: number,
		userTelegramId: number,
	): Promise<boolean> {
		const currentData = await this.storage.get<UserUiCacheRecord>(`tg_bot_cache_bot${botTelegramId}_user${userTelegramId}`);

		if (currentData) {
			return currentData.isFormPaused;
		}

		return false;
	}

	async setUserPauseFormState(
		botTelegramId: number,
		userTelegramId: number,
		isPaused: boolean
	): Promise<void> {
		const currentData = await this.storage.get<UserUiCacheRecord>(`tg_bot_cache_bot${botTelegramId}_user${userTelegramId}`);

		if (currentData) {
			if (currentData.isFormPaused != isPaused) {
				await this.storage.set(
					`tg_bot_cache_bot${botTelegramId}_user${userTelegramId}`,
					currentData
				);
			}
		}
	}

	async getUserProcessingInlineState(
		botTelegramId: number,
		userTelegramId: number,
	): Promise<boolean> {
		const currentData = await this.storage.get<UserUiCacheRecord>(`tg_bot_cache_bot${botTelegramId}_user${userTelegramId}`);

		if (currentData) {
			return currentData.isProcessingInline;
		}

		return false;
	}

	async setUserProcessingInlineState(
		botTelegramId: number,
		userTelegramId: number,
		isProcessingInline: boolean,

	): Promise<void> {
		const currentData = await this.storage.get<UserUiCacheRecord>(`tg_bot_cache_bot${botTelegramId}_user${userTelegramId}`);

		if (currentData) {
			if (currentData.isProcessingInline != isProcessingInline) {
				await this.storage.set(
					`tg_bot_cache_bot${botTelegramId}_user${userTelegramId}`,
					currentData
				);
			}
		}
	}

	async clearUserFormsStack(
		botTelegramId: number,
		userTelegramId: number,
	): Promise<void> {
		const currentData = await this.storage.get<UserUiCacheRecord>(`tg_bot_cache_bot${botTelegramId}_user${userTelegramId}`);

		if (currentData) {
			currentData.user_forms = [];

			await this.storage.set(
				`tg_bot_cache_bot${botTelegramId}_user${userTelegramId}`,
				currentData
			);
		}
	}

	async getFormStackLength(
		botTelegramId: number,
		userTelegramId: number,
	): Promise<number> {
		const currentData = await this.storage.get<UserUiCacheRecord>(`tg_bot_cache_bot${botTelegramId}_user${userTelegramId}`);

		return currentData?.user_forms.length ?? 0;
	}

	async getFormFromStackByIndex(
		botTelegramId: number,
		userTelegramId: number,
		index: number,
	): Promise<UserUiFormCacheRecord | undefined> {
		const currentData = await this.storage.get<UserUiCacheRecord>(`tg_bot_cache_bot${botTelegramId}_user${userTelegramId}`);

		return currentData?.user_forms[index];
	}

	async saveUserFormsToCache(
		botTelegramId: number,
		userTelegramId: number,
		forms: UserUiFormCacheRecord[],
	): Promise<void> {
		const currentData = await this.storage.get<UserUiCacheRecord>(`tg_bot_cache_bot${botTelegramId}_user${userTelegramId}`);

		if (currentData) {
			currentData.user_forms = forms;

			await this.storage.set(
				`tg_bot_cache_bot${botTelegramId}_user${userTelegramId}`,
				currentData
			);
		}
	}

	async removeBotUserUiCache(
		botTelegramId: number,
		userTelegramId: number,
	): Promise<void> {
		await this.storage.set(
			`tg_bot_cache_bot${botTelegramId}_user${userTelegramId}`,
			null
		);
	}

	async setStringData(value: string[], ttlSeconds: number = 60 * 60 * 24 * 7): Promise<string> {
		let key = v4();
		key = key.substring(key.indexOf("-") + 1);

		await this.storage.set(key, value.join(","), ttlSeconds);

		return key;
	}

	async getStringData(key: string): Promise<string[]> {
		try {
			const data = await this.storage.get<string>(key);

			if (data != null) {
				return data.split(",");
			}
		} catch {
			console.log(`[cache] miss key '${key}'`);
		}

		return [];
	}


	async setUserCurrentMenu(
		userId: number,
		botId: number,
		menu: MenuData | null,
	): Promise<void> {
		const data = await this.storage.get<UserUiCacheRecord>(`tg_bot_cache_bot${botId}_user${userId}`);

		if (data) {
			data.user_current_menu = menu;
			await this.storage.set(`tg_bot_cache_bot${botId}_user${userId}`, data);
		}
	}

	async getCurrentMenu(
		userId: number,
		botId: number,
	): Promise<MenuData | null> {
		const data = await this.storage.get<UserUiCacheRecord>(`tg_bot_cache_bot${botId}_user${userId}`);

		return data?.user_current_menu ?? null;
	}

	/** FORM UTILS */
	async appendForm(
		botId: number,
		userId: number,
		form: UserUiFormCacheRecord,
	): Promise<void> {
		const data = await this.storage.get<UserUiCacheRecord>(`tg_bot_cache_bot${botId}_user${userId}`);

		if (data) {
			data.user_forms.push(form);
			await this.storage.set(`tg_bot_cache_bot${botId}_user${userId}`, data);
		}
	}

	async popForm(
		userId: number,
		botId: number,
	): Promise<UserUiFormCacheRecord | null> {
		const data = await this.storage.get<UserUiCacheRecord>(`tg_bot_cache_bot${botId}_user${userId}`);

		if (data) {
			const form = data.user_forms.pop();

			if (form != undefined) {
				await this.storage.set(`tg_bot_cache_bot${botId}_user${userId}`, data);
			}

			return form ?? null;
		}

		return null;
	}

	public async setFormHoldingValueResult(
		userId: number,
		botId: number,
		formId: string,
		value: boolean,
	): Promise<void> {
		await this.setFormFieldValue(
			userId,
			botId,
			formId,
			"is_holding",
			value
		);
	}

	public async setFormBranchValueResult(
		userId: number,
		botId: number,
		formId: string,
		value: boolean,
	): Promise<void> {
		await this.setFormFieldValue(
			userId,
			botId,
			formId,
			"is_branch",
			value
		);
	}

	public async setFormOffset(
		userId: number,
		botId: number,
		formId: string,
		value: number,
	): Promise<void> {
		await this.setFormFieldValue(
			userId,
			botId,
			formId,
			"offset",
			value
		);
	}

	public async setFormResult(
		userId: number,
		botId: number,
		formId: string,
		value: FormResult,
	): Promise<void> {
		await this.setFormFieldValue(
			userId,
			botId,
			formId,
			"result",
			value
		);
	}

	public async getFormResult(
		userId: number,
		botId: number,
		formId: string,
	): Promise<FormResult | null> {
		const userForm = await this.getUserFormById(
			userId,
			botId,
			formId,
		);

		if (userForm) {
			return userForm.result;
		}

		return null;
	}

	public async setFormFieldValue<Field extends keyof UserUiFormCacheRecord>(
		userId: number,
		botId: number,
		formId: string,
		field: Field,
		value: UserUiFormCacheRecord[Field],
	): Promise<void> {
		const data = await this.storage.get<UserUiCacheRecord>(`tg_bot_cache_bot${botId}_user${userId}`);

		if (data) {
			const formIndex = data.user_forms.findIndex(form => form.formId == formId);

			if (formIndex != -1) {
				data.user_forms[formIndex][field] = value;
				await this.storage.set(
					`tg_bot_cache_bot${botId}_user${userId}`,
					data
				);
			}
		}
	}

	public async getUserFormById(
		userId: number,
		botId: number,
		formId: string,
	): Promise<UserUiFormCacheRecord | null> {
		const data = await this.storage.get<UserUiCacheRecord>(`tg_bot_cache_bot${botId}_user${userId}`);

		if (data) {
			const formIndex = data.user_forms.findIndex(form => form.formId == formId);

			return formIndex != -1 ? data.user_forms[formIndex] : null;
		}

		return null;
	}

	constructor(cacheClient: ITelegramBotUiFrameworkDataStorage) {
		this.storage = cacheClient;
	}
}
