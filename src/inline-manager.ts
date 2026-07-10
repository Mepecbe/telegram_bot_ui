import { ITelegramInlineManagerCache } from "./cache";
import {
	InlineButton,
	InlineButtonClosure,
	InlineButtonHandler,
	InlineFunctionHandle,
	InlineHandle,
	InlineMenuHandle,
	InlineMenuLabeled,
	InlineTableEntry,
	isInlineFunctionHandle,
	isInlineHandle,
	isInlineMenuHandle,
} from "./inline-types";
import { CallbackQuery } from "./tg";
import { Context } from ".";
import assert from "node:assert";

export const DELIMETER = "#";
export const DATA_IN_CACHE_FLAG = "$CACHE";

export class InlineManager {
	private inlineHandlersTable: Record<string, InlineTableEntry> = {};
	private handles: string[] = [];

	constructor(private dataCache?: ITelegramInlineManagerCache) {
		//pass
	}

	public async onCallbackQuery(
		context: Context,
		callbackQuery: CallbackQuery,
	): Promise<InlineMenuLabeled | undefined> {
		const rawArgs = callbackQuery.data;

		if (!rawArgs) {
			return;
		}

		const args = rawArgs.split(DELIMETER);
		let dataFromCache: string[] = [];
		const handlerName = args.shift();

		if (!handlerName) {
			return;
		}

		const handler = this.getHandler(handlerName);

		if (!handler) {
			return;
		}

		if (args[0] == DATA_IN_CACHE_FLAG && args.length == 2 && this.dataCache) {
			dataFromCache = await this.dataCache.getStringData(args[1]);
		}

		if (typeof handler === "function") {
			handler(context, callbackQuery, args, dataFromCache);

			return;
		}

		if (typeof handler === "object") {
			if (args.length === 0) {
				return handler;
			} else {
				const rawButtonIndex = args.shift();

				if (!rawButtonIndex) {
					return;
				}

				const buttonIndex = +rawButtonIndex;

				if (isNaN(buttonIndex)) {
					return;
				}

				const button = <InlineButton | undefined>handler.buttons[buttonIndex];

				if (!button) {
					return;
				}

				const buttonHandler = button.handler;

				if (typeof buttonHandler !== "function") {
					return;
				}

				await buttonHandler(context, callbackQuery, args, dataFromCache);
			}
		}
	}

	private getEntryByRawHandle(handle: number): string | undefined {
		return this.handles[handle];
	}

	public getEntryByHandle(handle: InlineHandle): string | undefined {
		if (isInlineFunctionHandle(handle)) {
			return this.getEntryByRawHandle(handle.inline_function_handle);
		}

		if (isInlineMenuHandle(handle)) {
			return this.getEntryByRawHandle(handle.inline_menu_handle);
		}
	}

	private createRawHandle(entry: string): number {
		const index: number = this.handles.push(entry) - 1;

		return index;
	}

	private createFunctionHandle(entry: string): InlineFunctionHandle {
		return {
			inline_function_handle: this.createRawHandle(entry),
		};
	}

	private createMenuHandle(entry: string): InlineMenuHandle {
		return {
			inline_menu_handle: this.createRawHandle(entry),
		};
	}

	public getHandler(label: string): InlineTableEntry | undefined {
		return this.inlineHandlersTable[label];
	}

	public getHandlerByNumber(num: number): string {
		return this.handles[num];
	}

	public setHandler(entry: InlineMenuLabeled | InlineMenuHandle): InlineMenuHandle {
		let result: InlineMenuHandle | null = null;

		if (isInlineHandle(entry)) {
			const keyResolved = this.getEntryByHandle(entry);

			if (!keyResolved) {
				throw new Error("Invalid inline handle");
			}

			const resolved = this.getHandler(keyResolved);

			if (typeof resolved === "function") {
				throw new Error("This method does not allow to define callbacks");
			}

			assert(resolved);

			result = entry;
			entry = resolved;
		}

		if (entry.label.length === 0) {
			throw new Error("Label can't be empty");
		}

		if (this.getHandler(entry.label)) {
			throw new Error("This label is already busy: " + entry.label);
		}

		for (const btn of entry.buttons) {
			if (typeof btn.handler === "string") {
				if (!this.getHandler(btn.handler)) {
					throw new Error("Menu is not found: " + btn.handler);
				}
			}

			if (typeof btn.handler !== "object") {
				continue;
			} else if (isInlineHandle(btn.handler)) {
				continue;
			}

			this.setHandler(btn.handler);
		}

		this.inlineHandlersTable[entry.label] = entry;

		if (!result) {
			result = this.createMenuHandle(entry.label);
		}

		return result;
	}

	public setCallback(
		label: string,
		callback: InlineButtonHandler | InlineFunctionHandle,
	): InlineFunctionHandle {
		let result: InlineHandle | null = null;

		if (isInlineHandle(callback)) {
			const keyResolved = this.getEntryByHandle(callback);

			if (!keyResolved) {
				throw new Error("Invalid inline handle");
			}

			const resolved = this.getHandler(keyResolved);

			assert(typeof resolved !== "object");
			assert(resolved);

			result = callback;
			callback = resolved;
		}

		if (this.getHandler(label)) {
			throw new Error("This label is already busy: " + label);
		}

		this.inlineHandlersTable[label] = callback;

		if (!result) {
			result = this.createFunctionHandle(label);
		}

		return result;
	}

	public deferenceButtons(buttons: InlineButton[] | InlineButtonClosure[]): void {
		for (const btn of buttons) {
			if (typeof btn.handler !== "object" || !isInlineHandle(btn.handler)) {
				continue;
			}

			const resolved = this.getEntryByHandle(btn.handler);

			if (!resolved) {
				throw new Error("Invalid inline handle");
			}

			btn.handler = resolved;
		}
	}
}
