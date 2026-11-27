import type { QueryColumn } from "@askdb/shared";
import { chooseChart } from "@askdb/shared";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatCell } from "../lib/format";

interface ChartPanelProps {
  columns: QueryColumn[];
  rows: unknown[][];
}

function columnKeys(columns: QueryColumn[]): string[] {
  const seen = new Map<string, number>();
  return columns.map((column) => {
    const count = seen.get(column.name) ?? 0;
    seen.set(column.name, count + 1);
    return count === 0 ? column.name : `${column.name}_${count + 1}`;
  });
}

function findAxis(columns: QueryColumn[]): { xIndex: number; yIndex: number } {
  const yIndex = columns.findIndex((column) => column.type === "number");
  const xIndex = columns.findIndex(
    (column) => column.type === "text" || column.type === "unknown" || column.type === "date",
  );
  return {
    xIndex: xIndex >= 0 ? xIndex : 0,
    yIndex: yIndex >= 0 ? yIndex : -1,
  };
}

const TICK_STYLE = { fill: "#6B7A8F", fontSize: 11, fontFamily: "JetBrains Mono, monospace" };

function truncateLabel(value: unknown): string {
  const text = String(value ?? "");
  return text.length > 14 ? `${text.slice(0, 14)}…` : text;
}

export function ChartPanel({ columns, rows }: ChartPanelProps) {
  const chart = chooseChart(columns, rows);

  if (chart !== "bar" && chart !== "line") return null;
  if (rows.length === 0) return null;

  const keys = columnKeys(columns);
  const { xIndex, yIndex } = findAxis(columns);
  if (yIndex < 0) return null;

  const xKey = keys[xIndex] ?? keys[0];
  const yKey = keys[yIndex];
  const yLabel = columns[yIndex]?.name ?? "";
  const data = rows.map((row) => Object.fromEntries(keys.map((key, index) => [key, row[index]])));

  const common = (
    <>
      <CartesianGrid stroke="#B9C7BD" strokeDasharray="3 4" vertical={false} />
      <XAxis
        dataKey={xKey}
        tick={TICK_STYLE}
        tickLine={false}
        axisLine={{ stroke: "#B9C7BD" }}
        tickFormatter={truncateLabel}
        interval="preserveStartEnd"
      />
      <YAxis
        tick={TICK_STYLE}
        tickLine={false}
        axisLine={false}
        width={44}
        tickFormatter={(value) => formatCell(value)}
      />
      <Tooltip
        cursor={{ fill: "rgba(185, 199, 189, 0.25)" }}
        contentStyle={{
          background: "#F7F9F4",
          border: "1px solid #B9C7BD",
          borderRadius: "6px",
          fontFamily: "JetBrains Mono, monospace",
          fontSize: "12px",
          color: "#14213D",
        }}
        formatter={(value) => [formatCell(value), yLabel]}
        labelFormatter={(label) => String(label)}
      />
    </>
  );

  return (
    <div className="rounded-panel border border-line bg-paper-raised p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
          {chart === "bar" ? "Gráfico de barras" : "Serie temporal"}
        </span>
        <span className="font-mono text-[10px] text-ink-muted">{yLabel}</span>
      </div>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chart === "bar" ? (
            <BarChart data={data} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
              {common}
              <Bar
                dataKey={yKey}
                fill="#F6D743"
                stroke="#14213D"
                strokeWidth={1}
                radius={[3, 3, 0, 0]}
              />
            </BarChart>
          ) : (
            <LineChart data={data} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
              {common}
              <Line
                type="monotone"
                dataKey={yKey}
                stroke="#14213D"
                strokeWidth={2}
                dot={{ fill: "#F6D743", stroke: "#14213D", strokeWidth: 1, r: 3 }}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
