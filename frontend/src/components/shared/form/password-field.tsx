'use client'
import * as React from "react"
import { forwardRef, memo, useCallback, useEffect, useId, useState } from "react"
import { Eye, EyeOff } from "lucide-react"

import { cn } from "@/lib/utils"
import {
    Field,
    FieldContent,
    FieldDescription,
    FieldError,
    FieldLabel,
} from "@/components/ui/field"
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
} from "@/components/ui/input-group"

const DEFAULT_LABELS = {
    showPassword: "Show password",
    hidePassword: "Hide password",
}

const ICON_BASE =
    "absolute inset-0 size-4 transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none"
const ICON_SHOWN = "scale-100 rotate-0 opacity-100"
const ICON_HIDDEN_BEFORE = "scale-50 -rotate-90 opacity-0"
const ICON_HIDDEN_AFTER = "scale-50 rotate-90 opacity-0"

export interface PasswordFieldProps
    extends Omit<
        React.ComponentPropsWithoutRef<"input">,
        "id" | "type" | "className" | "required"
    > {
    label?: string
    error?: string
    helperText?: string
    icon?: React.ElementType
    required?: boolean
    hideLabel?: boolean
    orientation?: React.ComponentProps<typeof Field>["orientation"]
    labels?: Partial<typeof DEFAULT_LABELS>
    className?: string
}

const PasswordField = memo(
    forwardRef<HTMLInputElement, PasswordFieldProps>(function PasswordField(
        {
            label,
            error,
            helperText,
            icon: StartIcon,
            required,
            hideLabel,
            orientation,
            labels,
            className,
            disabled,
            ...rest
        },
        ref
    ) {
        const t = labels ? { ...DEFAULT_LABELS, ...labels } : DEFAULT_LABELS

        const id = useId()
        const helperId = `${id}-helper`
        const errorId = `${id}-error`

        const ariaLabel = rest["aria-label"]
        const ariaLabelledBy = rest["aria-labelledby"]

        useEffect(() => {
            if (
                import.meta.env.DEV &&
                !label &&
                !ariaLabel &&
                !ariaLabelledBy
            ) {
                console.warn(
                    "PasswordField: provide `label`, `aria-label` or `aria-labelledby` so the form has an accessible name."
                )
            }
        }, [label, ariaLabel, ariaLabelledBy])

        const [visible, setVisible] = useState(false)
        const toggleVisible = useCallback(() => setVisible((v) => !v), [])

        const hasError = Boolean(error)
        const describedBy = hasError
            ? errorId
            : helperText
                ? helperId
                : undefined

        return (
            <Field
                orientation={orientation}
                data-invalid={hasError || undefined}
                data-disabled={disabled || undefined}
                className={cn("w-full min-w-0", className)}
            >
                {label && (
                    <FieldLabel htmlFor={id} className={cn(hideLabel && "sr-only")}>
                        {label}
                        {required && (
                            <span aria-hidden="true" className="text-destructive">
                                *
                            </span>
                        )}
                    </FieldLabel>
                )}

                <FieldContent className="min-w-0">
                    <InputGroup className="h-10 rounded-md border-border bg-background">
                        <InputGroupInput
                            ref={ref}
                            autoComplete="current-password"
                            autoCapitalize="none"
                            spellCheck={false}
                            {...rest}
                            id={id}
                            type={visible ? "text" : "password"}
                            required={required}
                            disabled={disabled}
                            aria-invalid={hasError || undefined}
                            aria-describedby={describedBy}
                            className="h-full"
                        />

                        {StartIcon && (
                            <InputGroupAddon align="inline-start">
                                <StartIcon aria-hidden="true" />
                            </InputGroupAddon>
                        )}

                        <InputGroupAddon align="inline-end" className="py-0">
                            <InputGroupButton
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                onClick={toggleVisible}
                                disabled={disabled}
                                aria-controls={id}
                                aria-label={visible ? t.hidePassword : t.showPassword}
                                className="size-10 transition-transform duration-150 active:scale-90 motion-reduce:transition-none motion-reduce:active:scale-100"
                            >
                                <span
                                    aria-hidden="true"
                                    className="relative block size-4"
                                >
                                    <Eye
                                        className={cn(
                                            ICON_BASE,
                                            visible ? ICON_HIDDEN_BEFORE : ICON_SHOWN
                                        )}
                                    />
                                    <EyeOff
                                        className={cn(
                                            ICON_BASE,
                                            visible ? ICON_SHOWN : ICON_HIDDEN_AFTER
                                        )}
                                    />
                                </span>
                            </InputGroupButton>
                        </InputGroupAddon>
                    </InputGroup>

                    {hasError ? (
                        <FieldError id={errorId}>{error}</FieldError>
                    ) : (
                        helperText && (
                            <FieldDescription id={helperId}>{helperText}</FieldDescription>
                        )
                    )}
                </FieldContent>
            </Field>
        )
    })
)

PasswordField.displayName = "PasswordField"

export { PasswordField }