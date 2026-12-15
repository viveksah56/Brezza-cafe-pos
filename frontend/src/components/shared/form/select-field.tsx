'use client'
import * as React from "react"
import { forwardRef, memo, useCallback, useEffect, useId, useMemo } from "react"

import { cn } from "@/lib/utils"
import {
    Field,
    FieldContent,
    FieldDescription,
    FieldError,
    FieldLabel,
} from "@/components/ui/field"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

export interface SelectOption {
    value: string
    label: string
    disabled?: boolean
}

export interface SelectOptionGroup {
    label: string
    options: SelectOption[]
}

export interface SelectFieldProps {
    label?: string
    error?: string
    helperText?: string
    icon?: React.ElementType
    placeholder?: string
    options: Array<SelectOption | SelectOptionGroup>
    name?: string
    value?: string
    defaultValue?: string
    onValueChange?: (value: string) => void
    onBlur?: React.FocusEventHandler<HTMLButtonElement>
    required?: boolean
    disabled?: boolean
    hideLabel?: boolean
    orientation?: React.ComponentProps<typeof Field>["orientation"]
    className?: string
    triggerClassName?: string
    "aria-label"?: string
    "aria-labelledby"?: string
}

const isGroup = (
    item: SelectOption | SelectOptionGroup
): item is SelectOptionGroup => "options" in item

const renderOption = (option: SelectOption) => (
    <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
        {option.label}
    </SelectItem>
)

const SelectField = memo(
    forwardRef<HTMLButtonElement, SelectFieldProps>(function SelectField(
        {
            label,
            error,
            helperText,
            icon: Icon,
            placeholder = "Select an option",
            options,
            name,
            value,
            defaultValue,
            onValueChange,
            onBlur,
            required,
            disabled,
            hideLabel,
            orientation,
            className,
            triggerClassName,
            "aria-label": ariaLabel,
            "aria-labelledby": ariaLabelledBy,
        },
        ref
    ) {
        const id = useId()
        const helperId = `${id}-helper`
        const errorId = `${id}-error`

        useEffect(() => {
            if (
                import.meta.env.DEV &&
                !label &&
                !ariaLabel &&
                !ariaLabelledBy
            ) {
                console.warn(
                    "SelectField: provide `label`, `aria-label` or `aria-labelledby` so the form has an accessible name."
                )
            }
        }, [label, ariaLabel, ariaLabelledBy])

        const items = useMemo(
            () =>
                options
                    .flatMap((item) => (isGroup(item) ? item.options : [item]))
                    .map(({ value, label }) => ({ value, label })),
            [options]
        )

        const handleValueChange = useCallback(
            (next: string | null) => onValueChange?.(next ?? ""),
            [onValueChange]
        )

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
                    <Select
                        name={name}
                        items={items}
                        value={value === undefined ? undefined : value || null}
                        defaultValue={defaultValue || undefined}
                        onValueChange={handleValueChange}
                        required={required}
                        disabled={disabled}
                    >
                        <SelectTrigger
                            ref={ref}
                            id={id}
                            onBlur={onBlur}
                            aria-label={ariaLabel}
                            aria-labelledby={ariaLabelledBy}
                            aria-invalid={hasError || undefined}
                            aria-describedby={describedBy}
                            aria-required={required || undefined}
                            className={cn("h-10! w-full rounded-md border-border bg-background!", triggerClassName)}
                        >
                            <span className="flex min-w-0 flex-1 items-center gap-2">
                                {Icon && (
                                    <Icon
                                        aria-hidden="true"
                                        className="size-4 shrink-0 text-muted-foreground"
                                    />
                                )}
                                <SelectValue placeholder={placeholder} />
                            </span>
                        </SelectTrigger>

                        <SelectContent
                            side="bottom"
                            align="start"
                            className="rounded-md border border-border bg-popover p-1.5 shadow-md [&_[data-slot=select-item]]:rounded-sm [&_[data-slot=select-item]]:py-2 [&_[role=listbox]]:flex [&_[role=listbox]]:flex-col [&_[role=listbox]]:gap-1"
                            sideOffset={4}
                            alignItemWithTrigger={false}
                        >
                            {options.map((item) =>
                                isGroup(item) ? (
                                    <SelectGroup key={item.label}>
                                        <SelectLabel>{item.label}</SelectLabel>
                                        {item.options.map(renderOption)}
                                    </SelectGroup>
                                ) : (
                                    renderOption(item)
                                )
                            )}
                        </SelectContent>
                    </Select>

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

SelectField.displayName = "SelectField"

export { SelectField }