export type AcceptedGiftTypes = {
	unlimited_gifts?: boolean;
	limited_gifts?: boolean;
	unique_gifts?: boolean;
	premium_subscription?: boolean;
	gifts_from_channels?: boolean;
}

export type UniqueGiftColors = {
	model_custom_emoji_id: string;
	symbol_custom_emoji_id: string;
	light_theme_main_color: number;
	light_theme_other_colors: number[];
	dark_theme_main_color: number;
	dark_theme_other_colors: number[];
}