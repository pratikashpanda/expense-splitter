declare global {
  namespace Express {
    interface Request {
      user?: { id: number };
      idempotencyKey?: string;
    }
  }
}
export {};
