import "next-auth";

type AccountRole = "owner" | "admin" | "tenant";
type AccountType = "admin" | "tenant";

declare module "next-auth" {
  interface User {
    role?: AccountRole;
    accountType?: AccountType;
    tenantId?: string;
  }

  interface Session {
    user?: {
      id: string;
      role?: AccountRole;
      accountType?: AccountType;
      tenantId?: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: AccountRole;
    accountType?: AccountType;
    tenantId?: string;
  }
}
