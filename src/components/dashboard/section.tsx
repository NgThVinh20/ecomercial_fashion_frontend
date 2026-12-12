/** Khối có đánh số bước (theo Stitch form "Thêm sản phẩm mới") */
export function Section({
  step,
  title,
  description,
  actions,
  children,
}: {
  step?: number;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl bg-card p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {step !== undefined && (
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-primary">
              {step}
            </span>
          )}
          <div>
            <h2 className="text-lg font-medium">{title}</h2>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
          </div>
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}
