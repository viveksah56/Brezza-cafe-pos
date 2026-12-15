import { Router } from "express";
import { requireAuth } from "@/middleware/auth.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import {
  csrfHandler,
  forgotPasswordHandler,
  loginHandler,
  logoutHandler,
  meHandler,
  pinLoginHandler,
  refreshHandler,
  registerHandler,
  resetPasswordHandler,
} from "../controller/auth.controller.js";
import {
  forgotPasswordSchema,
  loginSchema,
  logoutSchema,
  pinLoginSchema,
  refreshTokenSchema,
  registerTenantSchema,
  resetPasswordSchema,
} from "../schema/auth.schema.js";

export const authRouter = Router();

authRouter.post(
  "/register",
  validateRequest({ body: registerTenantSchema }),
  registerHandler,
);

authRouter.post(
  "/login",
  validateRequest({ body: loginSchema }),
  loginHandler,
);

authRouter.post(
  "/forgot-password",
  validateRequest({ body: forgotPasswordSchema }),
  forgotPasswordHandler,
);

authRouter.post(
  "/reset-password",
  validateRequest({ body: resetPasswordSchema }),
  resetPasswordHandler,
);

authRouter.post(
  "/pin-login",
  validateRequest({ body: pinLoginSchema }),
  pinLoginHandler,
);

authRouter.post(
  "/refresh",
  validateRequest({ body: refreshTokenSchema }),
  refreshHandler,
);

authRouter.post(
  "/logout",
  validateRequest({ body: logoutSchema }),
  logoutHandler,
);

authRouter.get("/csrf", csrfHandler);
authRouter.get("/me", requireAuth, meHandler);
