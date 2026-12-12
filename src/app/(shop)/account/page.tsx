import type { Metadata } from "next";
import { RequireRole } from "@/components/auth/require-role";
import { AccountView } from "./account-view";

export const metadata: Metadata = { title: "Tài khoản của tôi" };

export default function AccountPage() {
  return (
    <RequireRole>
      <AccountView />
    </RequireRole>
  );
}
