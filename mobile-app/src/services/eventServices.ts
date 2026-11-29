import api from "./api";

interface CreatePoonamData {
  title: string;
  date: string; // DD-MM-YYYY
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  organizer?: string;
  description?: string;
  location?: string;
  galleryId?: number | null; // linked gallery album (admin)
}

export const createPoonam = async (data: CreatePoonamData) => {
  try {
    const response: any = await api.post("/events/poonam", data);
    return response;
  } catch (error) {
    console.error("Error creating poonam:", error);
    throw error;
  }
};

export const getAllEvents = async () => {
  try {
    const response: any = await api.get("/events");
    return response;
  } catch (error) {
    console.error("Error fetching all events:", error);
    throw error;
  }
};

export const getEventById = async (id: string) => {
  try {
    const response: any = await api.get(`/events/${id}`);
    return response;
  } catch (error) {
    console.error("Error fetching event by id:", error);
    throw error;
  }
};

// Admin: edit an event (including its linked gallery album).
export const updatePoonam = async (id: string, data: CreatePoonamData) => {
  return api.put<{ success: boolean; data: any; message?: string }>(
    `/events/poonam/${id}`,
    data,
  );
};

// Admin: delete an event.
export const deletePoonam = async (id: string) => {
  return api.delete<{ success: boolean; message?: string }>(`/events/${id}`);
};
