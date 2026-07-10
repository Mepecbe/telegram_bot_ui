import { Message, ParseModes } from "./tg";
import { CommonMessageOptions, PreHandler } from "./types";
import { Context } from ".";
import assert from "node:assert";

export const enum CommandArgTypes {
	Word,
	Number,
	LineNumber,
	String,
	Text,
}

type NumberableArgType = CommandArgTypes.Number | CommandArgTypes.LineNumber;

type StringableArgType = CommandArgTypes.String | CommandArgTypes.Word | CommandArgTypes.Text;

type CompileCommandType<T> = T extends NumberableArgType
	? number
	: T extends StringableArgType
	? string
	: never;

type CommandResult = string | undefined | null;

type CommandArgsArray = {
	[k: number]: CommandArg;
	[Symbol.iterator](): Iterator<CommandArg>;
	length: number;
};

type CommandHandler<T extends CommandArgsArray> = (
	context: Context,
	msg: Message,
	args: TransformTuple<T>,
) => CommandResult | Promise<CommandResult>;

export type CommandArg = {
	type: CommandArgTypes;
	name: string;
};

type CompileCommandTypeForObj<T> = T extends CommandArg ? CompileCommandType<T["type"]> : never;

type TransformTuple<T extends CommandArgsArray> = {
	[k in keyof T]: CompileCommandTypeForObj<T[k]>;
};

type TerminalCommand<T extends CommandArgsArray> = {
	handler: CommandHandler<T>;
	description: string;
	args: T;
};

export class CommandTerminal {
	private preHandler: PreHandler | null = null;
	private commands: Record<string, TerminalCommand<CommandArgsArray>> = {};
	private options: CommonMessageOptions = {};

	public async handler(context: Context, msg: Message): Promise<string | undefined> {
		if (this.preHandler) {
			const isProceedAllowed = await this.preHandler(context, msg);

			if (!isProceedAllowed) {
				return;
			}
		}

		if (!msg.text && (msg.text && !msg.text.startsWith("/"))) {
			return;
		}

		if (!msg.caption && (msg.caption && !msg.caption.startsWith("/"))) {
			return;
		}

		let lines = msg.text ? msg.text?.split("\n") : msg.caption?.split("\n");

		if (!lines) {
			return;
		}

		const firstLine = lines.shift();

		assert(firstLine);

		let args = firstLine.split(" ");

		if (args.length === 1) {
			//! Для чего тут разделение через _ не понятно
			//! При отправке БЕЗ АРГУМЕНТОВ команды, содержащей в себе _ выдаст ошибку при поиске команды в обработчике
			args = args[0].split("_");
		}

		let commandName = args.shift();
		assert(commandName);

		commandName = commandName.split("@")[0];
		commandName = commandName.toLowerCase();

		const command = this.getCommand(commandName);

		if (!command) {
			return "Ошибка!\nТакой команды не существует!";
		}

		const parsedArgs: (string | number)[] = [];

		for (const arg of command.args) {
			let val: string | null | undefined = null;

			const isPrimitive =
				arg.type !== CommandArgTypes.String &&
				arg.type !== CommandArgTypes.Text &&
				arg.type !== CommandArgTypes.LineNumber;

			if (isPrimitive) {
				val = args.shift();
			} else {
				if (
					arg.type === CommandArgTypes.String ||
					arg.type === CommandArgTypes.LineNumber
				) {
					val = lines.shift();
				}

				if (arg.type === CommandArgTypes.Text) {
					val = lines.join("\n");
					lines = [];
				}

				assert(val !== null);
			}

			if (!val) {
				return (
					"Недостаточно аргументов\n" +
					"Ожидаемое количество аргументов: " +
					command.args.length +
					"\n\nСледующий ожидаемый аргумент:\n" +
					arg.name
				);
			}

			switch (arg.type) {
				case CommandArgTypes.LineNumber:
				case CommandArgTypes.Number: {
					const num = parseFloat(val);

					if (isNaN(num)) {
						return `Значение "${arg.name}" должно быть числом!`;
					}

					parsedArgs.push(num);
					break;
				}
				case CommandArgTypes.Word:
				case CommandArgTypes.String:
				case CommandArgTypes.Text:
					parsedArgs.push(val);
					break;
			}
		}

		try {
			const result = await command.handler(
				context,
				msg,
				<TransformTuple<any>>(<unknown>parsedArgs),
			);

			if (!result) {
				if (result === undefined) {
					return "Команда выполнена успешно";
				}

				return;
			}

			return result;
		} catch (err: any) {
			console.error(err);

			return "Произошла ошибка:\n" + err.message;
		}
	}

	private getCommand(command: string): TerminalCommand<CommandArgsArray> | undefined {
		return this.commands[command];
	}

	private helpHandler(context: Context, msg: Message): string {
		if (Object.keys(this.commands).length === 0) {
			return "Нет команд";
		}

		let result = "";

		for (const i in this.commands) {
			const command = this.commands[i];

			result += command.description + ":\n" + i;

			for (const arg of command.args) {
				switch (arg.type) {
					case CommandArgTypes.Word:
					case CommandArgTypes.Number:
						result += " ";
						break;
					case CommandArgTypes.LineNumber:
					case CommandArgTypes.String:
					case CommandArgTypes.Text:
						result += "\n";
						break;
				}

				result += "<" + arg.name + ">";
			}

			result += "\n\n";
		}

		if (this.options.parse_mode === "HTML") {
			result = escapeHtml(result);
		}

		return result;
	}

	public setCommand<T extends CommandArgsArray>(
		command: string,
		description: string,
		handler: CommandHandler<T>,
		args: T = <T>(<unknown>[]),
	): void {
		if (command in this.commands) {
			throw new Error("This command already exists " + command);
		}

		const anyHandler = <CommandHandler<CommandArgsArray>>handler;

		for (const i in this.commands) {
			const handler = this.commands[i];

			if (handler.handler === anyHandler) {
				throw new Error("This handler already used " + command);
			}
		}

		let isTextUsed = false;

		for (const arg of args) {
			if (isTextUsed) {
				throw new Error("The Text parameter must be the last");
			}

			if (arg.type === CommandArgTypes.Text) {
				isTextUsed = true;
			}
		}

		this.commands[command] = {
			handler: anyHandler,
			description,
			args,
		};
	}

	public setHelp(command: string, description = "Помощь"): void {
		return this.setCommand(command, description, this.helpHandler.bind(this));
	}

	public setPreHandler(preHandler: PreHandler): void {
		this.preHandler = preHandler;
	}

	public setOptions(options: CommonMessageOptions): void {
		this.options = options;
	}

	public getOptions(): CommonMessageOptions {
		return this.options;
	}

	public createController(): CommandTerminalController {
		return new CommandTerminalController(this);
	}
}

// Класс-контроллер нужен для того чтобы не допустить доступ логики приложения
// к методам, доступ к которым должен быть только в рамках библиотеки TelegramUI
export class CommandTerminalController {
	private commandTerminal: CommandTerminal;

	constructor(commandTerminal: CommandTerminal) {
		this.commandTerminal = commandTerminal;
	}

	public setHelp(command: string, description = "Помощь"): void {
		return this.commandTerminal.setHelp(command, description);
	}

	public setPreHandler(preHandler: PreHandler): void {
		return this.commandTerminal.setPreHandler(preHandler);
	}

	public setOptions(options: CommonMessageOptions): void {
		return this.commandTerminal.setOptions(options);
	}

	public setCommand<T extends CommandArgsArray>(
		command: string,
		description: string,
		handler: CommandHandler<T>,
		args: T = <T>(<unknown>[]),
	): void {
		return this.commandTerminal.setCommand(command, description, handler, args);
	}
}

function escapeHtml(unsafe: string): string {
	return unsafe
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#039;");
}