import { Context } from "..";
import { MenuButtonsHandlerManager } from "../menu-buttons-handler-manager";
import { Button, MenuData } from "../menu-types";
import { KeyboardButton, Message } from "../tg";
import { InterfaceMessage, MessageKeyboardTypes } from "../types";

export class TelegramMenuHandlerManager {
	private menuButtonsHandlerManager: MenuButtonsHandlerManager;

	messageHandler(
		context: Context,
		telegramId: number,

		menu: MenuData,
		telegramMessage: Message
	): Promise<InterfaceMessage> | InterfaceMessage | null {
		let button: Button | null = null;

		for (const btn of menu.buttons) {
			if (btn.text === telegramMessage.text) {
				button = btn;
				break;
			}
		}

		if (!button) {
			if (menu.default) {
				this.menuButtonsHandlerManager.processHandler(context, menu.default, telegramMessage);

				return null;
			}

			return this.start(
				context.client.getId(),
				telegramId,
				menu
			);
		} else {
			this.menuButtonsHandlerManager.processHandler(context, button.handler, telegramMessage);
			return null;
		}
	}

	public async start(
		botId: number,
		telegramId: number,

		menu: MenuData
	): Promise<InterfaceMessage> {
		const buttons: KeyboardButton[] = [];

		for (const btn of menu.buttons) {
			buttons.push({
				text: btn.text,
				request_contact: btn.requestContact,
				request_location: btn.requestLocation,
				request_chat: btn.request_chat,
				request_user: btn.request_user,
				web_app: btn.web_app,
			});
		}

		const message = menu.message;
		let response: string | undefined | null = null;

		{
			response = message;
		}

		return {
			text: response,
			attachment: menu.attachment,
			keyboard: {
				type: MessageKeyboardTypes.Reply,
				buttons,
				layout: menu.layout,
			},
			options: {
				disable_web_page_preview: true,
				parse_mode: "HTML",
			},

		}
	}

	constructor(
		menuButtonsHandlerManager: MenuButtonsHandlerManager
	) {
		this.menuButtonsHandlerManager = menuButtonsHandlerManager;
	}
}