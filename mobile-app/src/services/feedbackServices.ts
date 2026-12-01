import api from "./api";

export type FeedbackType = "suggestion" | "feedback";

export interface Feedback {
  id: number;
  user_id: string | null;
  user_name: string | null;
  mobile_number: string | null;
  type: FeedbackType;
  message: string;
  is_read: boolean;
  created_at: string;
}

export const submitFeedback = async (message: string) => {
  return api.post<{ success: boolean; message?: string }>("/feedbacks", {
    message,
  });
};

// Admin only
export const getFeedbacks = async (): Promise<Feedback[]> => {
  const res = await api.get<{ success: boolean; data: Feedback[] }>(
    "/feedbacks",
  );
  return res?.data || [];
};

export const setFeedbackRead = async (id: number, isRead: boolean) => {
  return api.patch<{ success: boolean }>(`/feedbacks/${id}`, {
    is_read: isRead,
  });
};

export const deleteFeedback = async (id: number) => {
  return api.delete<{ success: boolean }>(`/feedbacks/${id}`);
};
