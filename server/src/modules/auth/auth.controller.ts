import type { CookieOptions, Request, Response } from "express";
import { config } from "../../config.js";
import type { LoginInput, RegisterInput } from "./auth.schemas.js";
import { authService } from "./auth.service.js";
import { SESSION_DAYS } from "./sessions.repository.js";

const COOKIE_NAME = "refreshToken";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: config.NODE_ENV === "production",
  sameSite: "strict",
};

const setRefreshCookie = (res: Response, token: string) => {
  res.cookie(COOKIE_NAME, token, {
    ...cookieOptions,
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
};

export const authController = {
  register: async (req: Request<{}, {}, RegisterInput>, res: Response) => {
    res.status(201).json(await authService.register(req.body));
  },

  login: async (req: Request<{}, {}, LoginInput>, res: Response) => {
    const { accessToken, refreshToken } = await authService.login(req.body);
    setRefreshCookie(res, refreshToken);
    res.json({ accessToken });
  },

  refresh: async (req: Request, res: Response) => {
    const { accessToken, refreshToken } = await authService.refresh(
      req.cookies[COOKIE_NAME],
    );
    if (refreshToken) setRefreshCookie(res, refreshToken);
    res.json({ accessToken });
  },

  logout: async (req: Request, res: Response) => {
    await authService.logout(req.cookies[COOKIE_NAME]);
    res.clearCookie(COOKIE_NAME, cookieOptions);
    res.status(204).end();
  },
};
