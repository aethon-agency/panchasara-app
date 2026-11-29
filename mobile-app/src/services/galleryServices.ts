import api from "./api";

interface CreateGalleryData {
  title: string;
  month: number;
  year: number;
  images: string[];
}

export const createGallery = async (data: CreateGalleryData) => {
  try {
    const response: any = await api.post("/galleries", data);
    return response;
  } catch (error) {
    console.error("Error creating gallery:", error);
    throw error;
  }
};

export const getGalleries = async () => {
  try {
    const response: any = await api.get("/galleries");
    return response;
  } catch (error) {
    console.error("Error fetching galleries:", error);
    throw error;
  }
};

export const getGalleryById = async (id: string) => {
  try {
    const response: any = await api.get(`/galleries/${id}`);
    return response;
  } catch (error) {
    console.error(`Error fetching gallery ${id}:`, error);
    throw error;
  }
};

export interface Gallery {
  id: number;
  title: string;
  month: number;
  year: number;
  images: string[];
}

// Images are full public URLs in display order (the order shown in the album). Photos left out are deleted
// from storage by the server.
export const updateGallery = async (id: number, data: CreateGalleryData) => {
  return api.put<{ success: boolean; data: Gallery; message?: string }>(
    `/galleries/${id}`,
    data,
  );
};

export const deleteGallery = async (id: number) => {
  return api.delete<{ success: boolean; message?: string }>(
    `/galleries/${id}`,
  );
};
