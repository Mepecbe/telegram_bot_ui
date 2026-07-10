import { FinishedFormResult, FormButton, FormEntry, FormEntryNumber, FormEntrySelect, FormEntryString, FormErrorCodes, FormInputError, FormOptions, FormPostHandler, FormResult, FormTypes, FormValidatorResult, UserUiFormCacheRecord } from "../form-types";
import { KeyboardButton, Message } from "../tg";
import { InterfaceMessage, MessageKeyboardTypes } from "../types";
import { ITelegramFormsManagerCache } from "../cache";
import { Context } from "..";
import assert from "node:assert";
import { Event } from "../events-listener";

/**
 * Обработчик запроса "текста ошибки" для выдачи пользователю при ошибке ввода, например ошибке выхода за пределы установленных рамок(например длина строки, или число больше/меньше диапазона)
 * Обработчик на входе принимает данные(например строку или число) и возвращает текст ошибки
 */
export type FormRangeErrorHandler<T> = (input: T, errorType: ErrorType) => string | Promise<string>;
export type FormRangeErrorHandlerInfo = { handler_id: string };

export type FormPostHandlerInfo = { handler_id: string };

export type FormCustomTypeValidator = (
	context: Context,
	msg: Message,
	customUserData?: any,
) => FormValidatorResult<any> | Promise<FormValidatorResult<any>>;
export type FormCustomTypeValidatorHandlerInfo = { handler_id: string };

export enum ErrorType {
	MaxRange = 0,
	MinRange = 1,
	InvalidType = 2,
	Unknown = 3,
}

/**
 * Регистратор различных обработчиков для форм ввода данных
 */
export class FormHandlersManager {
	public redisCache: ITelegramFormsManagerCache;

	private stringErrorHandlers = new Map<string, FormRangeErrorHandler<string>>();
	private numberErrorHandlers = new Map<string, FormRangeErrorHandler<number>>();
	private inputTypeErrorHandlers = new Map<string, FormRangeErrorHandler<any>>();
	private postHandlers = new Map<string, FormPostHandler<any>>();
	private formCustomTypesValidators = new Map<string, FormCustomTypeValidator>();


	dropHandlersStartBy(startStr: string): void {
		for (const entry of this.stringErrorHandlers) {
			if (entry[0].startsWith(startStr)) {
				this.stringErrorHandlers.delete(entry[0]);
			}
		}

		for (const entry of this.numberErrorHandlers) {
			if (entry[0].startsWith(startStr)) {
				this.numberErrorHandlers.delete(entry[0]);
			}
		}

		for (const entry of this.inputTypeErrorHandlers) {
			if (entry[0].startsWith(startStr)) {
				this.inputTypeErrorHandlers.delete(entry[0]);
			}
		}

		for (const entry of this.postHandlers) {
			if (entry[0].startsWith(startStr)) {
				this.postHandlers.delete(entry[0]);
			}
		}

		for (const entry of this.formCustomTypesValidators) {
			if (entry[0].startsWith(startStr)) {
				this.formCustomTypesValidators.delete(entry[0]);
			}
		}
	}

	registrationFormCustomValidator(
		handler_unique_id: string,
		handler: FormCustomTypeValidator,
	): FormCustomTypeValidatorHandlerInfo {
		if (this.formCustomTypesValidators.get(handler_unique_id) != undefined) {
			//throw new Error(`[FormHandlersManager] Registration error handler error! Handler by id ${handler_unique_id} already exists!`);
			console.warn(
				`[FormHandlersManager] Registration form custom validator error! Handler by id ${handler_unique_id} already exists!`,
			);
			return {
				handler_id: handler_unique_id,
			};
		}

		this.formCustomTypesValidators.set(handler_unique_id, handler);

		return {
			handler_id: handler_unique_id,
		};
	}

	callFormCustomValidator(
		context: Context,
		handlerInfo: FormCustomTypeValidatorHandlerInfo,
		msg: Message,
		customUserData?: any,
	): FormValidatorResult<any> | Promise<FormValidatorResult<any>> {
		const handler = this.formCustomTypesValidators.get(handlerInfo.handler_id);

		if (!handler) {
			throw new Error(`Handler by id ${handlerInfo.handler_id} not found!`);
		}

		return handler(context, msg, customUserData);
	}

	registrationPostHandlerErrorHandler<T>(
		handler_unique_id: string,
		handler: FormPostHandler<T>,
	): FormRangeErrorHandlerInfo {
		if (this.postHandlers.get(handler_unique_id) != undefined) {
			throw new Error(
				`[FormHandlersManager] Registration post handler error! Handler by id ${handler_unique_id} already exists!`,
			);
		}

		this.postHandlers.set(handler_unique_id, handler);

		return {
			handler_id: handler_unique_id,
		};
	}

	callPostHandler<T>(
		handlerInfo: FormPostHandlerInfo,
		formResult: FormResult,
		input: T,
		userId: number,
	): boolean | Promise<boolean> {
		const handler = this.postHandlers.get(handlerInfo.handler_id);

		if (!handler) {
			throw new Error(`Form post handler by id ${handlerInfo.handler_id} not found!`);
		}

		return handler(formResult, input, userId);
	}

	/**
	 * Зарегистрировать обработчик ошибки ввода строки
	 * @param handler_unique_id
	 * @param handler
	 * @returns
	 */
	registrationStringErrorHandler(
		handler_unique_id: string,
		handler: FormRangeErrorHandler<string>,
	): FormRangeErrorHandlerInfo {
		if (this.stringErrorHandlers.get(handler_unique_id) != undefined) {
			throw new Error(
				`[FormHandlersManager] Registration error handler error! Handler by id ${handler_unique_id} already exists!`,
			);
		}

		this.stringErrorHandlers.set(handler_unique_id, handler);

		return {
			handler_id: handler_unique_id,
		};
	}

	/**
	 * Зарегистрировать обработчик ошибки ввода числа
	 * @param handler_unique_id
	 * @param handler
	 * @returns
	 */
	registrationNumberErrorHandler(
		handler_unique_id: string,
		handler: FormRangeErrorHandler<number>,
	): FormRangeErrorHandlerInfo {
		if (this.stringErrorHandlers.get(handler_unique_id) != undefined) {
			throw new Error(
				`[FormHandlersManager] Registration error handler error! Handler by id ${handler_unique_id} already exists!`,
			);
		}

		this.numberErrorHandlers.set(handler_unique_id, handler);

		return {
			handler_id: handler_unique_id,
		};
	}

	/**
	 * Зарегистрировать обработчик ошибки введённого типа
	 */
	registrationInputTypeErrorHandler<T>(
		handler_unique_id: string,
		handler: FormRangeErrorHandler<T>,
	): FormRangeErrorHandlerInfo {
		if (this.inputTypeErrorHandlers.get(handler_unique_id) != undefined) {
			throw new Error(
				`[FormHandlersManager] Registration error handler error! Handler by id ${handler_unique_id} already exists!`,
			);
		}

		this.inputTypeErrorHandlers.set(handler_unique_id, handler);

		return {
			handler_id: handler_unique_id,
		};
	}

	callErrorHandler<T>(
		handler: FormRangeErrorHandlerInfo,
		input: T,
		errorType = ErrorType.Unknown,
	): string | Promise<string> {
		if (errorType == ErrorType.InvalidType) {
			const handlerFunction = this.inputTypeErrorHandlers.get(handler.handler_id);

			if (handlerFunction == undefined) {
				throw new Error(
					`[FormHandlersManager] handler for '${handler.handler_id}' not found!`,
				);
			}

			return handlerFunction(input, errorType);
		}

		switch (typeof input) {
			case "string": {
				const handlerFunction = this.stringErrorHandlers.get(handler.handler_id);

				if (handlerFunction == undefined) {
					throw new Error(
						`[FormHandlersManager] handler for '${handler.handler_id}' not found!`,
					);
				}

				return handlerFunction(input, errorType);
			}

			case "number": {
				const handlerFunction = this.numberErrorHandlers.get(handler.handler_id);

				if (handlerFunction == undefined) {
					throw new Error(
						`[FormHandlersManager] handler for '${handler.handler_id}' not found!`,
					);
				}

				return handlerFunction(input, errorType);
			}

			default: {
				throw new Error(
					`[FormHandlersManager] handler for type '${typeof input}' not found!`,
				);
			}
		}
	}





	public finished = new Event<FinishedFormResult>();
	public formUpdated = new Event();

	public async createForm(
		botId: number,
		userId: number,

		formId: string,
		questions: FormEntry[],
		options: FormOptions = {},
		customUserData?: any
	): Promise<UserUiFormCacheRecord> {
		//console.log(`[CREATE FORM] options ->`, options);

		const data: UserUiFormCacheRecord = {
			formId:
				formId,
			questions:
				questions,
			offset:
				0,
			is_holding:
				false,
			customUserData:
				customUserData,

			back_btn:
				options.back_btn ?? "◀️ Назад",
			cancel_btn:
				options.cancel_btn ?? "❌ Отмена",
			default_btn:
				options.default_btn ?? "🔶 Пропустить",
			result:
				{},
			is_branch:
				options.is_branch ?? false,
			branch_name:
				options.branch_name ?? null,
		}

		//console.log(`[CREATE FORM] data ->`, data);

		await this.redisCache.appendForm(
			botId,
			userId,
			data
		);

		return data;
	}

	/**
	 * Обработчик события сообщения пользователя в форме
	 * @param msg 
	 * @param formInfo 
	 * @returns 
	 */
	public async messageHandler(
		context: Context,
		userId: number,

		msg: Message,
		formInfo: UserUiFormCacheRecord,
	): Promise<InterfaceMessage | null> {
		let input: string | number = "";

		if (msg.text) {
			input = msg.text;
		}

		if ((formInfo.is_branch || formInfo.offset) && input === formInfo.back_btn && formInfo.back_btn) {
			// Обработчик кнопки назад
			if (formInfo.offset === 0) {
				//Мы уже достигли 1-го этапа, значит отключаем форму
				this.finished.emit({
					user_id:
						userId,
					context:
						context,
					form_id:
						formInfo.formId,
					customUserData:
						formInfo.customUserData,
					result: {
						is_success: false,
						error: {
							code: FormErrorCodes.Rollbacked,
						},
					},
				});

				return null;
			}

			await this.redisCache.setFormOffset(
				userId,
				context.client.getId(),
				formInfo.formId,
				formInfo.offset - 1
			);

			return await this.getCurrentQuestion(context, userId, formInfo.formId);
		}

		if (formInfo.cancel_btn && input === formInfo.cancel_btn) {
			this.redisCache.popForm(userId, context.client.getId());

			this.finished.emit({
				context:
					context,
				user_id:
					userId,
				form_id: formInfo.formId,
				customUserData: formInfo.customUserData,
				result: {
					is_success: false,
					error: {
						code: FormErrorCodes.Aborted,
						message: "❌ Отменено",
					},
				},
			});

			return null;
		}

		const formEntry = await this.getCurrentFormEntry(userId, context.client.getId(), formInfo.formId);

		if (formEntry == undefined) {
			throw new Error(`Новый шаг(${formInfo.offset}) формы не был найден!`);
		}

		if (formEntry.default && formInfo.default_btn && input === formInfo.default_btn) {
			input = formEntry.default;
		} else {
			const validationResult = await this.validateFormEntryInput(
				context,
				formInfo,
				msg,
				formEntry
			);

			if (formInfo.is_holding) {
				return null;
			}

			if (validationResult.error) {
				if (typeof (validationResult.error) === "string") {
					return {
						text:
							validationResult.error
					}
				} else {
					return {
						text:
							validationResult.error.text,
						keyboard: {
							type: MessageKeyboardTypes.Inline,
							buttons: validationResult.error.inline_keyboard.buttons,
							layout: validationResult.error.inline_keyboard.layout
						}
					}
				}
			}

			input = validationResult.data;
		}

		formInfo.result[formEntry.label] = input;
		await this.setResult(userId, context.client.getId(), formInfo.formId, formEntry.label, input);
		await this.redisCache.setFormOffset(
			userId,
			context.client.getId(),
			formInfo.formId,
			formInfo.offset + 1
		);

		if (formEntry.postHandler) {
			const isNextProceedAllowed: boolean = await this.callPostHandler(
				formEntry.postHandler,
				formInfo.result,
				input,
				msg.chat.id,
			);

			if (formInfo.is_holding) {
				await this.redisCache.setFormOffset(
					userId,
					context.client.getId(),
					formInfo.formId,
					formInfo.offset - 1
				);

				return null;
			}

			if (!isNextProceedAllowed) {
				await this.redisCache.setFormOffset(
					userId,
					context.client.getId(),
					formInfo.formId,
					formInfo.offset + 1
				);
			}
		}

		if ((formInfo.offset + 1) >= formInfo.questions.length) {
			// Если это последний элемент формы
			this.redisCache.popForm(userId, context.client.getId());

			this.finished.emit({
				context:
					context,
				user_id:
					userId,
				form_id:
					formInfo.formId,
				customUserData:
					formInfo.customUserData,
				result: {
					is_success:
						true,
					data:
						formInfo.result
				}
			});

			return null;
		}

		return this.getCurrentQuestion(context, userId, formInfo.formId);
	}

	/**
	 * Записать результат в форму
	 */
	public async overrideResult(
		userId: number,
		botId: number,
		
		formId: string,
		newResult: FormResult
	): Promise<void> {
		await this.redisCache.setFormResult(
			userId,
			botId,
			formId,
			newResult
		);
	}

	/**
	 * Принудительно с успехом завершить форму
	 */
	public async forceFinishForm(
		userId: number,
		context: Context,
		
		formId: string,
	): Promise<void> {
		const form = await this.redisCache.popForm(userId, context.client.getId());

		if (!form) {
			return;
		}

		this.finished.emit({
			context:
				context,
			user_id:
				userId,
			form_id:
				formId,
			customUserData:
				form.customUserData,
			result: {
				is_success:
					true,
				data:
					form.result
			}
		});
	}

	public async setResultFieldValue(
		userId: number,
		botId: number,
		
		formId: string,

		field: string,
		value: string
	): Promise<void> {
		const currentResult = await this.redisCache.getFormResult(
			userId,
			botId,
			formId
		);

		if (currentResult == null) {
			return;
		}

		currentResult[field] = value;

		await this.redisCache.setFormResult(
			userId,
			botId,
			formId,
			currentResult
		);
	}

	public async start(
		context: Context,
		userId: number,
		
		form: UserUiFormCacheRecord
	): Promise<InterfaceMessage | null> {
		return await this.getCurrentQuestion(context, userId, form.formId);
	}

	public async markAsBranch(
		userId: number,
		botId: number,
		
		formId: string
	): Promise<void> {
		await this.redisCache.setFormBranchValueResult(
			userId,
			botId,
			formId,
			true
		);
	}

	public async setHolding(
		userId: number,
		botId: number,
		
		formId: string,
		isEnabled: boolean
	): Promise<void> {
		await this.redisCache.setFormHoldingValueResult(
			userId,
			botId,
			formId,
			isEnabled
		);
	}

	/**
	 * Отправить пользователю текущий этап формы
	 * @returns
	 */
	private async getCurrentQuestion(
		context: Context,
		userId: number,
		
		formId: string
	): Promise<InterfaceMessage | null> {
		const form = await this.redisCache.getUserFormById(userId, context.client.getId(), formId);

		if (!form) {
			return null;
		}

		const formEntry = await this.getCurrentFormEntry(userId, context.client.getId(), formId);

		if (!formEntry) {
			return null;
		}

		let question: string | null = null;

		if (formEntry.preHandler) {
			const isProceedAllowed: boolean = await formEntry.preHandler(
				await this.getResult(userId, context.client.getId(), formId)
			);

			if (form.is_holding) {
				return null;
			}

			if (!isProceedAllowed) {
				await this.redisCache.setFormOffset(userId, context.client.getId(), formId, form.offset + 1);

				if ((form.offset + 1) === form.questions.length) {
					this.redisCache.popForm(userId, context.client.getId());

					this.finished.emit({
						context:
							context,
						user_id:
							userId,
						form_id:
							form.formId,
						customUserData:
							form.customUserData,
						result: {
							is_success:
								true,
							data:
								form.result
						}
					});

					return null;
				}

				return await this.getCurrentQuestion(context, userId, formId);
			}
		}

		/*if (typeof formEntry.q === "function") {
			 question = await formEntry.q(this.getResult(), userId);
		}*/

		if (typeof formEntry.q === "string") {
			question = formEntry.q;
		}

		assert(question);

		const buttons: FormButton[] = Object.assign(<FormButton[]>[], formEntry.buttons);

		if (formEntry.default && form.default_btn) {
			buttons.push(form.default_btn);
		}

		if ((form.is_branch || form.offset) && form.back_btn) {
			buttons.push(form.back_btn);
		}

		if (form.cancel_btn) {
			buttons.push(form.cancel_btn);
		}

		const messageButtons: KeyboardButton[] = buttons.map((item, i) => {
			if (typeof item === "string") {
				return { text: item };
			}

			return {
				text: item.text,
				request_user: item.request_user
					? {
						request_id: i,
						user_is_bot: false,
						request_username: true,
					}
					: undefined,
			};
		});

		return {
			text: question,
			keyboard: {
				type: MessageKeyboardTypes.Reply,
				buttons: messageButtons,
				layout: formEntry.layout,
			},
		};
	}

	private async getResultForBranch(
		userId: number,
		botId: number,
		
		formId: string,
		branchName: string
	): Promise<string | number | FormResult | undefined> {
		const form = await this.redisCache.getUserFormById(userId, botId, formId);
		return form ? form.result[branchName] : undefined;
	}

	private async setResult(
		userId: number,
		botId: number,
		
		formId: string,
		label: string,
		value: string | number
	): Promise<void> {
		const form = await this.redisCache.getUserFormById(userId, botId, formId);

		if (!form) {
			return;
		}

		if (form.branch_name) {
			if (await this.getResultForBranch(userId, botId, formId, form.branch_name) === undefined) {
				form.result[form.branch_name] = {};

				await this.redisCache.setFormResult(
					userId,
					botId,
					formId,
					form.result
				);
			}

			const object = form.result[form.branch_name];
			assert(typeof object == "object");

			object[label] = value;

			await this.redisCache.setFormResult(
				userId,
				botId,
				formId,
				form.result
			);
		} else {
			form.result[label] = value;

			await this.redisCache.setFormResult(
				userId,
				botId,
				formId,
				form.result
			);
		}
	}

	public async getResult(
		userId: number,
		botId: number,
		
		formId: string
	): Promise<FormResult> {
		const form = await this.redisCache.getUserFormById(userId, botId, formId);

		if (!form) {
			return {};
		}

		return form.result;
	}

	/**
	 * Запросить информацию о текущем шаге формы
	 * @returns
	 */
	private async getCurrentFormEntry(
		userId: number,
		botId: number,
		formId: string,
		cachePrefix?: string
	): Promise<FormEntry | undefined> {
		const form = await this.redisCache.getUserFormById(userId, botId, formId);

		if (form) {
			return form.questions[form.offset];
		}

		return undefined;
	}

	private getFormInputError<T>(
		formInputError: FormInputError<T>,
		val: T,
	): Promise<string> | string {
		if (typeof formInputError === "function") {
			return formInputError(val);
		}

		return formInputError;
	}

	private async validateFormEntryNumber(
		input: number,
		formEntry: FormEntryNumber,
	): Promise<FormValidatorResult<number>> {
		let err: string | null = null;

		if (isNaN(input)) {
			if (!formEntry.type_err) {
				err = "Введите число!";
			} else {
				err = await this.callErrorHandler(
					formEntry.type_err,
					input,
					ErrorType.InvalidType,
				);
			}

			return { error: err };
		}

		if (input < formEntry.range[0]) {
			if (!formEntry.range_err_min) {
				err = `Введите число не меньше, чем ${formEntry.range[0]}`;
			} else {
				err = await this.callErrorHandler(
					formEntry.range_err_min,
					input,
					ErrorType.MinRange,
				);
			}
		}

		if (input > formEntry.range[1]) {
			if (!formEntry.range_err_max) {
				err = `Введите число не больше, чем ${formEntry.range[1]}`;
			} else {
				err = await this.callErrorHandler(
					formEntry.range_err_max,
					input,
					ErrorType.MaxRange,
				);
			}
		}

		if (err) {
			return { error: err };
		}

		return { data: input };
	}

	private async validateFormEntryString(
		input: string,
		formEntry: FormEntryString,
	): Promise<FormValidatorResult<string>> {
		let err: string | null = null;

		if (input.length < formEntry.range[0]) {
			if (!formEntry.range_err_min) {
				err = "Количество символов должно быть не меньше " + formEntry.range[0];
			} else {
				err = await this.callErrorHandler(
					formEntry.range_err_min,
					input,
					ErrorType.MinRange,
				);
			}
		}

		if (input.length > formEntry.range[1]) {
			if (!formEntry.range_err_min) {
				err = "Количество символов должно быть не больше " + formEntry.range[1];
			} else {
				err = await this.callErrorHandler(
					formEntry.range_err_min,
					input,
					ErrorType.MaxRange,
				);
			}
		}

		if (err) {
			return { error: err };
		}

		return { data: input };
	}

	private async validateFormEntrySelect(
		input: string,
		formEntry: FormEntrySelect,
	): Promise<FormValidatorResult<string>> {
		let err: string | null = null;

		if (!formEntry.buttons.includes(input)) {
			if (!formEntry.err) {
				formEntry.err = "Используйте меню!";
			}

			err = await this.getFormInputError<string>(formEntry.err, input);
		}

		if (err) {
			return { error: err };
		}

		return { data: input };
	}

	private validateFormEntryInput(
		context: Context,
		form: UserUiFormCacheRecord,

		msg: Message,
		formEntry: FormEntry,
	): Promise<FormValidatorResult<any>> | FormValidatorResult<any> {
		let inputNumber = NaN;

		switch (formEntry.type) {
			case FormTypes.Float:
				assert(msg.text);
				inputNumber = parseFloat(msg.text);

				return this.validateFormEntryNumber(inputNumber, formEntry);

			case FormTypes.Number:
				assert(msg.text);
				inputNumber = parseInt(msg.text, 10);

				return this.validateFormEntryNumber(inputNumber, formEntry);

			case FormTypes.String:
				assert(msg.text);
				return this.validateFormEntryString(msg.text, formEntry);

			case FormTypes.Select:
				assert(msg.text);
				return this.validateFormEntrySelect(msg.text, formEntry);

			case FormTypes.Custom:
				if (!formEntry.validator) {
					return { data: msg.text };
				}

				return this.callFormCustomValidator(
					context,
					formEntry.validator,
					msg,
					form.customUserData
				);
		}
	}

	constructor(
		redisCache: ITelegramFormsManagerCache
	) {
		this.redisCache = redisCache;
	}
}
