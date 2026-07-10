import { Attachment } from "./attachments";
import { MenuButtonHandler, MenuButtonHandlerInfo } from "./menu-buttons-handler-manager";
import { KeyboardButtonChatRequest, KeyboardButtonUserRequest, Message, WebApp } from "./tg";
import { Layout } from "./types";

export type Button = {
	text: string;
	handler: MenuButtonHandlerInfo;
	requestContact?: boolean;
	requestLocation?: boolean;
	request_chat?: KeyboardButtonChatRequest;
	request_user?: KeyboardButtonUserRequest;
	web_app?: WebApp;
};

export type MenuData = {
	message?: string;
	attachment?: Attachment;
	layout?: Layout;
	default?: MenuButtonHandlerInfo;
	buttons: Button[];
};

export const enum MenuErrorCodes {
	UnknownError,
}
