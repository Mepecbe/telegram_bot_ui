import { FormResult } from "./form-types";

/*import { assert, Event, RgError } from "rg";

import { ErrorType, FormHandlersManager } from "./components/form-handler-manager";
import {
     FinishedFormResult,
     FormButton,
     FormCustomButton,
     FormEntry,
     FormEntryNumber,
     FormEntrySelect,
     FormEntryString,
     FormErrorCodes,
     FormInputError,
     FormOptions,
     FormPostHandler,
     FormPromise,
     FormResult,
     FormTypes,
     FormValidatorResult,
} from "./form-types";
import { KeyboardButton, Message } from "./tg";
import { InterfaceMessage, MessageKeyboardTypes } from "./types";

/**
 * Форма диалога с пользователем
 * Различный ввод и обработка данных(последовательность действий)
 *
export class Form {
     public back_btn: FormCustomButton | undefined;
     public cancel_btn: FormCustomButton | undefined;
     public default_btn: FormCustomButton | undefined;

     private questions: readonly FormEntry[];

     private offset = 0;
     private result: FormResult = {};

     private is_holding = false;
     private is_branch = false;

     private branch_name: string | null;

     private customUserData?: any;
     private user_id: number;
     public readonly formId: string;

     public finished = new Event<FinishedFormResult>();
     public onFormUpdated = new Event();

     private handlerManager: FormHandlersManager;

     constructor(
          userId: number,
          formId: string,
          handlerManager: FormHandlersManager,
          questions: readonly FormEntry[],
          options: FormOptions = {},
          customUserData?: any,
          dataFromCache?: DataForCache,
     ) {
          this.handlerManager = handlerManager;

          this.formId = formId;
          this.back_btn = options.back_btn;
          this.cancel_btn = options.cancel_btn;
          this.default_btn = options.default_btn;
          this.customUserData = customUserData;

          if (options.is_branch) {
               this.is_branch = true;
          }

          if (options.branch_name) {
               this.branch_name = options.branch_name;
          } else {
               this.branch_name = null;
          }

          if (this.back_btn === undefined) {
               this.back_btn = "◀️ Назад";
          }

          if (this.cancel_btn === undefined) {
               this.cancel_btn = "❌ Отмена";
          }

          if (this.default_btn === undefined) {
               this.default_btn = "🔶 Пропустить";
          }

          if (dataFromCache) {
               this.offset = dataFromCache.offset;
               this.is_holding = dataFromCache.is_holding;
               this.result = dataFromCache.result;
          }

          this.questions = questions;
          this.user_id = userId;
     }

     public getDataForCache(): {
          questions: FormEntry[];
          options: FormOptions;
          otherData: DataForCache;
          customUserData?: any;
     } {
          return {
               questions: Array.from(this.questions),
               options: {
                    back_btn: this.back_btn,
                    cancel_btn: this.cancel_btn,
                    default_btn: this.default_btn,
                    branch_name: this.branch_name != null ? this.branch_name : undefined,
                    is_branch: this.is_branch,
               },
               otherData: {
                    formId: this.formId,
                    offset: this.offset,
                    is_holding: this.is_holding,
                    result: this.result,
               },
               customUserData: this.customUserData,
          };
     }

     public async onMessageHandler(msg: Message): Promise<InterfaceMessage | null> {
          let input: string | number = "";

          if (msg.text) {
               input = msg.text;
          }

          if ((this.is_branch || this.offset) && input === this.back_btn && this.back_btn) {
               // Обработчик кнопки назад
               if (this.offset === 0) {
                    //Мы уже достигли 1-го этапа, значит отключаем форму
                    this.finished.emit({
                         form_id: this.formId,
                         customUserData: this.customUserData,
                         result: {
                              is_success: false,
                              error: {
                                   code: FormErrorCodes.Rollbacked,
                              },
                         },
                    });

                    return null;
               }

               this.offset--;

               return this.getCurrentQuestion();
          }

          if (this.cancel_btn && input === this.cancel_btn) {
               this.finished.emit({
                    form_id: this.formId,
                    customUserData: this.customUserData,
                    result: {
                         is_success: false,
                         error: {
                              code: FormErrorCodes.Aborted,
                              message: "❌ Отменено",
                         },
                    },
               });

               return null;
          }

          const formEntry = this.getCurrentFormEntry();

          if (formEntry == undefined) {
               throw new Error(`Новый шаг(${this.offset}) формы не был найден!`);
          }

          if (formEntry.default && this.default_btn && input === this.default_btn) {
               input = formEntry.default;
          } else {
               const validationResult = await this.validateFormEntryInput(msg, formEntry);

               if (this.is_holding) {
                    return null;
               }

               if (validationResult.error) {
                    return {
                         text: validationResult.error,
                    };
               }

               input = validationResult.data;
          }

          this.setResult(formEntry.label, input);
          this.offset++;

          if (formEntry.postHandler) {
               const isNextProceedAllowed: boolean = await this.handlerManager.callPostHandler(
                    formEntry.postHandler,
                    this.result,
                    input,
                    msg.chat.id,
               );

               if (this.is_holding) {
                    this.offset--;

                    return null;
               }

               if (!isNextProceedAllowed) {
                    this.offset++;
               }
          }

          if (this.offset >= this.questions.length) {
               // Если это последний элемент формы
               this.onFormFinished();
               return null;
          }

          return this.getCurrentQuestion();
     }

     private setQuestionByLabel(label: string): void {
          for (let i = 0; i < this.questions.length; i++) {
               const question = this.questions[i];

               this.setResult(question.label, question.default!);

               if (question.label === label) {
                    this.offset = i;

                    return;
               }
          }

          assert(false);
     }

     public overrideResult(newResult: FormResult): void {
          this.result = newResult;
     }

     public onFormFailed(err: RgError): void {
          this.finished.emit({
               form_id: this.formId,
               customUserData: this.customUserData,
               result: err,
          });
     }

     public onFormFinished(): void {
          this.finished.emit({
               form_id: this.formId,
               customUserData: this.customUserData,
               result: {
                    is_success: true,
                    data: this.result,
               },
          });
     }

     public start(): Promise<InterfaceMessage | null> {
          return this.getCurrentQuestion();
     }

     public markAsBranch(): void {
          this.is_branch = true;
     }

     public setHolding(isEnabled: boolean): void {
          this.is_holding = isEnabled;
     }

     //Отправить пользователю текущий этап формы
     private async getCurrentQuestion(): Promise<InterfaceMessage | null> {
          const formEntry = this.getCurrentFormEntry();

          if (!formEntry) {
               return null;
          }

          let question: string | null = null;

          if (formEntry.preHandler) {
               const isProceedAllowed: boolean = await formEntry.preHandler(this.getResult());

               if (this.is_holding) {
                    return null;
               }

               if (!isProceedAllowed) {
                    this.offset++;

                    if (this.offset === this.questions.length) {
                         this.onFormFinished();
                         return null;
                    }

                    return this.getCurrentQuestion();
               }
          }

          if (typeof formEntry.q === "function") {
               question = await formEntry.q(this.getResult(), this.user_id);
          }

          if (typeof formEntry.q === "string") {
               question = formEntry.q;
          }

          assert(question);

          const buttons: FormButton[] = Object.assign(<FormButton[]>[], formEntry.buttons);

          if (formEntry.default && this.default_btn) {
               buttons.push(this.default_btn);
          }

          if ((this.is_branch || this.offset) && this.back_btn) {
               buttons.push(this.back_btn);
          }

          if (this.cancel_btn) {
               buttons.push(this.cancel_btn);
          }

          const messageButtons: KeyboardButton[] = buttons.map((item, i) => {
               if (typeof item === "string") {
                    return { text: item };
               }

               return {
                    text: item.text,
                    request_user: item.request_user
                         ? {
                                request_id: i,
                                user_is_bot: false,
                                request_username: true,
                           }
                         : undefined,
               };
          });

          return {
               text: question,
               keyboard: {
                    type: MessageKeyboardTypes.Reply,
                    buttons: messageButtons,
                    layout: formEntry.layout,
               },
          };
     }

     private getResultForBranch(branchName: string): string | number | FormResult | undefined {
          return this.result[branchName];
     }

     private setResult(label: string, value: string | number): void {
          if (this.branch_name) {
               if (this.getResultForBranch(this.branch_name) === undefined) {
                    this.result[this.branch_name] = {};
               }

               const object = this.result[this.branch_name];
               assert(typeof object == "object");

               object[label] = value;
          } else {
               this.result[label] = value;
          }
     }

     public getResult(): FormResult {
          return this.result;
     }

     //Запросить информацию о текущем шаге формы
     private getCurrentFormEntry(): FormEntry | undefined {
          return this.questions[this.offset];
     }

     private getFormInputError<T>(
          formInputError: FormInputError<T>,
          val: T,
     ): Promise<string> | string {
          if (typeof formInputError === "function") {
               return formInputError(val);
          }

          return formInputError;
     }

     private async validateFormEntryNumber(
          input: number,
          formEntry: FormEntryNumber,
     ): Promise<FormValidatorResult<number>> {
          let err: string | null = null;

          if (isNaN(input)) {
               if (!formEntry.type_err) {
                    err = "Введите число!";
               } else {
                    err = await this.handlerManager.callErrorHandler(
                         formEntry.type_err,
                         input,
                         ErrorType.InvalidType,
                    );
               }

               return { error: err };
          }

          if (input < formEntry.range[0]) {
               if (!formEntry.range_err_min) {
                    err = `Введите число не меньше, чем ${formEntry.range[0]}`;
               } else {
                    err = await this.handlerManager.callErrorHandler(
                         formEntry.range_err_min,
                         input,
                         ErrorType.MinRange,
                    );
               }
          }

          if (input > formEntry.range[1]) {
               if (!formEntry.range_err_max) {
                    err = `Введите число не больше, чем ${formEntry.range[1]}`;
               } else {
                    err = await this.handlerManager.callErrorHandler(
                         formEntry.range_err_max,
                         input,
                         ErrorType.MaxRange,
                    );
               }
          }

          if (err) {
               return { error: err };
          }

          return { data: input };
     }

     private async validateFormEntryString(
          input: string,
          formEntry: FormEntryString,
     ): Promise<FormValidatorResult<string>> {
          let err: string | null = null;

          if (input.length < formEntry.range[0]) {
               if (!formEntry.range_err_min) {
                    err = "Количество символов должно быть не меньше " + formEntry.range[0];
               } else {
                    err = await this.handlerManager.callErrorHandler(
                         formEntry.range_err_min,
                         input,
                         ErrorType.MinRange,
                    );
               }
          }

          if (input.length > formEntry.range[1]) {
               if (!formEntry.range_err_min) {
                    err = "Количество символов должно быть не больше " + formEntry.range[1];
               } else {
                    err = await this.handlerManager.callErrorHandler(
                         formEntry.range_err_min,
                         input,
                         ErrorType.MaxRange,
                    );
               }
          }

          if (err) {
               return { error: err };
          }

          return { data: input };
     }

     private async validateFormEntrySelect(
          input: string,
          formEntry: FormEntrySelect,
     ): Promise<FormValidatorResult<string>> {
          let err: string | null = null;

          if (!formEntry.buttons.includes(input)) {
               if (!formEntry.err) {
                    formEntry.err = "Используйте меню!";
               }

               err = await this.getFormInputError<string>(formEntry.err, input);
          }

          if (err) {
               return { error: err };
          }

          return { data: input };
     }

     private validateFormEntryInput(
          msg: Message,
          formEntry: FormEntry,
     ): Promise<FormValidatorResult<any>> | FormValidatorResult<any> {
          let inputNumber = NaN;

          switch (formEntry.type) {
               case FormTypes.Float:
                    assert(msg.text);
                    inputNumber = parseFloat(msg.text);

                    return this.validateFormEntryNumber(inputNumber, formEntry);

               case FormTypes.Number:
                    assert(msg.text);
                    inputNumber = parseInt(msg.text, 10);

                    return this.validateFormEntryNumber(inputNumber, formEntry);

               case FormTypes.String:
                    assert(msg.text);
                    return this.validateFormEntryString(msg.text, formEntry);

               case FormTypes.Select:
                    assert(msg.text);
                    return this.validateFormEntrySelect(msg.text, formEntry);

               case FormTypes.Custom:
                    if (!formEntry.validator) {
                         return { data: msg.text };
                    }

                    return this.handlerManager.callFormCustomValidator(
                         formEntry.validator,
                         msg,
                         this.customUserData,
                    );
          }
     }
}*/

export type DataForCache = {
     formId: string;
     offset: number;
     result: FormResult;
     is_holding: boolean;
};
