import type { Metadata } from "next";
import { SellerWallet } from "./seller-wallet";

export const metadata: Metadata = { title: "Ví và rút tiền" };

// Nội dung chỉ hiện sau khi trình duyệt xác nhận đăng nhập, nên trang không điều hướng tức thì được: bỏ kiểm tra instant navigation
export const instant = false;

export default function SellerWalletPage() {
  return <SellerWallet />;
}
