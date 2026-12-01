import express from "express";
import { supabase } from "../database/index.js";
import { notifyAllUsers } from "../services/notification.js";
import { middleware, requireAdmin } from "../util/middleware.js";

const router = express.Router();

// Helper to validate time format HH:mm
const isValidTime = (time: string) =>
  /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(time);

// DD-MM-YYYY -> { dbDate: YYYY-MM-DD, day: "monday" }
const parseEventDate = (date: string) => {
  const parts = date.split("-");
  const dateObj = new Date(
    parseInt(parts[2]),
    parseInt(parts[1]) - 1,
    parseInt(parts[0]),
  );
  const day = dateObj
    .toLocaleDateString("en-US", { weekday: "long" })
    .toLowerCase();
  return { dbDate: `${parts[2]}-${parts[1]}-${parts[0]}`, day };
};

// Returns an error message, or null when the body is valid.
const validatePoonamBody = (body: any): string | null => {
  const { title, date, startTime, endTime, galleryId } = body;
  if (!title || !date || !startTime || !endTime) {
    return "Missing required fields: title, date, startTime, endTime";
  }
  if (!/^\d{2}-\d{2}-\d{4}$/.test(date)) {
    return "Invalid date format. Use DD-MM-YYYY";
  }
  if (!isValidTime(startTime) || !isValidTime(endTime)) {
    return "Invalid time format. Use HH:mm";
  }
  if (endTime <= startTime) {
    return "End time must be greater than start time";
  }
  if (
    galleryId !== undefined &&
    galleryId !== null &&
    !Number.isInteger(Number(galleryId))
  ) {
    return "galleryId must be a number or null";
  }
  return null;
};

const toGalleryId = (galleryId: unknown) =>
  galleryId === null || galleryId === undefined || galleryId === ""
    ? null
    : Number(galleryId);

router.post("/poonam", async (req, res) => {
  try {
    const {
      title,
      date,
      startTime,
      endTime,
      organizer,
      description,
      location,
      galleryId,
    } = req.body;

    const invalid = validatePoonamBody(req.body);
    if (invalid) {
      return res.status(400).json({ success: false, message: invalid });
    }

    const { dbDate, day: dayOfWeek } = parseEventDate(date);

    const { data, error } = await supabase
      .from("poonams")
      .insert([
        {
          title,
          event_date: dbDate,
          day: dayOfWeek,
          start_time: startTime || null,
          end_time: endTime || null, // Optional
          organizer_name: organizer || null,
          description: description || null,
          location: location || "ભવાની માં મઢ - ભાડુકા",
          type: "poonam", // Ensuring type is set
          // Only sent when an album was picked, so creating still works
          // before sql/poonam_gallery_link.sql has been run.
          ...(toGalleryId(galleryId) !== null
            ? { gallery_id: toGalleryId(galleryId) }
            : {}),
        },
      ])
      .select();

    if (error) {
      console.error("Supabase error:", error);
      throw new Error(error.message);
    }

    notifyAllUsers({
      title: "નવો કાર્યક્રમ / New Event",
      body: `${title} - ${dbDate}`,
      data: { type: "event", id: data?.[0]?.id },
    });

    res.status(201).json({ success: true, data });
  } catch (error: any) {
    console.error("Error creating poonam:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
    });
  }
});

// GET / - Fetch all poonams
router.get("/", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("poonams")
      .select("*")
      .order("event_date", { ascending: true });

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("Error fetching events:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch events",
    });
  }
});

// GET /:id - Fetch single poonam by ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    // Include the linked gallery album (if any) for the "View Gallery" button.
    let { data, error } = await supabase
      .from("poonams")
      .select("*, gallery:galleries(id, title, month, year, images)")
      .eq("id", id)
      .single();

    // Fallback if the gallery_id column/relationship isn't in the DB yet
    // (sql/poonam_gallery_link.sql not run) so event details keep working.
    if (error && /relationship|gallery_id|schema cache/i.test(error.message)) {
      ({ data, error } = await supabase
        .from("poonams")
        .select("*")
        .eq("id", id)
        .single());
    }

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    res.json({ success: true, data });
  } catch (error: any) {
    console.error("Error fetching event details:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch event details",
    });
  }
});

// PUT /poonam/:id - admin: edit an event, including its linked gallery
// album (galleryId: number, or null to remove). Does not re-notify users.
router.put("/poonam/:id", middleware, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      date,
      startTime,
      endTime,
      organizer,
      description,
      location,
      galleryId,
    } = req.body;

    const invalid = validatePoonamBody(req.body);
    if (invalid) {
      return res.status(400).json({ success: false, message: invalid });
    }

    const { dbDate, day } = parseEventDate(date);

    const { data, error } = await supabase
      .from("poonams")
      .update({
        title,
        event_date: dbDate,
        day,
        start_time: startTime,
        end_time: endTime,
        organizer_name: organizer || null,
        description: description || null,
        location: location || "ભવાની માં મઢ - ભાડુકા",
        ...(galleryId !== undefined
          ? { gallery_id: toGalleryId(galleryId) }
          : {}),
      })
      .eq("id", id)
      .select();

    if (error) throw new Error(error.message);
    if (!data || data.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Event not found" });
    }
    res.json({ success: true, data: data[0] });
  } catch (error: any) {
    console.error("Error updating poonam:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to update event",
    });
  }
});

// DELETE /:id - admin: remove an event (the linked album itself is kept).
router.delete("/:id", middleware, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from("poonams").delete().eq("id", id);
    if (error) throw new Error(error.message);
    res.json({ success: true });
  } catch (error: any) {
    console.error("Error deleting poonam:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to delete event",
    });
  }
});

export default router;
