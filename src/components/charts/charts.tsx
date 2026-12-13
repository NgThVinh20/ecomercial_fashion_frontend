"use client";

// Biểu đồ dùng Chart.js (react-chartjs-2) cho trang tổng quan của người bán và quản trị.
// Màu lấy từ bảng màu của sàn (--chart-1..4 trong globals.css).
import { Bar, Doughnut, Line } from "react-chartjs-2";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartOptions,
  type Plugin,
  type TooltipItem,
} from "chart.js";
import { cn } from "@/lib/utils";
import { formatVnd } from "@/lib/format";
import type { StatsGroup } from "@/lib/api/stats";

ChartJS.register(ArcElement, BarElement, CategoryScale, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip);
ChartJS.defaults.font.family = "inherit";
ChartJS.defaults.color = "#6b5b54";

export const CHART_COLORS = ["#94452c", "#b35c41", "#e7bea9", "#775746"];
const GRID = "rgba(120, 90, 80, 0.12)";

/** Nhãn trục X: ngày dd/MM, hoặc "Tuần dd/MM" (thứ Hai đầu tuần) */
export function dateLabel(date: string, group: StatsGroup = "day") {
  const [, m, d] = date.split("-");
  return group === "week" ? `Tuần ${d}/${m}` : `${d}/${m}`;
}

/** Số tiền rút gọn cho trục: 1,5 tr / 2 tỷ */
export function compactVnd(v: number) {
  const abs = Math.abs(v);
  const f = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");
  if (abs >= 1e9) return `${f(v / 1e9)} tỷ`;
  if (abs >= 1e6) return `${f(v / 1e6)} tr`;
  if (abs >= 1e3) return `${f(v / 1e3)}k`;
  return String(v);
}

const common = {
  responsive: true,
  maintainAspectRatio: false,
} as const;

function axes(money: boolean): ChartOptions<"bar" | "line">["scales"] {
  return {
    x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 10 } },
    y: {
      beginAtZero: true,
      grid: { color: GRID },
      border: { display: false },
      ticks: { precision: 0, callback: (v) => (money ? compactVnd(Number(v)) : String(v)) },
    },
  };
}

function tooltipLabel(money: boolean, suffix = "") {
  return (item: TooltipItem<"bar" | "line">) => {
    const v = Number(item.parsed.y ?? item.parsed.x ?? 0);
    const text = money ? formatVnd(v) : `${v.toLocaleString("vi-VN")}${suffix}`;
    return item.dataset.label ? `${item.dataset.label}: ${text}` : text;
  };
}

export type Series = { label: string; data: number[]; color?: string };

/** Cột (một hoặc nhiều chuỗi) */
export function BarChart({
  labels,
  series,
  money = false,
  className,
  suffix,
}: {
  labels: string[];
  series: Series[];
  money?: boolean;
  className?: string;
  suffix?: string;
}) {
  return (
    <div className={cn("h-64", className)}>
      <Bar
        data={{
          labels,
          datasets: series.map((s, i) => ({
            label: s.label,
            data: s.data,
            backgroundColor: s.color ?? CHART_COLORS[i % CHART_COLORS.length],
            borderRadius: 4,
            maxBarThickness: 28,
          })),
        }}
        options={{
          ...common,
          scales: axes(money),
          plugins: { legend: { display: series.length > 1, position: "bottom" }, tooltip: { callbacks: { label: tooltipLabel(money, suffix) } } },
        }}
      />
    </div>
  );
}

/** Đường (có tô nhạt dưới đường) */
export function LineChart({
  labels,
  series,
  money = false,
  className,
}: {
  labels: string[];
  series: Series[];
  money?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("h-64", className)}>
      <Line
        data={{
          labels,
          datasets: series.map((s, i) => {
            const color = s.color ?? CHART_COLORS[i % CHART_COLORS.length];
            return {
              label: s.label,
              data: s.data,
              borderColor: color,
              backgroundColor: `${color}22`,
              fill: series.length === 1,
              tension: 0.3,
              pointRadius: s.data.length > 20 ? 0 : 3,
              pointHoverRadius: 5,
              borderWidth: 2,
            };
          }),
        }}
        options={{
          ...common,
          interaction: { mode: "index", intersect: false },
          scales: axes(money),
          plugins: { legend: { display: series.length > 1, position: "bottom" }, tooltip: { callbacks: { label: tooltipLabel(money) } } },
        }}
      />
    </div>
  );
}

/** Cột ngang (xếp hạng, nhãn dài như tên sản phẩm) */
export function HBarChart({ labels, data, label, className }: { labels: string[]; data: number[]; label: string; className?: string }) {
  const short = labels.map((l) => (l.length > 28 ? `${l.slice(0, 27)}…` : l));
  return (
    <div className={cn("h-64", className)}>
      <Bar
        data={{ labels: short, datasets: [{ label, data, backgroundColor: CHART_COLORS[0], borderRadius: 4, maxBarThickness: 22 }] }}
        options={{
          ...common,
          indexAxis: "y",
          scales: {
            x: { beginAtZero: true, grid: { color: GRID }, border: { display: false }, ticks: { precision: 0 } },
            y: { grid: { display: false } },
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                title: (items) => labels[items[0].dataIndex] ?? "",
                label: (item) => `${label}: ${Number(item.parsed.x).toLocaleString("vi-VN")}`,
              },
            },
          },
        }}
      />
    </div>
  );
}

/** Vòng tròn, dùng cho tỷ lệ đơn theo trạng thái. Hiện % ngay trên từng phần, trong chú thích và trong tooltip */
export function DonutChart({ labels, data, colors, className }: { labels: string[]; data: number[]; colors: string[]; className?: string }) {
  const total = data.reduce((a, b) => a + b, 0);
  const pct = (v: number) => (total ? Math.round((v / total) * 1000) / 10 : 0);
  const fmt = (v: number) => `${String(pct(v)).replace(".", ",")}%`;
  // Vẽ % lên mỗi phần (bỏ qua phần dưới 4% vì quá hẹp, vẫn xem được ở chú thích và tooltip)
  const percentOnArcs: Plugin<"doughnut"> = {
    id: "percentOnArcs",
    afterDatasetsDraw(chart) {
      const { ctx } = chart;
      const meta = chart.getDatasetMeta(0);
      ctx.save();
      ctx.font = "600 12px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff";
      ctx.shadowColor = "rgba(0,0,0,0.45)";
      ctx.shadowBlur = 3;
      meta.data.forEach((arc, i) => {
        const v = data[i];
        if (!v || pct(v) < 4) return;
        const { x, y } = arc.tooltipPosition(false);
        if (x === null || y === null) return;
        ctx.fillText(fmt(v), x, y);
      });
      ctx.restore();
    },
  };
  return (
    <div className={cn("h-64", className)}>
      <Doughnut
        data={{ labels, datasets: [{ data, backgroundColor: colors, borderWidth: 2, borderColor: "#fff" }] }}
        plugins={[percentOnArcs]}
        options={{
          ...common,
          cutout: "58%",
          plugins: {
            legend: {
              position: "right",
              labels: {
                boxWidth: 12,
                boxHeight: 12,
                padding: 10,
                generateLabels: (chart) =>
                  labels.map((l, i) => ({
                    text: `${l}: ${data[i]} (${fmt(data[i])})`,
                    fillStyle: colors[i],
                    strokeStyle: colors[i],
                    fontColor: "#6b5b54",
                    hidden: !chart.getDataVisibility(i),
                    index: i,
                  })),
              },
              onClick: (_e, item, legend) => {
                if (item.index !== undefined) legend.chart.toggleDataVisibility(item.index);
                legend.chart.update();
              },
            },
            tooltip: {
              callbacks: {
                label: (item) => `${item.label}: ${Number(item.parsed)} đơn (${fmt(Number(item.parsed))})`,
              },
            },
          },
        }}
      />
    </div>
  );
}
