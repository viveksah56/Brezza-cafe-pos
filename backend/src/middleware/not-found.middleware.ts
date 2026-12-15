import type { RequestHandler } from "express";
import { AppError } from "@/error/app-error.js";

export const notFoundMiddleware: RequestHandler = (req, _res, next) => {
  next(
    new AppError("ROUTE_NOT_FOUND", {
      message: `Route ${req.method} ${req.originalUrl.split("?")[0]} not found`,
    }),
  );
};
