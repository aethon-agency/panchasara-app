export const TABLE_NAME = {
  USERS: "users",
  CONTACTUS: "contactus",
  DONATIONS: "donations",
  BANNERS: "banners",
  FEEDBACKS: "feedbacks",
} as const;

export const COLUMN_NAME = {
  USERS: {
    MOBILE_NUMBER: "mobilenumber",
    FIRST_NAME: "firstname",
    MIDDLE_NAME: "middlename",
    LAST_NAME: "lastname",
    IS_ADMIN: "is_admin",
    LOCATION: "location",
  },
};
