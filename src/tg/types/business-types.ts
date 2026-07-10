import { Location, Sticker } from "./types";

export type BusinessIntro = {
	title?: string;
	message?: string;
	sticker?: Sticker;
}

export type BusinessLocation = {
	address?: string;
	location?: Location;
}

export type BusinessOpeningHours = {
	time_zone_name?: string;
	opening_hours?: BusinessOpeningHoursInterval[];
}

export type BusinessOpeningHoursInterval = {
	opening_minute?: number;
	closing_minute?: number;
}