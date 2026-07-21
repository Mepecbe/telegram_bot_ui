import assert from "node:assert";
import { Telegram } from "..";
import { InlineFunctionHandle, InlineButtonClosure } from "../inline-types";
import { CallbackQuery, TelegramClient } from "../tg";
import { IBotIdGetter } from "./types";


type BaseInterfaceManagerBuildParams = {
	telegramController: Telegram;
};

abstract class BaseInterfaceManager {
	protected telegramController: Telegram;

	constructor(params: BaseInterfaceManagerBuildParams) {
		this.telegramController = params.telegramController;
	}

	public async clearUserUiInfo(botId: number, telegramId: number): Promise<void> {
		await this.telegramController.clearUsersUiData(botId, [telegramId]);
	}

	public async clearUserFormStack(botId: number, telegramId: number): Promise<void> {
		await this.telegramController.clearUsersFormStack(botId, [telegramId]);
	}

	public disposeQueryMessage(botId: number, query: CallbackQuery): void {
		if (!query.message) {
			return;
		}

		this.telegramController.deleteMessage(botId, query.from.id, query.message.message_id);
	}

	public getTelegramController(): Telegram {
		return this.telegramController;
	}

	public async getBotTelegramClient(bot: number | IBotIdGetter): Promise<TelegramClient> {
		const botId = typeof bot == "number" ? bot : await bot.getId();

		if (this.telegramController.botAlreadyAdded(botId)) {
			return this.telegramController.getAssertedRawTelegram(botId);
		}

		throw new Error(`Bot ${bot} not found!`);
	}
}


export {
	BaseInterfaceManagerBuildParams,
	BaseInterfaceManager
}