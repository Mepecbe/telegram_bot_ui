import { FormDataFile, SendDocumentOptions, SendPhotoOptions, SendVideoOptions } from "./tg";

export enum AttachmentTypes {
	Photo,
	Document,
	Video,
	Audio,
}

export type AttachmentPhoto = {
	type: AttachmentTypes.Photo;
	photo: string | FormDataFile;
};

export type AttachmentVideo = {
	type: AttachmentTypes.Video;
	video: string;
};

export type AttachmentDocument = {
	type: AttachmentTypes.Document;
	document: string | FormDataFile;
};

export type AttachmentAudio = {
	type: AttachmentTypes.Audio;
	audio: string;
};

export type Attachment = AttachmentPhoto | AttachmentVideo | AttachmentAudio | AttachmentDocument;

export type SendAttachmentOptions = SendPhotoOptions | SendVideoOptions | SendDocumentOptions;
