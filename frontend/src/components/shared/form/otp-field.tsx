import { useId } from "react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { cn } from "@/lib/utils";

export interface OtpFieldProps {
  label?: string;
  helperText?: string;
  error?: string;
  length?: number;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  slotClassName?: string;
}

export function OtpField({
  label,
  helperText,
  error,
  length = 4,
  value,
  onChange,
  disabled,
  required,
  className,
  slotClassName,
}: OtpFieldProps) {
  const id = useId();
  const hasError = Boolean(error);

  return (
    <Field className={className} data-invalid={hasError || undefined}>
      {label && (
        <FieldLabel htmlFor={id}>
          {label}
          {required && <span className="text-destructive"> *</span>}
        </FieldLabel>
      )}
      <FieldContent>
        <InputOTP
          id={id}
          maxLength={length}
          pattern={REGEXP_ONLY_DIGITS}
          value={value}
          onChange={onChange}
          disabled={disabled}
          aria-invalid={hasError || undefined}
          containerClassName="w-full"
        >
          <InputOTPGroup className="grid w-full max-w-[280px] grid-cols-4 gap-2.5 rounded-none">
            {Array.from({ length }).map((_, index) => (
              <InputOTPSlot
                key={index}
                index={index}
                className={cn(
                  "h-11 w-full rounded-md! border! border-border! bg-background! text-title-lg text-foreground tabular-nums first:rounded-s-md! last:rounded-e-md!",
                  slotClassName,
                )}
              />
            ))}
          </InputOTPGroup>
        </InputOTP>
        {helperText && !error && <FieldDescription>{helperText}</FieldDescription>}
        {error && <FieldError>{error}</FieldError>}
      </FieldContent>
    </Field>
  );
}
