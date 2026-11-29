const DEFAULT_OWNER_EMAIL = "oumarcoulibali55@gmail.com";

export function ownerEmail() {
  return (process.env.ADMIN_EMAIL || DEFAULT_OWNER_EMAIL).trim().toLowerCase();
}
