export interface IBotIdGetter {
	getId(): number | Promise<number>;
}