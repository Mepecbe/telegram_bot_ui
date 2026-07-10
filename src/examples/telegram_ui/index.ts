import { SafeResult } from "@mepecbe/safe-result";
import delay from "delay";
import { configDotenv } from "dotenv";
import Keyv from "keyv";

import { CacheClient } from "../../storage/cache-client";
import { Button, Telegram } from "../..";
import { TelegramUiCache } from "../../storage/tg-cache";

configDotenv({ path: ".test.env" });

const BOT_TOKEN = process.env.BOT_TOKEN ?? '';
const BOT_ADMIN_TELEGRAM_ACCOUNT_ID = parseInt(process.env.BOT_ADMIN_TELEGRAM_ACCOUNT_ID ?? "0");

async function main(): Promise<void> {
	const keyv = new Keyv();

	const cacheClient = new CacheClient(
		keyv
	);

	const uiCache = new TelegramUiCache(cacheClient);

	const telegramUiController = new Telegram(uiCache, uiCache);

	telegramUiController.addBot(0, BOT_TOKEN);

	let balance = 100000;
	const showBalanceButton = telegramUiController.defineInlineCallback(
		`show_balance`,
		async (ctx, clb) => {
			await ctx.client.answerCallbackQuery(
				clb.id,
				{
					text:
						`Your balance is ${balance }$`
				}
			);

			balance += 1000;
		}
	);

	const showOptionsMenuButtonHandler = telegramUiController.menuButtonsHandler.registrationHandler(
		[
			`Show options`,
			`Visualizza opzioni`
		],
		{
			button_handler_unique_id:
				`show_options`,
			handler:
				async (ctx, msg) => {
					telegramUiController.sendInline(
						ctx.client.getId(),
						msg.chat.id,
						{
							message:
								`Your account settings`,
							buttons: [
								{
									text:
										`Show balance`,
									handler:
										showBalanceButton
								}
							]
						}
					);
				}
		}
	);
	
	const adminPanelMenuButtonHandler = telegramUiController.menuButtonsHandler.registrationHandler(
		[
			`Admin panel`,
		],
		{
			button_handler_unique_id:
				`open_admin_panel`,
			handler:
				async () => {

				}
		}
	);

	telegramUiController.setDefaultHandler(
		async (ctx, msg) => {
			if (!msg.from){
				return;
			}

			const buttons: Button[] = [{
				text:
					`Show options`,
				handler:
					showOptionsMenuButtonHandler
			}];

			if (msg.chat.id == BOT_ADMIN_TELEGRAM_ACCOUNT_ID){
				buttons.push({
					text:
						`Admin panel`,
					handler:
						adminPanelMenuButtonHandler
				});
			}

			await telegramUiController.sendMenu(
				ctx.client.getId(),
				msg.chat.id,
				{
					message:
						`Welcome to main menu!`,
					buttons
				}
			);

			console.log(`Print default menu to user ${msg.from.id}`);
		}
	);

	await telegramUiController.startAllUsingLongPoll();
}

main();