import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { ArrowRight, Lock, Mail } from "lucide-react";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import { PasswordField } from "@/components/shared/form/password-field";
import { TextField } from "@/components/shared/form/text-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context";
import { getDefaultRouteForRole } from "@/lib/rbac";
import { loginWithPassword } from "../api/auth.api";
import { loginSchema, type LoginFormValues } from "../schemas/login.schema";

export function LoginForm() {
  const navigate = useNavigate();
  const { isAuthenticated, authChecked, user, setSession } = useAuth();

  const userRole = user?.canonicalRole ?? user?.role;

  useEffect(() => {
    if (authChecked && isAuthenticated && userRole) {
      navigate(getDefaultRouteForRole(userRole), { replace: true });
    }
  }, [authChecked, isAuthenticated, userRole, navigate]);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
  });

  const loginMutation = useMutation({
    mutationFn: loginWithPassword,
    onSuccess: (data) => {
      setSession({ user: data.user, tenant: data.tenant });
      notify.success(`Welcome back, ${data.user.name}`);
      navigate(
        getDefaultRouteForRole(data.user.canonicalRole ?? data.user.role),
      );
    },
    onError: (error) => {
      notify.error(error.message || "Unable to sign in");
    },
  });

  const onSubmit = (values: LoginFormValues) => {
    loginMutation.mutate(values);
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-4"
    >
      <TextField
        label="Email address"
        type="email"
        icon={Mail}
        placeholder="name@brezza.np"
        autoComplete="email"
        error={errors.email?.message}
        required
        {...register("email")}
      />

      <PasswordField
        label="Password"
        icon={Lock}
        placeholder="••••••••"
        autoComplete="current-password"
        error={errors.password?.message}
        required
        {...register("password")}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <Controller
          control={control}
          name="rememberMe"
          render={({ field }) => (
            <div className="flex items-center gap-2">
              <Checkbox
                id="remember-me"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(Boolean(checked))}
              />
              <Label
                htmlFor="remember-me"
                className="cursor-pointer text-body-md text-foreground"
              >
                Remember me for 30 days
              </Label>
            </div>
          )}
        />

        <Link
          to="/forgot-password"
          className="text-label-md text-foreground underline underline-offset-2 transition-colors hover:text-primary-ink"
        >
          Forgot your password?
        </Link>
      </div>

      <Button
        type="submit"
        disabled={loginMutation.isPending}
        className="mt-1 h-11 w-full gap-2 rounded-full bg-primary text-label-lg text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
      >
        <span>
          {loginMutation.isPending ? "Signing in..." : "Sign in to Web Terminal"}
        </span>
        <ArrowRight className="size-4" aria-hidden="true" />
      </Button>
    </form>
  );
}
