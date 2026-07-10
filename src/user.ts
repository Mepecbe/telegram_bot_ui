import { InterfaceMessage } from "./types";

export const enum UserHandlerResultTypes {
	None,
	Form,
	Menu,
}

type UserMessageResultNone = {
	type: UserHandlerResultTypes.None;
};

type UserMessageResultForm = {
	type: UserHandlerResultTypes.Form;
	data: InterfaceMessage | null;
};

type UserMessageResultMenu = {
	type: UserHandlerResultTypes.Menu;
	data: InterfaceMessage | null;
};

export type UserHandlerResult = UserMessageResultNone | UserMessageResultForm | UserMessageResultMenu;