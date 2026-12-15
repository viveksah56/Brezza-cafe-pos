
'use client'
import * as React from "react"
import { forwardRef, memo, useCallback, useEffect, useId, useRef, useState } from "react"
import { Minus, Plus } from "lucide-react"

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
    InputGroupText,
    InputGroupTextarea,
} from "@/components/ui/input-group"

const DEFAULT_LABELS = {
    remaining: (count: number) => `${count} characters remaining`,
    increase: "Increase value",
    decrease: "Decrease value",
}

const BLOCKED_NUMBER_KEYS = new Set(["e", "E", "+"])

interface CommonProps {
    label?: string
    error?: string
    helperText?: string
    icon?: React.ElementType
    endIcon?: React.ElementType
    startText?: React.ReactNode
    endText?: React.ReactNode
    required?: boolean
    hideLabel?: boolean
    showCount?: boolean
    stepper?: boolean
    resize?: "none" | "vertical" | "auto"
    orientation?: React.ComponentProps<typeof Field>["orientation"]
    labels?: Partial<typeof DEFAULT_LABELS>
    className?: string
}

type NativeInputProps = Omit<
    React.ComponentPropsWithoutRef<"input">,
    keyof CommonProps | "id" | "type"
> & {
    type?: Exclude<React.HTMLInputTypeAttribute, "password">
}

type NativeTextareaProps = Omit<
    React.ComponentPropsWithoutRef<"textarea">,
    keyof CommonProps | "id"
>

type SharedNative = {
    type?: string
    value?: string | number | readonly string[]
    defaultValue?: string | number | readonly string[]
    maxLength?: number
    min?: number | string
    disabled?: boolean
    readOnly?: boolean
    "aria-label"?: string
    "aria-labelledby"?: string
}

type ChangeHandler = React.ChangeEventHandler<
    HTMLInputElement | HTMLTextAreaElement
>

export type InputFieldProps = CommonProps &
    NativeInputProps & { textarea?: false }

export type TextareaFieldProps = CommonProps &
    NativeTextareaProps & { textarea: true }

export type TextInputFieldProps = InputFieldProps | TextareaFieldProps

const RESIZE_CLASS = {
    none: "resize-none",
    vertical: "resize-y",
    auto: "resize-none form-sizing-content max-h-64 overflow-y-auto",
} as const

const NUMBER_CLASS =
    "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"

const TextField = memo(
    forwardRef<HTMLInputElement | HTMLTextAreaElement, TextInputFieldProps>(
        function TextInputField(props, ref) {
            const {
                label,
                error,
                helperText,
                icon: StartIcon,
                endIcon: EndIcon,
                startText,
                endText,
                required,
                hideLabel,
                showCount,
                stepper,
                resize = "vertical",
                orientation,
                labels,
                className,
                textarea,
                onChange,
                ...rest
            } = props

            const native = rest as SharedNative
            const inputNative = rest as NativeInputProps
            const t = labels ? { ...DEFAULT_LABELS, ...labels } : DEFAULT_LABELS

            const id = useId()
            const helperId = `${id}-helper`
            const errorId = `${id}-error`

            const ariaLabel = native["aria-label"]
            const ariaLabelledBy = native["aria-labelledby"]

            useEffect(() => {
                if (
                    import.meta.env.DEV &&
                    !label &&
                    !ariaLabel &&
                    !ariaLabelledBy
                ) {
                    console.warn(
                        "TextField: provide `label`, `aria-label` or `aria-labelledby` so the form has an accessible name."
                    )
                }
            }, [label, ariaLabel, ariaLabelledBy])

            const isNumber = !textarea && native.type === "number"
            const showStepper = isNumber && Boolean(stepper)
            const inactive = native.disabled || native.readOnly

            const innerRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)
            const setRefs = useCallback(
                (node: HTMLInputElement | HTMLTextAreaElement | null) => {
                    innerRef.current = node
                    if (typeof ref === "function") ref(node)
                    else if (ref) ref.current = node
                },
                [ref]
            )

            const stepBy = useCallback((direction: 1 | -1) => {
                const el = innerRef.current
                if (!(el instanceof HTMLInputElement) || el.disabled || el.readOnly) return
                try {
                    if (direction === 1) el.stepUp()
                    else el.stepDown()
                } catch {
                    return
                }
                el.dispatchEvent(new Event("input", { bubbles: true }))
            }, [])
            const increment = useCallback(() => stepBy(1), [stepBy])
            const decrement = useCallback(() => stepBy(-1), [stepBy])

            const { onKeyDown, onWheel } = inputNative
            const min = native.min

            const handleKeyDown = useCallback(
                (e: React.KeyboardEvent<HTMLInputElement>) => {
                    if (
                        BLOCKED_NUMBER_KEYS.has(e.key) ||
                        (e.key === "-" && min !== undefined && Number(min) >= 0)
                    ) {
                        e.preventDefault()
                    }
                    onKeyDown?.(e)
                },
                [min, onKeyDown]
            )

            const handleWheel = useCallback(
                (e: React.WheelEvent<HTMLInputElement>) => {
                    e.currentTarget.blur()
                    onWheel?.(e)
                },
                [onWheel]
            )

            const hasError = Boolean(error)
            const describedBy = hasError
                ? errorId
                : helperText
                    ? helperId
                    : undefined

            const max = native.maxLength
            const showCounter = Boolean(showCount) && typeof max === "number"
            const isControlled = native.value !== undefined

            const [uncontrolledLength, setUncontrolledLength] = useState(
                () => String(native.defaultValue ?? "").length
            )
            const currentLength = isControlled
                ? String(native.value).length
                : uncontrolledLength

            const handleChange = useCallback<ChangeHandler>(
                (e) => {
                    if (showCounter && !isControlled) {
                        setUncontrolledLength(e.target.value.length)
                    }
                    ; (onChange as ChangeHandler | undefined)?.(e)
                },
                [onChange, showCounter, isControlled]
            )

            const remaining = showCounter ? (max as number) - currentLength : 0
            const announce =
                showCounter &&
                remaining <= Math.max(10, Math.ceil((max as number) * 0.1))

            const counter = showCounter ? (
                <>
                    <InputGroupText aria-hidden="true" className="tabular-nums">
                        {currentLength}/{max}
                    </InputGroupText>
                    <span role="status" className="sr-only">
                        {announce ? t.remaining(remaining) : ""}
                    </span>
                </>
            ) : null

            const controlProps = {
                id,
                required,
                onChange: handleChange,
                "aria-invalid": hasError || undefined,
                "aria-describedby": describedBy,
            }

            const numberProps = isNumber
                ? {
                    inputMode: "decimal" as const,
                    onKeyDown: handleKeyDown,
                    onWheel: handleWheel,
                }
                : undefined

            const hasStart = Boolean(StartIcon || startText || showStepper)
            const hasEnd = Boolean(
                EndIcon || endText || showStepper || (counter && !textarea)
            )

            return (
                <Field
                    orientation={orientation}
                    data-invalid={hasError || undefined}
                    data-disabled={native.disabled || undefined}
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
                        <InputGroup className={cn("rounded-md border-border bg-background", textarea ? "h-auto" : "h-10")}>
                            {textarea ? (
                                <InputGroupTextarea
                                    ref={setRefs as React.Ref<HTMLTextAreaElement>}
                                    rows={3}
                                    {...(rest as NativeTextareaProps)}
                                    {...controlProps}
                                    className={cn("min-h-16", RESIZE_CLASS[resize])}
                                />
                            ) : (
                                <InputGroupInput
                                    ref={setRefs as React.Ref<HTMLInputElement>}
                                    {...inputNative}
                                    {...controlProps}
                                    {...numberProps}
                                    className={cn(
                                        "h-full",
                                        isNumber && NUMBER_CLASS,
                                        showStepper && "text-center tabular-nums"
                                    )}
                                />
                            )}

                            {hasStart && (
                                <InputGroupAddon
                                    align={textarea ? "block-start" : "inline-start"}
                                >
                                    {StartIcon && <StartIcon aria-hidden="true" />}
                                    {startText && <InputGroupText>{startText}</InputGroupText>}
                                    {showStepper && (
                                        <InputGroupButton
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            tabIndex={-1}
                                            onClick={decrement}
                                            disabled={inactive}
                                            aria-controls={id}
                                            aria-label={t.decrease}
                                        >
                                            <Minus aria-hidden="true" />
                                        </InputGroupButton>
                                    )}
                                </InputGroupAddon>
                            )}

                            {hasEnd && (
                                <InputGroupAddon align="inline-end">
                                    {counter}
                                    {endText && <InputGroupText>{endText}</InputGroupText>}
                                    {EndIcon && <EndIcon aria-hidden="true" />}
                                    {showStepper && (
                                        <InputGroupButton
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            tabIndex={-1}
                                            onClick={increment}
                                            disabled={inactive}
                                            aria-controls={id}
                                            aria-label={t.increase}
                                        >
                                            <Plus aria-hidden="true" />
                                        </InputGroupButton>
                                    )}
                                </InputGroupAddon>
                            )}

                            {textarea && counter && (
                                <InputGroupAddon align="block-end" className="justify-end">
                                    {counter}
                                </InputGroupAddon>
                            )}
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
        }
    )
)

TextField.displayName = "TextField"

export { TextField }