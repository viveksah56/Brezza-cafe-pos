'use client'
import * as React from "react"
import { forwardRef, memo, useCallback, useId, useMemo, useRef, useState } from "react"
import { Check, ChevronsUpDown } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command"
import {
    Field,
    FieldContent,
    FieldDescription,
    FieldError,
    FieldLabel,
} from "@/components/ui/field"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

export type SearchSelectValue = string | number

export interface SearchSelectOption<T extends SearchSelectValue = string> {
    value: T
    label: string
    disabled?: boolean
    keywords?: string[]
}

export interface SearchSelectOptionGroup<T extends SearchSelectValue = string> {
    label: string
    options: SearchSelectOption<T>[]
}

interface SearchSelectBaseProps<T extends SearchSelectValue> {
    label?: string
    error?: string
    helperText?: string
    icon?: React.ElementType
    placeholder?: string
    searchPlaceholder?: string
    emptyText?: string
    options: Array<SearchSelectOption<T> | SearchSelectOptionGroup<T>>
    name?: string
    maxVisible?: number
    onBlur?: React.FocusEventHandler<HTMLButtonElement>
    required?: boolean
    disabled?: boolean
    hideLabel?: boolean
    orientation?: React.ComponentProps<typeof Field>["orientation"]
    className?: string
    triggerClassName?: string
    contentClassName?: string
    "aria-label"?: string
    "aria-labelledby"?: string
}

interface SearchSelectSingleProps<T extends SearchSelectValue> {
    multiple?: false
    value?: T | null
    defaultValue?: T | null
    onValueChange?: (value: T | null) => void
}

interface SearchSelectMultiProps<T extends SearchSelectValue> {
    multiple: true
    value?: T[]
    defaultValue?: T[]
    onValueChange?: (value: T[]) => void
}

export type SearchSelectProps<T extends SearchSelectValue = string> =
    SearchSelectBaseProps<T> &
    (SearchSelectSingleProps<T> | SearchSelectMultiProps<T>)

const toKey = (value: SearchSelectValue) => String(value)

const isGroup = <T extends SearchSelectValue>(
    item: SearchSelectOption<T> | SearchSelectOptionGroup<T>
): item is SearchSelectOptionGroup<T> => "options" in item

const toArray = <T,>(input: T | T[] | null | undefined): T[] =>
    Array.isArray(input) ? input : input == null ? [] : [input]

interface OptionItemProps {
    itemKey: string
    label: string
    keywords?: string[]
    disabled?: boolean
    selected: boolean
    onSelect: (key: string) => void
}

const OptionItem = memo(function OptionItem({
    itemKey,
    label,
    keywords,
    disabled,
    selected,
    onSelect,
}: OptionItemProps) {
    return (
        <CommandItem
            value={itemKey}
            keywords={[label, ...(keywords ?? [])]}
            disabled={disabled}
            data-checked={selected || undefined}
            onSelect={() => onSelect(itemKey)}
        >
            <span className="min-w-0 flex-1 truncate">{label}</span>
            <Check
                aria-hidden="true"
                className={cn("size-4 shrink-0", selected ? "opacity-100" : "opacity-0")}
            />
        </CommandItem>
    )
})

function SearchSelectInner<T extends SearchSelectValue = string>(
    {
        label,
        error,
        helperText,
        icon: Icon,
        placeholder = "Select an option",
        searchPlaceholder = "Search...",
        emptyText = "No results found.",
        options,
        name,
        multiple = false,
        maxVisible = 2,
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
        contentClassName,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
    }: SearchSelectProps<T>,
    ref: React.ForwardedRef<HTMLButtonElement>
) {
    const id = useId()
    const helperId = `${id}-helper`
    const errorId = `${id}-error`
    const listId = `${id}-list`

    const [open, setOpen] = useState(false)
    const [innerValue, setInnerValue] = useState<T[]>(() =>
        toArray<T>(defaultValue as T | T[] | null | undefined)
    )
    const [triggerWidth, setTriggerWidth] = useState<number>()
    const triggerRef = useRef<HTMLButtonElement | null>(null)

    const isControlled = value !== undefined
    const selectedValues = useMemo(
        () => (isControlled ? toArray<T>(value as T | T[] | null) : innerValue),
        [isControlled, value, innerValue]
    )

    const optionByKey = useMemo(() => {
        const map = new Map<string, SearchSelectOption<T>>()
        for (const item of options) {
            if (isGroup(item)) {
                for (const option of item.options) map.set(toKey(option.value), option)
            } else {
                map.set(toKey(item.value), item)
            }
        }
        return map
    }, [options])

    const selectedKeys = useMemo(
        () => new Set(selectedValues.map(toKey)),
        [selectedValues]
    )

    const selectedOptions = useMemo(
        () =>
            selectedValues
                .map((item) => optionByKey.get(toKey(item)))
                .filter((option): option is SearchSelectOption<T> => Boolean(option)),
        [selectedValues, optionByKey]
    )

    const setRefs = useCallback(
        (node: HTMLButtonElement | null) => {
            triggerRef.current = node
            if (typeof ref === "function") ref(node)
            else if (ref) ref.current = node
        },
        [ref]
    )

    const handleOpenChange = useCallback((next: boolean) => {
        if (next) setTriggerWidth(triggerRef.current?.offsetWidth)
        setOpen(next)
    }, [])

    const handleSelect = useCallback(
        (key: string) => {
            const option = optionByKey.get(key)
            if (!option) return

            const exists = selectedKeys.has(key)
            let next: T[]
            if (multiple) {
                next = exists
                    ? selectedValues.filter((item) => toKey(item) !== key)
                    : [...selectedValues, option.value]
            } else {
                next = exists ? [] : [option.value]
            }

            if (!isControlled) setInnerValue(next)

            if (multiple) {
                ; (onValueChange as ((value: T[]) => void) | undefined)?.(next)
            } else {
                ; (onValueChange as ((value: T | null) => void) | undefined)?.(
                    next[0] ?? null
                )
                setOpen(false)
                triggerRef.current?.focus()
            }
        },
        [optionByKey, selectedKeys, selectedValues, multiple, isControlled, onValueChange]
    )

    const hasError = Boolean(error)
    const describedBy = hasError ? errorId : helperText ? helperId : undefined

    const renderedOptions = useMemo(
        () =>
            options.map((item) =>
                isGroup(item) ? (
                    <CommandGroup key={item.label} heading={item.label}>
                        {item.options.map((option) => {
                            const key = toKey(option.value)
                            return (
                                <OptionItem
                                    key={key}
                                    itemKey={key}
                                    label={option.label}
                                    keywords={option.keywords}
                                    disabled={option.disabled}
                                    selected={selectedKeys.has(key)}
                                    onSelect={handleSelect}
                                />
                            )
                        })}
                    </CommandGroup>
                ) : (
                    <OptionItem
                        key={toKey(item.value)}
                        itemKey={toKey(item.value)}
                        label={item.label}
                        keywords={item.keywords}
                        disabled={item.disabled}
                        selected={selectedKeys.has(toKey(item.value))}
                        onSelect={handleSelect}
                    />
                )
            ),
        [options, selectedKeys, handleSelect]
    )

    const visibleOptions = selectedOptions.slice(0, maxVisible)
    const hiddenCount = selectedOptions.length - visibleOptions.length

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
                <Popover open={open} onOpenChange={handleOpenChange}>
                    <PopoverTrigger
                        ref={setRefs}
                        id={id}
                        type="button"
                        role="combobox"
                        disabled={disabled}
                        onBlur={onBlur}
                        aria-label={ariaLabel}
                        aria-labelledby={ariaLabelledBy}
                        aria-expanded={open}
                        aria-haspopup="listbox"
                        aria-controls={open ? listId : undefined}
                        aria-invalid={hasError || undefined}
                        aria-describedby={describedBy}
                        aria-required={required || undefined}
                        className={cn(
                            buttonVariants({ variant: "outline" }),
                            "h-auto min-h-10 w-full min-w-0 justify-between gap-2 rounded-md border-border bg-background px-3 font-normal",
                            selectedOptions.length === 0 && "text-muted-foreground",
                            hasError && "border-destructive",
                            triggerClassName
                        )}
                    >
                        <span className="flex min-w-0 flex-1 items-center gap-2">
                            {Icon && (
                                <Icon
                                    aria-hidden="true"
                                    className="size-4 shrink-0 text-muted-foreground"
                                />
                            )}
                            {selectedOptions.length === 0 ? (
                                <span className="truncate">{placeholder}</span>
                            ) : multiple ? (
                                <span className="flex min-w-0 flex-wrap items-center gap-1">
                                    {visibleOptions.map((option) => (
                                        <Badge
                                            key={toKey(option.value)}
                                            variant="secondary"
                                            className="max-w-32 truncate font-normal"
                                        >
                                            {option.label}
                                        </Badge>
                                    ))}
                                    {hiddenCount > 0 && (
                                        <Badge variant="outline" className="font-normal">
                                            +{hiddenCount}
                                        </Badge>
                                    )}
                                </span>
                            ) : (
                                <span className="truncate">{selectedOptions[0].label}</span>
                            )}
                        </span>
                        <ChevronsUpDown
                            aria-hidden="true"
                            className="size-4 shrink-0 text-muted-foreground"
                        />
                    </PopoverTrigger>

                    <PopoverContent
                        align="start"
                        sideOffset={4}
                        style={{ width: triggerWidth }}
                        className={cn(
                            "max-w-[calc(100vw-2rem)] min-w-48 p-0",
                            contentClassName
                        )}
                    >
                        <Command>
                            <CommandInput placeholder={searchPlaceholder} />
                            <CommandList
                                id={listId}
                                aria-multiselectable={multiple || undefined}
                                className="max-h-60 sm:max-h-72"
                            >
                                <CommandEmpty>{emptyText}</CommandEmpty>
                                {renderedOptions}
                            </CommandList>
                        </Command>
                    </PopoverContent>
                </Popover>

                {name &&
                    (multiple ? (
                        selectedValues.map((item) => (
                            <input
                                key={toKey(item)}
                                type="hidden"
                                name={name}
                                value={toKey(item)}
                            />
                        ))
                    ) : (
                        <input
                            type="hidden"
                            name={name}
                            value={selectedValues[0] === undefined ? "" : toKey(selectedValues[0])}
                        />
                    ))}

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

const SearchSelect = memo(forwardRef(SearchSelectInner)) as <
    T extends SearchSelectValue = string,
>(
    props: SearchSelectProps<T> & { ref?: React.Ref<HTMLButtonElement> }
) => React.ReactElement

    ; (SearchSelect as unknown as { displayName: string }).displayName = "SearchSelect"

export { SearchSelect }