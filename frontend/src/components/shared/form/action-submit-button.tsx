import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

type ActionSubmitButtonProps = Omit<
  ComponentProps<typeof Button>,
  "type" | "children"
> & {
  children: ReactNode;
  pendingLabel: ReactNode;
};

/**
 * Reusable React 19 Form Action submit button powered by `useFormStatus`.
 * Must be rendered inside a `<form action={...}>` element.
 */
export function ActionSubmitButton({
  children,
  pendingLabel,
  disabled,
  ...props
}: ActionSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <Button
      {...props}
      type="submit"
      disabled={disabled || pending}
      aria-busy={pending}
    >
      {pending ? pendingLabel : children}
    </Button>
  );
}
