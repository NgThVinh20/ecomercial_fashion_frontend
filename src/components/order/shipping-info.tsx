import { Box, CalendarClock, MapPin, Truck } from "lucide-react";
import { expectedDelivery, formatEta, formatWeight, GOODS_TYPE, type PickupInfo, type ShippingInfo } from "@/lib/api/shipping";
import { formatDate } from "@/lib/format";

/** Khối thông tin vận chuyển của một đơn con: phương thức, thời gian giao dự kiến, kiện hàng, nơi lấy hàng */
export function ShippingInfoBlock({
  info,
  pickup,
  tracking,
  status,
  shippedAt,
}: {
  info: ShippingInfo;
  pickup?: PickupInfo;
  tracking?: string | null;
  /** Đơn đang giao (SHIPPING) kèm ngày giao cho đơn vị vận chuyển thì hiện ngày giao dự kiến */
  status?: string;
  shippedAt?: string | null;
}) {
  if (!info.shipping_method_name && !pickup?.pickup_address) return null;
  const eta = formatEta(info.est_days_min, info.est_days_max);
  const expected = status === "SHIPPING" ? expectedDelivery(shippedAt, info.est_days_min, info.est_days_max) : null;
  const volumetric = (info.parcel_chargeable_g ?? 0) > (info.parcel_weight_g ?? 0);
  return (
    <div className="space-y-1.5 rounded-lg bg-surface-low p-3 text-sm">
      <p className="flex items-center gap-2 font-medium">
        <Truck className="size-4 text-primary" /> {info.shipping_method_name ?? "Giao hàng"}
        {eta && <span className="text-xs font-normal text-muted-foreground">· dự kiến {eta}</span>}
      </p>
      {expected && (
        <p
          className={
            expected.overdue
              ? "flex items-center gap-2 rounded-md bg-amber-50 px-2 py-1.5 font-medium text-amber-800"
              : "flex items-center gap-2 rounded-md bg-brand-soft px-2 py-1.5 font-medium text-primary"
          }
        >
          <CalendarClock className="size-4" />
          Dự kiến giao: {formatDate(expected.from) === formatDate(expected.to) ? formatDate(expected.from) : `${formatDate(expected.from)} - ${formatDate(expected.to)}`}
          {expected.overdue && <span className="text-xs font-normal"> · đã quá thời gian dự kiến</span>}
        </p>
      )}
      {info.parcel_weight_g !== null && (
        <p className="flex items-start gap-2 text-muted-foreground">
          <Box className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>
            Kiện hàng {formatWeight(info.parcel_weight_g)}
            {info.parcel_length_cm !== null && ` · ${info.parcel_length_cm}×${info.parcel_width_cm}×${info.parcel_height_cm} cm`}
            {info.goods_type && ` · ${GOODS_TYPE[info.goods_type]}`}
            {volumetric && ` · tính phí theo ${formatWeight(info.parcel_chargeable_g)} (quy đổi thể tích)`}
          </span>
        </p>
      )}
      {pickup?.pickup_address && (
        <p className="flex items-start gap-2 text-muted-foreground">
          <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>
            Lấy hàng tại: {pickup.pickup_address}
            {pickup.pickup_name && ` · ${pickup.pickup_name}`}
            {pickup.pickup_phone && ` · ${pickup.pickup_phone}`}
          </span>
        </p>
      )}
      {tracking && (
        <p className="flex items-center gap-2">
          Mã vận đơn: <b>{tracking}</b>
        </p>
      )}
    </div>
  );
}
