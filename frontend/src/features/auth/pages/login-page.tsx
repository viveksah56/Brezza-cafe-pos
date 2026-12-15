import { Link } from "react-router-dom";
import { AuthSplitShell } from "../components/auth-split-shell";
import { LoginForm } from "../components/login-form";

const LoginPage = () => {
  return (
    <AuthSplitShell
      title="Brezza Staff Sign-In"
      subtitle="Enter your email and password to sign in to your workspace."
      footerLeft={
        <Link to="/register" className="text-body-md text-muted-foreground">
          New here?{" "}
          <span className="text-label-md text-foreground underline underline-offset-2 hover:text-primary-ink">
            Create an account
          </span>
        </Link>
      }
    >
      <LoginForm />
    </AuthSplitShell>
  );
};

export default LoginPage;
