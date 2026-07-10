import Keyv from "keyv";
import { ITelegramBotUiFrameworkDataStorage } from "./types";

export class CacheClient implements ITelegramBotUiFrameworkDataStorage {
	private storage: Keyv;

	async get<T>(key: string): Promise<T | null> {
		const data = await this.storage.get(key);

		if (data == null || data == undefined){
			return null;
		}

		return data;
	}

	async set(key: string, value: any | null, ttl?: number): Promise<void> {
		await this.storage.set(key, value, ttl);
	}

	async exists(key: string): Promise<boolean> {
		return await this.storage.has(key);
	}

	constructor(
		keyvStorage: Keyv
	){
		this.storage = keyvStorage;
	}
}