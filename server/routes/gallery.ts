import express from "express";
import { supabase } from "../database/index.js";
import { notifyAllUsers } from "../services/notification.js";
import { middleware } from "../util/middleware.js";
import { deleteObject, keyFromPublicUrl } from "../services/r2.js";

const router = express.Router();

// POST / - Create a new gallery entry
router.post("/", async (req, res) => {
  try {
    const { title, month, year, images } = req.body;

    if (!title || !month || !year || !images || !Array.isArray(images)) {
      return res.status(400).json({
        success: false,
        message: "Title, month, year, and images array are required",
      });
    }

    if (images.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one image is required",
      });
    }

    const { data, error } = await supabase
      .from("galleries")
      .insert([
        {
          title,
          month: parseInt(month),
          year: parseInt(year),
          images,
        },
      ])
      .select();

    if (error) {
      console.error("Supabase error:", error);
      throw new Error(error.message);
    }

    notifyAllUsers({
      title: "નવી ગેલેરી / New Gallery",
      body: title,
      data: { type: "gallery", id: data?.[0]?.id },
    });

    res.status(201).json({ success: true, data });
  } catch (error: any) {
    console.error("Error creating gallery:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
    });
  }
});

// GET / - Fetch all galleries
router.get("/", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("galleries")
      .select("*")
      .order("year", { ascending: false })
      .order("month", { ascending: false });

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("Error fetching galleries:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch galleries",
    });
  }
});

// PUT /:id - update an album's title/month/year/images (images in display
// order). Photos dropped from the album are deleted from R2.
router.put("/:id", middleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, month, year, images } = req.body;

    if (!title || !month || !year || !Array.isArray(images)) {
      return res.status(400).json({
        success: false,
        message: "Title, month, year, and images array are required",
      });
    }
    if (images.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one image is required",
      });
    }

    const { data: existing, error: fetchError } = await supabase
      .from("galleries")
      .select("images")
      .eq("id", id)
      .single();
    if (fetchError) throw new Error(fetchError.message);

    const { data, error } = await supabase
      .from("galleries")
      .update({
        title,
        month: parseInt(month),
        year: parseInt(year),
        images,
      })
      .eq("id", id)
      .select();
    if (error) throw new Error(error.message);

    const kept = new Set<string>(images);
    const removed: string[] = (existing?.images || []).filter(
      (url: string) => !kept.has(url),
    );
    await Promise.all(
      removed.map((url) => {
        const key = keyFromPublicUrl(url);
        return key ? deleteObject(key) : Promise.resolve(false);
      }),
    );

    res.json({ success: true, data: data?.[0] });
  } catch (error: any) {
    console.error("Error updating gallery:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to update gallery",
    });
  }
});

// DELETE /:id - remove an album and its photos from R2
router.delete("/:id", middleware, async (req, res) => {
  try {
    const { id } = req.params;

    const { data: existing, error: fetchError } = await supabase
      .from("galleries")
      .select("images")
      .eq("id", id)
      .single();
    if (fetchError) throw new Error(fetchError.message);

    const { error } = await supabase.from("galleries").delete().eq("id", id);
    if (error) throw new Error(error.message);

    await Promise.all(
      (existing?.images || []).map((url: string) => {
        const key = keyFromPublicUrl(url);
        return key ? deleteObject(key) : Promise.resolve(false);
      }),
    );

    res.json({ success: true });
  } catch (error: any) {
    console.error("Error deleting gallery:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to delete gallery",
    });
  }
});

// GET /:id - Fetch a single gallery by ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from("galleries")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("Error fetching gallery:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch gallery",
    });
  }
});

export default router;
