import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowRight,
  Building2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Store,
  User,
} from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import { PasswordField } from "@/components/shared/form/password-field";
import { TextField } from "@/components/shared/form/text-field";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context";
import { getDefaultRouteForRole } from "@/lib/rbac";
import { registerTenant } from "../api/auth.api";
import { AuthSplitShell } from "../components/auth-split-shell";
import {
  type RegisterFormValues,
  registerSchema,
} from "../schemas/register.schema";

const RegisterPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, authChecked, user, setSession } = useAuth();
  const userRole = user?.canonicalRole ?? user?.role;

  useEffect(() => {
    if (authChecked && isAuthenticated && userRole) {
      navigate(getDefaultRouteForRole(userRole), { replace: true });
    }
  }, [authChecked, isAuthenticated, userRole, navigate]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      businessName: "",
      ownerName: "",
      email: "",
      phone: "",
      outletName: "",
      outletAddress: "",
      panVatNo: "",
      password: "",
      confirmPassword: "",
    },
  });

  const registerMutation = useMutation({
    mutationFn: (values: RegisterFormValues) =>
      registerTenant({
        businessName: values.businessName,
        ownerName: values.ownerName,
        email: values.email,
        phone: values.phone || undefined,
        password: values.password,
        outletName: values.outletName,
        outletAddress: values.outletAddress || undefined,
        panVatNo: values.panVatNo || undefined,
      }),
    onSuccess: (data) => {
      setSession({ user: data.user, tenant: data.tenant });
      notify.success(`Welcome to Brezza, ${data.user.name}`);
      navigate(
        getDefaultRouteForRole(data.user.canonicalRole ?? data.user.role),
      );
    },
    onError: (error) => {
      notify.error(error.message || "Unable to create account");
    },
  });

  return (
    <AuthSplitShell
      title="Create your café workspace"
      subtitle="Set up your café, primary outlet, and owner account in under a minute."
      footerLeft={
        <Link to="/" className="text-body-md text-muted-foreground">
          Already have an account?{" "}
          <span className="text-label-md text-foreground underline underline-offset-2 hover:text-primary-ink">
            Sign in
          </span>
        </Link>
      }
    >
      <form
        onSubmit={handleSubmit((values) => registerMutation.mutate(values))}
        noValidate
        className="flex flex-col gap-3.5"
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <TextField
            label="Café / Business Name"
            icon={Building2}
            placeholder="Himalayan Roast Café"
            error={errors.businessName?.message}
            required
            {...register("businessName")}
          />
          <TextField
            label="Owner Full Name"
            icon={User}
            placeholder="Aarav Shrestha"
            autoComplete="name"
            error={errors.ownerName?.message}
            required
            {...register("ownerName")}
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <TextField
            label="Work Email"
            type="email"
            icon={Mail}
            placeholder="owner@yourcafe.np"
            autoComplete="email"
            error={errors.email?.message}
            required
            {...register("email")}
          />
          <TextField
            label="Phone (optional)"
            type="tel"
            icon={Phone}
            placeholder="+977 9800000000"
            autoComplete="tel"
            error={errors.phone?.message}
            {...register("phone")}
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <TextField
            label="Primary Branch Name"
            icon={Store}
            placeholder="Thamel Flagship"
            error={errors.outletName?.message}
            required
            {...register("outletName")}
          />
          <TextField
            label="Branch Address (optional)"
            icon={MapPin}
            placeholder="Kathmandu"
            error={errors.outletAddress?.message}
            {...register("outletAddress")}
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <PasswordField
            label="Password"
            icon={Lock}
            placeholder="At least 8 characters"
            autoComplete="new-password"
            error={errors.password?.message}
            required
            {...register("password")}
          />
          <PasswordField
            label="Confirm Password"
            icon={Lock}
            placeholder="Repeat password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            required
            {...register("confirmPassword")}
          />
        </div>

        <Button
          type="submit"
          disabled={registerMutation.isPending}
          className="mt-1 h-11 w-full gap-2 rounded-full bg-primary text-label-lg text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
        >
          <span>
            {registerMutation.isPending
              ? "Creating workspace..."
              : "Create Café Account"}
          </span>
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      </form>
    </AuthSplitShell>
  );
};

export default RegisterPage;
