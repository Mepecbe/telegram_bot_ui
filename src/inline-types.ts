import { Context } from ".";
import { CallbackQuery, FormDataFile, LoginUrl, WebApp } from "./tg";
import { Layout } from "./types";

export type InlineButtonArgument = string;

export type InlineButtonHandler = (
	context: Context,
	msg: CallbackQuery,
	args: InlineButtonArgument[],
	dataFromCache: string[],
) => any;

export type InlineTableEntry = InlineButtonHandler | InlineMenuLabeled;

export type InlineMenuHandle = {
	inline_menu_handle: number;
};

export type InlineFunctionHandle = {
	inline_function_handle: number;
};

export type InlineHandle = InlineMenuHandle | InlineFunctionHandle;

type InlineButtonBase = {
	text: string;
	url?: string;
	web_app?: WebApp;
	login_url?: LoginUrl;
	arguments?: InlineButtonArgument[];
};

export type InlineButton = InlineButtonBase & {
	handler?: InlineButtonHandler | string | InlineMenuLabeled | InlineHandle;
};

export type InlineButtonClosure = InlineButtonBase & {
	handler?: InlineHandle;
};

type InlineMenuBase = {
	message?: string;
	photo?: string | FormDataFile;
	video?: string;
	document?: string;
	layout?: Layout;

	/**
	 * True, если заголовок должен отображаться над медиафайлом сообщения.
	 */
	show_caption_above_media?: boolean;

	/**
	 * True, если медиа необходимо закрыть анимацией спойлера.
	 */
	has_spoiler?: boolean;
};

export type InlineMenuLabeled = InlineMenuBase & {
	label: string;
	buttons: InlineButton[];
};

export type InlineMenuClosure = InlineMenuBase & {
	buttons: InlineButtonClosure[];
};

export type InlineMenu = InlineMenuClosure | InlineMenuLabeled;

export function isInlineMenuHandle(inlineHandle: unknown): inlineHandle is InlineMenuHandle {
	if (!isNaN((inlineHandle as InlineMenuHandle).inline_menu_handle)) {
		return true;
	}

	return false;
}

export function isInlineFunctionHandle(
	inlineHandle: unknown,
): inlineHandle is InlineFunctionHandle {
	if (!isNaN((inlineHandle as InlineFunctionHandle).inline_function_handle)) {
		return true;
	}

	return false;
}

export function isInlineHandle(inlineHandle: unknown): inlineHandle is InlineHandle {
	if (isInlineMenuHandle(inlineHandle)) {
		return true;
	}

	if (isInlineFunctionHandle(inlineHandle)) {
		return true;
	}

	return false;
}
