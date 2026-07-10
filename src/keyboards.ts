import assert from "node:assert";
import { FormEntry } from "./form-types";
import { DELIMETER } from "./inline-manager";
import {
	InlineButton,
	InlineButtonClosure,
	InlineMenuLabeled,
	isInlineHandle,
} from "./inline-types";
import { Button, MenuData } from "./menu-types";
import {
	InlineKeyboardButton,
	InlineKeyboardMarkup,
	KeyboardButton,
	ReplyKeyboardMarkup,
} from "./tg";
import { Layout } from "./types";

export function getTelegramButton(btn: Button): KeyboardButton {
	return {
		text: btn.text,
		request_contact: btn.requestContact,
		request_location: btn.requestLocation,
		request_chat: btn.request_chat,
		request_user: btn.request_user,
		web_app: btn.web_app,
	};
}

export function getKeyboardFromMenu(menu: MenuData): ReplyKeyboardMarkup {
	const keyboard: KeyboardButton[][] = [];
	const layout = menu.layout;

	if (!layout) {
		for (const btn of menu.buttons) {
			const telegramButton = getTelegramButton(btn);
			keyboard.push([telegramButton]);
		}
	}

	if (Array.isArray(layout)) {
		let c = 0;

		for (const layoutEntry of layout) {
			keyboard.push([]);

			for (let j = 0; j < layoutEntry; j++) {
				const telegramButton = getTelegramButton(menu.buttons[c]);

				keyboard[keyboard.length - 1].push(telegramButton);
				c++;
			}
		}
	}

	if (typeof layout === "number") {
		let c = 0;

		for (const btn of menu.buttons) {
			if (c === 0) {
				keyboard.push([]);
			}

			const telegramButton = getTelegramButton(btn);

			keyboard[keyboard.length - 1].push(telegramButton);
			c++;

			if (c === layout) {
				c = 0;
			}
		}
	}

	return {
		keyboard,
		resize_keyboard: true,
	};
}

export function getKeyboardFromFormEntry(formEntry: FormEntry): ReplyKeyboardMarkup {
	const menu: MenuData = {
		message: "",
		buttons: [],
	};

	if (!formEntry.buttons) {
		return getKeyboardFromMenu(menu);
	}

	if (formEntry.layout) {
		menu.layout = formEntry.layout;
	}

	for (const btn of formEntry.buttons) {
		if (typeof btn === "string") {
			menu.buttons.push({
				text: btn,
				handler: { handler_id: "not" },
			});
		} else {
			menu.buttons.push({
				text: btn.text,
				handler: { handler_id: "not" },
				request_user: btn.request_user
					? {
						request_id: formEntry.buttons.indexOf(btn),
						user_is_bot: false,
					}
					: undefined,
			});
		}
	}

	return getKeyboardFromMenu(menu);
}

export function getKeyboadFromStrings(
	buttons: KeyboardButton[] = [],
	layout: Layout = null,
): ReplyKeyboardMarkup {
	const menu: MenuData = {
		message: "",
		buttons: [],
		layout,
	};

	for (const btn of buttons) {
		menu.buttons.push({
			text: btn.text,
			handler: { handler_id: "not" },
			requestContact: btn.request_contact,
			requestLocation: btn.request_location,
			request_chat: btn.request_chat,
			request_user: btn.request_user,
			web_app: btn.web_app,
		});
	}

	return getKeyboardFromMenu(menu);
}

function getCallbackQueryData(
	btn: InlineButton | InlineButtonClosure,
	index: number,
	label?: string,
): string | undefined {
	if (btn.url) {
		return;
	}

	const payload: string[] = [];

	if (typeof btn.handler === "string") {
		payload.push(btn.handler);
	}

	if (typeof btn.handler === "object") {
		if (isInlineHandle(btn.handler)) {
			throw new Error(
				`Raw inline handle detected in the keyboard crafter -> ${JSON.stringify(btn)}`,
			);
		}

		assert(!btn.arguments);
		assert(label);

		payload.push(btn.handler.label);
	}

	if (typeof btn.handler === "function") {
		assert(label);
		payload.push(label);
		payload.push(index + "");
	}

	if (btn.arguments) {
		for (const arg of btn.arguments) {
			payload.push(arg + "");
		}
	}

	return payload.join(DELIMETER);
}

export function getInlineKeyboardButton(
	btn: InlineButton,
	index: number,
	defaultLabel?: string,
): InlineKeyboardButton {
	let label;

	if (btn.handler) {
		const inlineMenuLabeled = <InlineMenuLabeled>btn.handler;

		if (inlineMenuLabeled.label) {
			label = inlineMenuLabeled.label;
		}
	}

	if (!label && defaultLabel) {
		label = defaultLabel;
	}

	return {
		text: btn.text,
		url: btn.url,
		web_app: btn.web_app,
		login_url: btn.login_url,
		callback_data: getCallbackQueryData(btn, index, label),
	};
}

export function getInlineKeyboard(
	buttons: InlineButton[],
	layout?: Layout,
	label?: string,
): InlineKeyboardMarkup {
	const keyboard: InlineKeyboardButton[][] = [];

	if (!layout) {
		for (let i = 0; i < buttons.length; i++) {
			const btn = getInlineKeyboardButton(buttons[i], i, label);

			keyboard.push([btn]);
		}
	}

	if (Array.isArray(layout)) {
		let c = 0;

		for (const layoutEntry of layout) {
			keyboard.push([]);

			for (let j = 0; j < layoutEntry; j++) {
				const btn = getInlineKeyboardButton(buttons[c], c, label);

				keyboard[keyboard.length - 1].push(btn);
				c++;
			}
		}
	}

	if (typeof layout === "number") {
		let c = 0;

		for (let i = 0; i < buttons.length; i++) {
			if (c === 0) {
				keyboard.push([]);
			}

			const btn = getInlineKeyboardButton(buttons[i], i, label);

			keyboard[keyboard.length - 1].push(btn);
			c++;

			if (c === layout) {
				c = 0;
			}
		}
	}

	return {
		inline_keyboard: keyboard,
	};
}
