import type { User as BetterAuthUser } from "better-auth/types";

declare module "better-auth/react" {
  interface User extends BetterAuthUser {
    role?: "STUDENT" | "ADMIN" | "DEPARTMENT_HEAD";
  }
}
