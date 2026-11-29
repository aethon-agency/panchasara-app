import { Request, Response, NextFunction } from "express";
import { verifyToken } from "../services/jwt.js";
import { supabase } from "../database/index.js";
import { TABLE_NAME } from "./constant.js";

export interface UserPayload {
  id: string;
  mobileNumber: string;
}

export interface AuthRequest extends Request {
  user: UserPayload;
}

export const middleware = (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res
        .status(401)
        .json({ success: false, error: "No token provided" });
    }

    const decoded = verifyToken(token);

    if (!decoded || !decoded.id) {
      return res
        .status(401)
        .json({ success: false, error: "Invalid token payload" });
    }

    (req as AuthRequest).user = {
      id: decoded.id,
      mobileNumber: decoded.mobileNumber,
    };
    next();
  } catch (error: any) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ success: false, error: "Token expired" });
    }
    return res.status(401).json({ success: false, error: "Invalid token" });
  }
};

/**
 * Use after `middleware`: lets the request through only if the logged-in user
 * is an admin (checked against the DB, not the token, so revoking is instant).
 */
export const requireAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = (req as AuthRequest).user?.id;
    const { data, error } = await supabase
      .from(TABLE_NAME.USERS)
      .select("is_admin")
      .eq("id", userId)
      .single();
    if (error || !data?.is_admin) {
      return res.status(403).json({ success: false, error: "Admin only" });
    }
    next();
  } catch {
    return res.status(403).json({ success: false, error: "Admin only" });
  }
};
