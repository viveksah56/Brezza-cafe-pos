import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";

const REQUEST_ID_HEADER = "x-request-id";
const SAFE_REQUEST_ID = /^[A-Za-z0-9._-]{8,100}$/;

export const requestIdMiddleware: RequestHandler = (req, res, next) => {
    const incoming = req.header(REQUEST_ID_HEADER);
    const id = incoming && SAFE_REQUEST_ID.test(incoming) ? incoming : randomUUID();

    res.locals.requestId = id;
    res.setHeader(REQUEST_ID_HEADER, id);

    next();
};