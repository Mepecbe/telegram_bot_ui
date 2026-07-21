interface IBotIdGetter {
	getId(): number | Promise<number>;
}

export { IBotIdGetter }