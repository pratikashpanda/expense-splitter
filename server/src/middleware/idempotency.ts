import type { NextFunction, Request, Response } from "express";
import { ValidationError } from "../errors.js";

const KEY_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

export function requireIdempotencyKey(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const key = req.header("Idempotency-Key");
  if (!key || !KEY_PATTERN.test(key)) {
    throw new ValidationError([
      {
        path: "header.Idempotency-Key",
        message: "Required, 8-64 characters of letters, digits, '_' or '-'",
      },
    ]);
  }
  req.idempotencyKey = key;
  next();
}
