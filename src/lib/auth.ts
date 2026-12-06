import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "shukatsu_session";
export const SESSION_TOKEN_VALUE = "demo-authenticated";

export const DEMO_USER = {
  email: "demo@example.com",
  password: "password123",
  name: "山下ずん太郎",
};

export async function isAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value === SESSION_TOKEN_VALUE;
}
