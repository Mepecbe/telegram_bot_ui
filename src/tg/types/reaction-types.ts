export type ReactionType = 
	ReactionTypeEmoji
	| ReactionTypeCustomEmoji
	| ReactionTypePaid

type ReactionTypeEmoji = {
	type: "emoji";
	emoji: string;
};

type ReactionTypeCustomEmoji = {
	type: "custom_emoji";
	custom_emoji_id: string;
}

type ReactionTypePaid = {
	type: "paid";
}