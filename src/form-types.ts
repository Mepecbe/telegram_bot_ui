import {
	FormCustomTypeValidatorHandlerInfo,
	FormPostHandlerInfo,
	FormRangeErrorHandlerInfo,
} from "./components/form-handler-manager";
import { Layout } from "./types";
import { Context, InlineButton, InlineButtonClosure, InlineButtonHandler, InlineFunctionHandle } from ".";
import { SafeResult } from "@mepecbe/safe-result";

export const enum FormTypes {
	String,
	Number,
	Float,
	Select,
	Custom,
}

export type FormButton = string | { request_user?: boolean; text: string };

export type FormPostHandler<T> = (
	formResult: FormResult,
	input: T,
	userId: number,
) => boolean | Promise<boolean>;

export type FormPreHandler = (formResult: FormResult) => boolean | Promise<boolean>;
export type FormInputError<T> = ((input: T) => string | Promise<string>) | string;

type FormQuestionData = string | null;

type FormEntryBase = {
	label: string;
	q:
          /*| ((
                 formResult: FormResult,
                 user_id: number,
            ) => FormQuestionData | Promise<FormQuestionData>)
          | */FormQuestionData;
	layout?: Layout;
	buttons?: FormButton[];
	preHandler?: FormPreHandler;
};

export type FormEntryString = FormEntryBase & {
	default?: string;
	type: FormTypes.String;
	range: [number, number];
	range_err_min?: FormRangeErrorHandlerInfo;
	range_err_max?: FormRangeErrorHandlerInfo;
	postHandler?: FormPostHandlerInfo;
};

export type FormEntryNumber = FormEntryBase & {
	default?: number;
	type: FormTypes.Number | FormTypes.Float;
	range: [number, number];
	range_err_min?: FormRangeErrorHandlerInfo;
	range_err_max?: FormRangeErrorHandlerInfo;
	type_err?: FormRangeErrorHandlerInfo;
	postHandler?: FormPostHandlerInfo;
};

export type FormEntrySelect = FormEntryBase & {
	default?: string;
	type: FormTypes.Select;
	buttons: FormButton[];
	err?: FormInputError<string>;
	postHandler?: FormPostHandlerInfo;
};

export type FormEntryCustom = FormEntryBase & {
	default?: string | number;
	type: FormTypes.Custom;
	postHandler?: FormPostHandlerInfo;
	validator?: FormCustomTypeValidatorHandlerInfo;
	buttons?: FormButton[];
};

export type FormEntry = FormEntryString | FormEntryNumber | FormEntrySelect | FormEntryCustom;

export type FormPromise = (formResult: SafeResult<FormResult>) => any;

export type FormResult = {
	[index: string]: string | number | FormResult;
};

export const enum FormErrorCodes {
	SendingMessageError,
	Rollbacked,
	Aborted,
	Timedout,
	UnknownError,
}

export type FormValidatorResult<T> = {
	data?: T;
	error?: string | { text: string; inline_keyboard: { buttons: InlineButton[]; layout: Layout; } };
};

export type FormCustomButton = string | null;

export type FormOptions = {
	back_btn?: FormCustomButton;
	cancel_btn?: FormCustomButton;
	default_btn?: FormCustomButton;
	is_branch?: boolean;
	branch_name?: string;
};

export type FinishedFormResult = {
	context: Context;
	user_id: number;

	form_id: string;
	customUserData?: any;
	result: SafeResult<FormResult>;
};


/**
 * Запись с информацией о форме
 */
export type UserUiFormCacheRecord = {
	back_btn: FormCustomButton | undefined;
	cancel_btn: FormCustomButton | undefined;
	default_btn: FormCustomButton | undefined;

	questions: FormEntry[];

	offset: number;
	result: FormResult;

	is_holding: boolean;
	is_branch: boolean;

	branch_name: string | null;

	customUserData?: any;
	formId: string;
}