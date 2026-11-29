import type { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";
import { ValidationError } from "../errors.js";

interface Schema {
  body?: ZodType;
  params?: ZodType;
}

export const validate =
  (schemas: Schema) => (req: Request, res: Response, next: NextFunction) => {
    const issues: { path: string; message: string }[] = [];

    for (const part of ["params", "body"] as const) {
      const schema = schemas[part];
      if (!schema) continue;
      const result = schema.safeParse(req[part]);
      if (result.success) {
        req[part] = result.data;
      } else {
        issues.push(
          ...result.error.issues.map((i) => ({
            path: `${part}.${i.path.join(".")}`,
            message: i.message,
          })),
        );
      }
    }

    if (issues.length) throw new ValidationError(issues);
    next();
  };
