export type UserWithRole = {
  id: string;
  email: string;
  name: string | null;
  role?: "STUDENT" | "ADMIN" | "DEPARTMENT_HEAD";
};

export type SessionWithUser = {
  id: string;
  userId: string;
  expiresAt: Date;
  token: string;
  user: UserWithRole;
};

export function getUserRole(
  session: SessionWithUser | null | undefined
): "STUDENT" | "ADMIN" | "DEPARTMENT_HEAD" | null {
  if (!session?.user) return null;
  return session.user.role || null;
}

export function isAdmin(session: SessionWithUser | null | undefined): boolean {
  const role = getUserRole(session);
  return role === "ADMIN" || role === "DEPARTMENT_HEAD";
}

export function isStudent(
  session: SessionWithUser | null | undefined
): boolean {
  return getUserRole(session) === "STUDENT";
}
