"use client";

// Ô chọn ngân hàng: hiện logo và tên, có ô tìm kiếm. Giá trị là tên ngắn của ngân hàng (vd "Vietcombank").
// Hồ sơ cũ có tên ngân hàng gõ tay không nằm trong danh sách vẫn hiển thị được; chọn lại từ danh sách để thay.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronDown, Landmark, Search } from "lucide-react";
import { listBanks, type Bank } from "@/lib/api/banks";
import { cn } from "@/lib/utils";

// Bỏ dấu và chữ hoa để tìm "tien phong" ra "TPBank"
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").toLowerCase();

function BankLogo({ bank, className }: { bank?: Bank; className?: string }) {
  const [failed, setFailed] = useState(false);
  const box = cn("flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-white ring-1 ring-border/60", className);
  if (!bank?.logo || failed) {
    return (
      <span className={cn(box, "bg-muted text-muted-foreground")} aria-hidden>
        {bank ? <span className="text-[10px] font-bold">{bank.short_name.slice(0, 3).toUpperCase()}</span> : <Landmark className="size-4" />}
      </span>
    );
  }
  return (
    <span className={box} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element -- logo từ nguồn ngoài, không qua trình tối ưu ảnh của Next */}
      <img src={bank.logo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="size-full object-contain p-0.5" />
    </span>
  );
}

export function BankSelect({
  id,
  value,
  onChange,
  invalid,
  className,
}: {
  id: string;
  value: string;
  onChange: (shortName: string) => void;
  invalid?: boolean;
  className?: string;
}) {
  const banks = useQuery({ queryKey: ["public", "banks"], queryFn: listBanks, staleTime: 24 * 60 * 60_000, retry: 1 });
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const listId = useId();

  const list = useMemo(() => banks.data ?? [], [banks.data]);
  const selected = list.find((b) => b.short_name === value);
  const shown = useMemo(() => {
    const q = fold(text.trim());
    return q ? list.filter((b) => fold(`${b.short_name} ${b.name} ${b.code}`).includes(q)) : list;
  }, [list, text]);

  // Đóng khi bấm ra ngoài hoặc nhấn Escape. Escape chỉ đóng danh sách, không đóng hộp thoại chứa nó (bắt ở giai đoạn capture).
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc, true);
    search.current?.focus();
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc, true);
    };
  }, [open]);

  const toggle = () => {
    setText("");
    setOpen((o) => !o);
  };

  return (
    <div ref={root} className={cn("relative", className)}>
      <button
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-invalid={invalid}
        onClick={toggle}
        className={cn(
          "flex h-12 w-full items-center gap-3 rounded-lg border bg-surface-low px-3 text-left text-sm outline-none focus-visible:border-ring/40 focus-visible:bg-muted",
          invalid ? "border-destructive" : "border-transparent",
        )}
      >
        <BankLogo bank={selected} className="size-7" />
        {value ? <span className="min-w-0 flex-1 truncate font-medium">{value}</span> : <span className="flex-1 text-muted-foreground/70">Chọn ngân hàng</span>}
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full min-w-64 overflow-hidden rounded-xl border bg-card shadow-lg">
          <div className="flex items-center gap-2 border-b px-3">
            <Search className="size-4 text-muted-foreground" />
            <input
              ref={search}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Tìm ngân hàng"
              aria-label="Tìm ngân hàng"
              className="h-10 flex-1 bg-transparent text-sm outline-none"
            />
          </div>
          <ul id={listId} role="listbox" className="max-h-64 overflow-y-auto py-1">
            {banks.isPending ? (
              <li className="px-3 py-6 text-center text-sm text-muted-foreground">Đang tải danh sách...</li>
            ) : banks.isError ? (
              <li className="px-3 py-6 text-center text-sm text-destructive">Không tải được danh sách ngân hàng, vui lòng thử lại.</li>
            ) : shown.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-muted-foreground">Không tìm thấy ngân hàng nào.</li>
            ) : (
              shown.map((b) => (
                <li key={b.code} role="option" aria-selected={b.short_name === value}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(b.short_name);
                      setOpen(false);
                    }}
                    className={cn("flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-muted", b.short_name === value && "bg-muted/60")}
                  >
                    <BankLogo bank={b} className="size-9" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{b.short_name}</span>
                      {b.name !== b.short_name && <span className="block truncate text-xs text-muted-foreground">{b.name}</span>}
                    </span>
                    {b.short_name === value && <Check className="size-4 shrink-0 text-primary" />}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
