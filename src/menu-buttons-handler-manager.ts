import { Context } from ".";
import { Message } from "./tg";

export type MenuButtonHandler = (context: Context, message: Message) => Promise<any> | any;
export type MenuButtonHandlerInfo = { handler_id: string };

export class MenuButtonsHandlerManager {
	/**
	 * Button text - handler id
	 */
	private handlersIdByButtonText = new Map<string, string>();

	/**
	 * Handler id - handler function
	 */
	private handlers = new Map<string, MenuButtonHandler>();

	dropHandlersStartBy(startStr: string): void {
		for (const entry of this.handlers) {
			if (entry[0].startsWith(startStr)) {
				this.handlers.delete(entry[0]);
			}
		}
	}

	/*
	 * Registration menu button handler
	 * @param buttonText Text of menu button
	 * @param handler_info 
	 * @returns 
	 */
	registrationHandler(
		buttonText: string | string[],
		handler_info: {
			button_handler_unique_id: string;
			handler: MenuButtonHandler;
		},
	): MenuButtonHandlerInfo {
		if (this.handlers.get(handler_info.button_handler_unique_id) != undefined) {

			return {
				handler_id: handler_info.button_handler_unique_id,
			};
		}

		if (Array.isArray(buttonText)) {
			for (const t of buttonText) {
				this.handlersIdByButtonText.set(t, handler_info.button_handler_unique_id);
			}
		} else {
			this.handlersIdByButtonText.set(buttonText, handler_info.button_handler_unique_id);
		}

		this.handlers.set(handler_info.button_handler_unique_id, handler_info.handler);

		return {
			handler_id: handler_info.button_handler_unique_id,
		};
	}

	processHandlerByButtonText(
		context: Context,
		buttonText: string,
		msg: Message,
	): "process_ok" | "handler_not_found" {
		const handlerId = this.handlersIdByButtonText.get(buttonText);

		if (handlerId) {
			const handlerFunction = this.handlers.get(handlerId);

			if (handlerFunction != undefined) {
				handlerFunction(context, msg);
				return "process_ok";
			}
		}

		return "handler_not_found";
	}

	processHandler(
		context: Context,
		handler: MenuButtonHandlerInfo,
		msg: Message,
	): "process_ok" | "handler_not_found" {
		const handlerFunction = this.handlers.get(handler.handler_id);

		if (handlerFunction != undefined) {
			handlerFunction(context, msg);
			return "process_ok";
		}

		return "handler_not_found";
	}

	constructor() { }
}
