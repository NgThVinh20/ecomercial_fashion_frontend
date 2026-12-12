import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-3 px-6 py-20 text-center">
      <p className="text-5xl font-semibold">404</p>
      <h1 className="text-xl font-semibold">Không tìm thấy trang</h1>
      <p className="text-sm text-muted-foreground">Trang bạn tìm không tồn tại hoặc chưa được làm.</p>
      <Button variant="outline" nativeButton={false} render={<Link href="/" />}>
        Về trang chủ
      </Button>
    </div>
  );
}
