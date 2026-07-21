import { Telegram } from "..";
import { TelegramResult, Message } from "../tg";
import { BaseInterfaceManager } from "./interface-manager";


type InterfaceMenuBuildParams<T extends BaseInterfaceManager> = {
	interfaceManager: T;
};

abstract class InterfaceMenu<PresentMenuSettings, InterfaceManager extends BaseInterfaceManager> {
	protected interfaceManager: InterfaceManager;
	protected bot: Telegram;

	constructor(params: InterfaceMenuBuildParams<InterfaceManager>) {
		this.interfaceManager = params.interfaceManager;
		this.bot = params.interfaceManager.getTelegramController();
	}

	/**
	 * Present menu to user
	 * @param botId 
	 * @param to 
	 * @param data 
	 * @param fakedText 
	 */
	public abstract present(
		botId: number,
		to: number,
		data: PresentMenuSettings,
		fakedText?: string,
	): Promise<TelegramResult<Message> | null>;
}

export {
	InterfaceMenuBuildParams,
	InterfaceMenu
}