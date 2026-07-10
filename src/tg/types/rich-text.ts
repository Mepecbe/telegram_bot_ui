import { User } from "./types";

export type RichTextBold = {
	type: "bold";
	text: RichText;
}

export type RichTextItalic = {
	type: "italic";
	text: RichText;
}

type RichTextUnderline = {
	type: "underline";
	text: RichText;
}

type RichTextStrikethrough = {
	type: "strikethrough";
	text: RichText;
}
type RichTextSpoiler = {
	type: "spoiler";
	text: RichText;
}
type RichTextDateTime = {
	type: "date_time";
	text: RichText;
	unix_time?: number;
	date_time_format?: string;
}
type RichTextTextMention = {
	type: "text_mention";
	text: RichText;
	user: User;
}
type RichTextSubscript = {
	type: "subscript";
	text: RichText;
}
type RichTextSuperscript = {
	type: "superscript";
	text: RichText;
}
type RichTextMarked = {
	type: "marked";
	text: RichText;
}
type RichTextCode = {
	type: "code";
}
type RichTextCustomEmoji = {
	type: "custom_emoji";
}
type RichTextMathematicalExpression = {
	type: "mathematical_expression";
}
type RichTextUrl = {
	type: "url";
}
type RichTextEmailAddress = {
	type: "email_address";
}
type RichTextPhoneNumber = {
	type: "phone_number";
}
type RichTextBankCardNumber = {
	type: "bank_card_number";
}
type RichTextMention = {
	type: "mention";
}
type RichTextHashtag = {
	type: "hashtag";

}
type RichTextCashtag = {
	type: "cashtag";
}
type RichTextBotCommand = {
	type: "bot_command";
}
type RichTextAnchor = {
	type: "anchor";
}
type RichTextAnchorLink = {
	type: "anchor_link";
}
type RichTextReference = {
	type: "reference";
}
type RichTextReferenceLink = {
	type: "reference_link";
}


export type RichText =
	string
	| RichTextBold
	| RichTextItalic
	| RichTextUnderline
	| RichTextStrikethrough
	| RichTextSpoiler
	| RichTextDateTime
	| RichTextTextMention
	| RichTextSubscript
	| RichTextSuperscript
	| RichTextMarked
	| RichTextCode
	| RichTextCustomEmoji
	| RichTextMathematicalExpression
	| RichTextUrl
	| RichTextEmailAddress
	| RichTextPhoneNumber
	| RichTextBankCardNumber
	| RichTextMention
	| RichTextHashtag
	| RichTextCashtag
	| RichTextBotCommand
	| RichTextAnchor
	| RichTextAnchorLink
	| RichTextReference
	| RichTextReferenceLink