import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      id: "credentials",
      name: "Admin credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        const email = credentials?.email?.toLowerCase().trim() ?? "";
        const password = credentials?.password ?? "";

        if (!email || !password) return null;

        const admin = await prisma.adminUser.findUnique({ where: { email } });
        if (!admin || admin.isDisabled) return null;

        const isValid = await bcrypt.compare(password, admin.passwordHash);
        if (!isValid) return null;

        return {
          id: admin.id,
          email: admin.email,
          name: admin.name ?? admin.email,
          role: admin.role === "owner" ? "owner" : "admin",
          accountType: "admin"
        };
      }
    }),
    CredentialsProvider({
      id: "tenant-credentials",
      name: "Tenant credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        const email = credentials?.email?.toLowerCase().trim() ?? "";
        const password = credentials?.password ?? "";

        if (!email || !password) return null;

        const tenantUser = await prisma.tenantUser.findUnique({ where: { email } });
        if (!tenantUser || tenantUser.status !== "active") return null;

        const isValid = await bcrypt.compare(password, tenantUser.passwordHash);
        if (!isValid) return null;

        return {
          id: tenantUser.id,
          email: tenantUser.email,
          name: tenantUser.name,
          role: "tenant",
          accountType: "tenant",
          tenantId: tenantUser.tenantId
        };
      }
    })
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.role = user.role === "owner" ? "owner" : user.role === "tenant" ? "tenant" : "admin";
        token.accountType = user.accountType === "tenant" ? "tenant" : "admin";
        token.tenantId = user.tenantId;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = token.role === "owner" ? "owner" : token.role === "tenant" ? "tenant" : "admin";
        session.user.accountType = token.accountType === "tenant" || token.role === "tenant" ? "tenant" : "admin";
        session.user.tenantId = typeof token.tenantId === "string" ? token.tenantId : undefined;
      }
      return session;
    }
  }
};
