import { ITelegramBotUiFrameworkDataStorage } from "../storage/types";
import { CallbackQuery } from "../tg";
import { Context } from "../types";

export class InlineButtonsCallbackManager {
	private readonly delimiter = `#`;
	private callbacks = new Map<string, { callback_data_in: "cache" | "button", handler: InlineCallbackHandler }>();

	/**
	 * Registration inline button callback with save data in button(the data for the button is set when sending)
	 * @param buttonLabel Unique system label of **inline** button
	 * @param callback Callback handler
	 */
	defineInlineCallback(
		buttonLabel: string,
		callback: InlineCallbackHandler
	): InlineFunctionHandleSaveDataToButton {
		const id = callback.length;

		this.callbacks.set(
			buttonLabel,
			{
				callback_data_in:
					"button",
				handler:
					callback
			}
		);

		return {
			inline_handler_id:
				id,
			save_in:
				"button"
		}
	}

	defineInlineCallbackWithSaveDataToCache(
		buttonLabel: string,
		callback: InlineCallbackHandler
	): InlineFunctionHandleSaveDataToCache {
		const id = callback.length;

		this.callbacks.set(
			buttonLabel,
			{
				callback_data_in:
					"cache",
				handler:
					callback
			}
		);

		return {
			inline_handler_id:
				id,
			save_in:
				"cache"
		}
	}

	async callInlineButtonHandler(
		ctx: Context,
		callbackQuery: CallbackQuery
	): Promise<{ is_success: boolean }> {
		if (!callbackQuery.data) {
			return { is_success: false };
		}

		const buttonPayload = callbackQuery.data;

		let buttonLabel = ``;

		const buttonArgs = buttonPayload.split(this.delimiter);
		buttonLabel = buttonArgs[0];

		const buttonHandler = this.callbacks.get(buttonLabel);

		if (!buttonHandler) {
			return { is_success: false };
		}

		let data: string[] | object = [];

		if (buttonHandler.callback_data_in == "button") {
			data = callbackQuery.data.split(this.delimiter);
		} else {
			const dataFromCache = await this.inlineButtonsCallbackManagerStorage.get<object>(buttonLabel);

			if (dataFromCache) {
				data = dataFromCache;
			}
		}

		try {
			buttonHandler.handler(
				ctx,
				callbackQuery,
				data
			);
		} catch {
			//pass
		}

		return { is_success: true };
	}

	/**
	 * Данные кнопки будут сохранены в ней
	 * @param button
	 * @param data 
	 */
	async sendMessage(
		button: InlineFunctionHandleSaveDataToButton,
		data: string[]
	): Promise<void>;

	/**
	 * Данные кнопки будут сохранены в кэш
	 * @param button 
	 * @param data 
	 */
	async sendMessage(
		button: InlineFunctionHandleSaveDataToCache,
		data: { [index: string]: any; }
	): Promise<void>;

	async sendMessage(
		button: InlineFunctionHandleSaveDataToCache | InlineFunctionHandleSaveDataToButton,
		data: any
	): Promise<void> {

	}

	constructor(
		private inlineButtonsCallbackManagerStorage:
			ITelegramBotUiFrameworkDataStorage
	) {
		//pass
	}
}

/**
 * Inline button handler
 */
type InlineCallbackHandler = <buttonDataType = string[]>(context: Context, callbackQuery: CallbackQuery, args: buttonDataType) => Promise<void>;

type BaseInlineFunctionHandle = { inline_handler_id: number };
type InlineFunctionHandleSaveDataToButton = BaseInlineFunctionHandle & { save_in: "button" };
type InlineFunctionHandleSaveDataToCache = BaseInlineFunctionHandle & { save_in: "cache" };