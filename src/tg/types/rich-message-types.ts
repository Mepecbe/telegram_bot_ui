import { RichText } from "./rich-text";
import { Animation, Audio, Location } from "./types";

type RichBlockCaption ={
	text: RichText;
	credit?: RichText;
}

type RichBlockListItem = {
	label: string;
	blocks: RichBlock[];
	has_checkbox?: true;
	is_checked?: true;
	value?: number;
	type?: string;
}

type RichBlockTableCell = {
	text?: RichText;
	is_header?: true;
	colspan?: number;
	rowspan?: number;
	align: string;
	valign: string;
}

type RichBlockParagraph = {
	type: "paragraph";
	text: RichText;
}

type RichBlockSectionHeading = {
	type: "heading";
	text: RichText;
}

type RichBlockPreformatted = {
	type: "pre";
	text: RichText;
	language?: string;
}

type RichBlockFooter = {
	type: "footer";
	text: RichText;
}

/**
 * A divider, corresponding to the HTML tag <hr/>.
 */
type RichBlockDivider = {
	type: "divider";
}

/**
 * A block with a mathematical expression in LaTeX format, corresponding to the custom HTML tag <tg-math-block>.
 */
type RichBlockMathematicalExpression = {
	type: "mathematical_expression";

	/**
	 * The mathematical expression in LaTeX format
	 */
	expression: string;
	
}

type RichBlockAnchor = {
	type: "anchor";
	name: string;
}
type RichBlockList = {
	type: "list";
	items: RichBlockListItem[];
}
type RichBlockBlockQuotation = {
	type: "blockquote";
	blocks: RichBlock[];
	credit?: RichText
}
type RichBlockPullQuotation = {
	type: "pullquote";
	text: RichText;
}
type RichBlockCollage = {
	type: "collage";
	blocks: RichBlock[];
	caption?: RichBlockCaption;
}
type RichBlockSlideshow = {
	type: "slideshow";
	blocks?: RichBlock[];
	caption?: RichBlockCaption;
}
type RichBlockTable = {
	type: "table";
	cells: RichBlockTableCell[][];
	is_bordered?: true;
	is_striped?: true;
	caption?: RichText;
}
type RichBlockDetails = {
	type: "details";
	summary: RichText;
	blocks: RichBlock[];
	is_open?: true;
}
type RichBlockMap = {
	type: "map";
	location: Location;
	zoom: number;
	width: number;
	height: number;
	caption?: RichBlockCaption;
}
type RichBlockAnimation = {
	type: "animation";
	animation: Animation;
	has_spoiler?: true;
	caption?: RichBlockCaption;
}
type RichBlockAudio = {
	type: "audio";
	audio: Audio;
	caption?: RichBlockCaption;
}
type RichBlockPhoto = {
	type: "photo";
}
type RichBlockVideo = {
	type: "video";
}
type RichBlockVoiceNote = {
	type: "voice_note";
	
}
type RichBlockThinking = {
	type: "thinking";
}

/**
 * This object represents a block in a rich formatted message. 
 */
type RichBlock = 
	RichBlockParagraph
	| RichBlockSectionHeading
	| RichBlockPreformatted
	| RichBlockFooter
	| RichBlockDivider
	| RichBlockMathematicalExpression
	| RichBlockAnchor
	| RichBlockList
	| RichBlockBlockQuotation
	| RichBlockPullQuotation
	| RichBlockCollage
	| RichBlockSlideshow
	| RichBlockTable
	| RichBlockDetails
	| RichBlockMap
	| RichBlockAnimation
	| RichBlockAudio
	| RichBlockPhoto
	| RichBlockVideo
	| RichBlockVoiceNote
	| RichBlockThinking;

/**
 * Rich formatted message.
 */
export type RichMessage = {
	/**
	 * Content of the message
	 */
	blocks: RichBlock;

	/**
	 * Optional. True, if the rich message must be shown right-to-left
	 */
	is_rtl?: boolean;
}