export interface ITelegramBotUiFrameworkDataStorage {
	get<T>(key: string): Promise<T | null>;
	set(key: string, value: any | null, ttl?: number): Promise<void>;
	exists(key: string): Promise<boolean>;
}