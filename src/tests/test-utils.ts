import { SafeResult } from "@mepecbe/safe-result";

export function getErrorMessage(data: SafeResult<any>): string {
	if (data.is_success == false){
		return `${data.error.code} ${data.error.message ?? "unknown message error"}`
	}

	return ``;
}