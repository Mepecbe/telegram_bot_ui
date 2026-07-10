import { test, describe, beforeEach } from "node:test";
import { TelegramClient } from "../tg";
import assert from "node:assert";
import { SafeResult } from "@mepecbe/safe-result";
import { getErrorMessage } from "./test-utils";
import delay from "delay";
import { configDotenv } from "dotenv";
configDotenv({ path: ".test.env" });

const BOT_TOKEN = process.env.BOT_TOKEN ?? '';
const TG_USER_ID = parseInt(process.env.TG_USER_ID ?? "0");

const tgClient = new TelegramClient(0, BOT_TOKEN);
const randomText = 
`
Повседневная практика показывает, что постоянное информационно-техническое обеспечение нашей деятельности обеспечивает широкому кругу специалистов участие в формировании новых предложений? Таким образом, выбранный нами инновационный путь позволяет оценить значение ключевых компонентов планируемого обновления. Соображения высшего порядка, а также рамки и место обучения кадров влечет за собой процесс внедрения и модернизации системы масштабного изменения ряда параметров?
`;

beforeEach(
	async () => {
		await delay(1_000);
	}
)

test(
	"Send message tests",
	async (t) => {
		t.test(
			"Send text message",
			async () => {
				const sendTextMessageResult = await tgClient.sendMessage(TG_USER_ID, `test message`);
				assert.ok(sendTextMessageResult.is_success, getErrorMessage(sendTextMessageResult));
			}
		);	

		t.test(
			"Send rich message",
			async () => {
				const sendRichMessageResult = await tgClient.sendRichMessage(TG_USER_ID, { markdown: `**test text**` });
				assert.ok(sendRichMessageResult.is_success, getErrorMessage(sendRichMessageResult));
			}
		);

		t.test(
			"Send rich message draft",
			async () => {
				const sendRichMessageResult = await tgClient.sendRichMessage(TG_USER_ID, { markdown: `**test text**` });
				assert.ok(sendRichMessageResult.is_success, getErrorMessage(sendRichMessageResult));
				assert.ok(sendRichMessageResult.data.rich_message != undefined);


				for (let counter = 1; counter <= 10; counter++) {
					const sendRichMessageDraftResult = await tgClient.sendRichMessageDraft(TG_USER_ID, sendRichMessageResult.data.message_id, { markdown: `**${randomText.substring(0, counter + (counter * 6))}**` });
					assert.ok(sendRichMessageDraftResult.is_success, getErrorMessage(sendRichMessageDraftResult));

					await delay(500);
				}
			}
		);
	}
);