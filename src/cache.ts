import { FormResult, UserUiFormCacheRecord } from "./form-types";
import { MenuData } from "./menu-types";
import { CallbackQuery } from "./tg";

export interface ITelegramUiCache extends ITelegramInlineManagerCache {
	getUserCache(
		botTelegramId: number,
		userTelegramId: number
	): Promise<UserUiCacheRecord | null>;

	/**
	 * Существует ли в кэше запись о пользователе
	 * @param botTelegramId Телеграм идентификатор пользователя
	 * @param prefix Префикс кэша
	 */
	userHasExists(
		botTelegramId: number,
		userTelegramId: number,
		
	): Promise<boolean>;

	saveUserToCache(
		botTelegramId: number,
		user: TelegramUserCacheRecord,
		
	): Promise<void>;

	saveUserCurrentMenuToCache(
		botTelegramId: number,
		userTelegramId: number,
		user_current_menu: MenuData
	): Promise<void>;

	saveUserFormsToCache(
		botTelegramId: number,
		userTelegramId: number,
		forms: UserUiFormCacheRecord[]
	): Promise<void>;

	getUserPauseFormState(
		botTelegramId: number,
		userTelegramId: number
	): Promise<boolean>;

	setUserPauseFormState(
		botTelegramId: number,
		userTelegramId: number,
		isPaused: boolean,
	): Promise<void>;

	getUserProcessingInlineState(
		botTelegramId: number,
		userTelegramId: number
	): Promise<boolean>;

	setUserProcessingInlineState(
		botTelegramId: number,
		userTelegramId: number,
		isProcessingInline: boolean
	): Promise<void>;

	setUserCurrentMenu(
		userId: number,
		botId: number,
		menu: MenuData | null,
	): Promise<void>;

	getCurrentMenu(
		userId: number,
		botId: number
	): Promise<MenuData | null>;

	clearUserFormsStack(
		botTelegramId: number,
		userTelegramId: number
	): Promise<void>;


	/**
	 * Удалить сведения об интерфейсе пользователя
	 * @param botTelegramId 
	 * @param userTelegramId 
	 * @param prefix 
	 */
	removeBotUserUiCache(
		botTelegramId: number,
		userTelegramId: number
	): Promise<void>;
}

export interface ITelegramInlineManagerCache {
	setStringData(value: string[], ttlSeconds: number): Promise<string>;
	getStringData(key: string): Promise<string[]>;
}


export interface ITelegramFormsManagerCache {
	appendForm(
		botId: number,
		userId: number,
		form: UserUiFormCacheRecord
	): Promise<void>;

	popForm(
		userId: number,
		botId: number,
	): Promise<UserUiFormCacheRecord | null>;

	setFormHoldingValueResult(
		userId: number,
		botId: number,
		formId: string,
		value: boolean
	): Promise<void>;

	setFormBranchValueResult(
		userId: number,
		botId: number,
		formId: string,
		value: boolean
	): Promise<void>;

	setFormOffset(
		userId: number,
		botId: number,
		formId: string,
		value: number
	): Promise<void>;

	setFormResult(
		userId: number,
		botId: number,
		formId: string,
		value: FormResult,
	): Promise<void>;

	getFormResult(
		userId: number,
		botId: number,
		formId: string,
	): Promise<FormResult | null>;

	getUserFormById(
		userId: number,
		botId: number,
		formId: string,
	): Promise<UserUiFormCacheRecord | null>;

	getFormStackLength(
		botId: number,
		userId: number,
	): Promise<number>;

	getFormFromStackByIndex(
		botTelegramId: number,
		userId: number,
		index: number,
	): Promise<UserUiFormCacheRecord | undefined>;
}




/**
 * Информация об интерфейсе пользователя
 */
export type UserUiCacheRecord = {
	isFormPaused: boolean;
	isProcessingInline: boolean;

	user_current_menu: MenuData | null;
	user_forms: UserUiFormCacheRecord[];
}

/**
 * Запись с информацией об интерфейсе пользователя бота в кэше
 */
export type TelegramV1UserCacheRecord = {
	readonly record_version: "v1";
	readonly telegram_id: number;
} & UserUiCacheRecord;

export type TelegramUserCacheRecord = TelegramV1UserCacheRecord;