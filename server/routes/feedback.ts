import express, { Request, Response } from "express";
import { supabase } from "../database/index.js";
import { TABLE_NAME } from "../util/constant.js";
import { AuthRequest, middleware, requireAdmin } from "../util/middleware.js";

const router = express.Router();

const TYPES = ["suggestion", "feedback"] as const;
const MAX_LENGTH = 2000;

// POST /feedbacks - any logged-in user submits a suggestion or feedback.
// Body: { message: string, type?: "suggestion" | "feedback" } — the app only
// sends a message; type defaults to "suggestion".
router.post("/", middleware, async (req: Request, res: Response) => {
  try {
    const userId = (req as AuthRequest).user.id;
    const { type = "suggestion", message } = req.body as {
      type?: string;
      message?: string;
    };
    const text = (message || "").trim();

    if (!TYPES.includes(type as (typeof TYPES)[number])) {
      return res
        .status(400)
        .json({ success: false, message: "type must be suggestion or feedback" });
    }
    if (text.length < 5) {
      return res
        .status(400)
        .json({ success: false, message: "Message is too short" });
    }
    if (text.length > MAX_LENGTH) {
      return res
        .status(400)
        .json({ success: false, message: "Message is too long" });
    }

    // Snapshot who sent it so the admin list doesn't need a join.
    const { data: user } = await supabase
      .from(TABLE_NAME.USERS)
      .select("firstname, lastname, mobilenumber")
      .eq("id", userId)
      .single();

    const userName = [user?.firstname, user?.lastname]
      .filter(Boolean)
      .join(" ")
      .trim();

    const { data, error } = await supabase
      .from(TABLE_NAME.FEEDBACKS)
      .insert([
        {
          user_id: String(userId),
          user_name: userName || null,
          mobile_number:
            user?.mobilenumber || (req as AuthRequest).user.mobileNumber || null,
          type,
          message: text,
        },
      ])
      .select();

    if (error) throw new Error(error.message);
    res.status(201).json({ success: true, data: data?.[0] });
  } catch (error: any) {
    console.error("Error creating feedback:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to submit feedback",
    });
  }
});

// GET /feedbacks - admin: list all, newest first.
router.get("/", middleware, requireAdmin, async (_req, res: Response) => {
  try {
    const { data, error } = await supabase
      .from(TABLE_NAME.FEEDBACKS)
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    res.json({ success: true, data: data || [] });
  } catch (error: any) {
    console.error("Error fetching feedbacks:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch feedbacks",
    });
  }
});

// PATCH /feedbacks/:id - admin: mark read/unread. Body: { is_read: boolean }
router.patch(
  "/:id",
  middleware,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { is_read } = req.body as { is_read?: boolean };
      if (typeof is_read !== "boolean") {
        return res
          .status(400)
          .json({ success: false, message: "is_read must be a boolean" });
      }

      const { data, error } = await supabase
        .from(TABLE_NAME.FEEDBACKS)
        .update({ is_read })
        .eq("id", id)
        .select();

      if (error) throw new Error(error.message);
      res.json({ success: true, data: data?.[0] });
    } catch (error: any) {
      console.error("Error updating feedback:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to update feedback",
      });
    }
  },
);

// DELETE /feedbacks/:id - admin: remove an entry.
router.delete(
  "/:id",
  middleware,
  requireAdmin,
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { error } = await supabase
        .from(TABLE_NAME.FEEDBACKS)
        .delete()
        .eq("id", id);

      if (error) throw new Error(error.message);
      res.json({ success: true });
    } catch (error: any) {
      console.error("Error deleting feedback:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to delete feedback",
      });
    }
  },
);

export default router;
