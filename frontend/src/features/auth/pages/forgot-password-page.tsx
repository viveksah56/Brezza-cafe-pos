import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import { PasswordField } from "@/components/shared/form/password-field";
import { TextField } from "@/components/shared/form/text-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { requestPasswordReset, resetPassword } from "../api/auth.api";
import { AuthSplitShell } from "../components/auth-split-shell";
import {
  type ForgotPasswordEmailValues,
  forgotPasswordEmailSchema,
  type ResetPasswordValues,
  resetPasswordSchema,
} from "../schemas/forgot-password.schema";

const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get("token") ?? "";
  const [step, setStep] = useState<"request" | "reset" | "done">(
    initialToken ? "reset" : "request",
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [devResetToken, setDevResetToken] = useState<string | null>(null);

  const emailForm = useForm<ForgotPasswordEmailValues>({
    resolver: zodResolver(forgotPasswordEmailSchema),
    defaultValues: { email: "" },
  });

  const resetForm = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      token: initialToken,
      newPassword: "",
      confirmPassword: "",
    },
  });

  const requestMutation = useMutation({
    mutationFn: requestPasswordReset,
    onSuccess: (data) => {
      setStatusMessage(data.message);
      if (data.devResetToken) {
        setDevResetToken(data.devResetToken);
        resetForm.setValue("token", data.devResetToken);
      }
      setStep("reset");
      notify.success("Recovery instructions issued");
    },
    onError: (error) => {
      notify.error(error.message || "Unable to process recovery request");
    },
  });

  const resetMutation = useMutation({
    mutationFn: (values: ResetPasswordValues) =>
      resetPassword({
        token: values.token,
        newPassword: values.newPassword,
      }),
    onSuccess: (data) => {
      setStatusMessage(data.message);
      setStep("done");
      notify.success("Password updated successfully");
    },
    onError: (error) => {
      notify.error(error.message || "Unable to reset password");
    },
  });

  return (
    <AuthSplitShell
      title={
        step === "done"
          ? "Password updated"
          : step === "reset"
            ? "Set a new password"
            : "Reset your password"
      }
      subtitle={
        step === "done"
          ? "Your account password has been changed and previous sessions were revoked."
          : step === "reset"
            ? "Enter your recovery token and choose a strong new password."
            : "Enter the email associated with your Brezza account to receive a recovery token."
      }
      footerLeft={
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-body-md text-foreground underline underline-offset-2 hover:text-primary-ink"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to Sign-In</span>
        </Link>
      }
    >
      {step === "request" ? (
        <form
          onSubmit={emailForm.handleSubmit((values) =>
            requestMutation.mutate(values),
          )}
          noValidate
          className="flex flex-col gap-4"
        >
          <TextField
            label="Account email"
            type="email"
            icon={Mail}
            placeholder="name@brezza.np"
            autoComplete="email"
            error={emailForm.formState.errors.email?.message}
            required
            {...emailForm.register("email")}
          />

          <Button
            type="submit"
            disabled={requestMutation.isPending}
            className="h-11 w-full gap-2 rounded-full bg-primary text-label-lg text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
          >
            <span>
              {requestMutation.isPending
                ? "Sending recovery token..."
                : "Send Recovery Token"}
            </span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </form>
      ) : null}

      {step === "reset" ? (
        <div className="flex flex-col gap-4">
          {statusMessage ? (
            <Alert>
              <AlertTitle>Recovery token issued</AlertTitle>
              <AlertDescription className="flex flex-col gap-2">
                <span>{statusMessage}</span>
                {devResetToken ? (
                  <span className="text-body-sm text-muted-foreground">
                    Local dev mode: recovery token pre-filled below.
                  </span>
                ) : null}
              </AlertDescription>
            </Alert>
          ) : null}

          <form
            onSubmit={resetForm.handleSubmit((values) =>
              resetMutation.mutate(values),
            )}
            noValidate
            className="flex flex-col gap-4"
          >
            <TextField
              label="Recovery Token"
              icon={KeyRound}
              placeholder="Paste your 15-minute recovery token"
              error={resetForm.formState.errors.token?.message}
              required
              {...resetForm.register("token")}
            />

            <PasswordField
              label="New Password"
              icon={Lock}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              error={resetForm.formState.errors.newPassword?.message}
              required
              {...resetForm.register("newPassword")}
            />

            <PasswordField
              label="Confirm New Password"
              icon={Lock}
              placeholder="Repeat new password"
              autoComplete="new-password"
              error={resetForm.formState.errors.confirmPassword?.message}
              required
              {...resetForm.register("confirmPassword")}
            />

            <Button
              type="submit"
              disabled={resetMutation.isPending}
              className="h-11 w-full gap-2 rounded-full bg-primary text-label-lg text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
            >
              <span>
                {resetMutation.isPending
                  ? "Updating password..."
                  : "Update Password"}
              </span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={() => setStep("request")}
              className="h-10 w-full rounded-full"
            >
              Request another token
            </Button>
          </form>
        </div>
      ) : null}

      {step === "done" ? (
        <div className="flex flex-col gap-4">
          <Alert>
            <CheckCircle2 className="size-4" aria-hidden="true" />
            <AlertTitle>Password reset complete</AlertTitle>
            <AlertDescription>
              {statusMessage ??
                "You can now sign in with your new password."}
            </AlertDescription>
          </Alert>

          <Button
            type="button"
            onClick={() => navigate("/")}
            className="h-11 w-full gap-2 rounded-full bg-primary text-label-lg text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
          >
            <span>Return to Sign-In</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      ) : null}
    </AuthSplitShell>
  );
};

export default ForgotPasswordPage;
