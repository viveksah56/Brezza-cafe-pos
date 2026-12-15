export const FormActionStatus = {
  IDLE: "idle",
  SUCCESS: "success",
  ERROR: "error",
} as const;

export type FormActionStatus =
  (typeof FormActionStatus)[keyof typeof FormActionStatus];

export interface FormActionState<TData = unknown> {
  status: FormActionStatus;
  message?: string;
  data?: TData;
  fieldErrors?: Record<string, string[]>;
}

export function createInitialActionState<TData = unknown>(): FormActionState<TData> {
  return { status: FormActionStatus.IDLE };
}
