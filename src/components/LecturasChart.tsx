"use client";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmt } from "@/lib/calc";

export default function LecturasChart({
  lecturas,
  unidad,
  media,
  referencia,
}: {
  lecturas: number[];
  unidad: string;
  media: number;
  referencia?: number;
}) {
  const data = lecturas.map((v, i) => ({ rep: i + 1, v }));
  return (
    <div className="h-72 w-full" role="img" aria-label={`Gráfica de ${lecturas.length} lecturas en ${unidad} con su promedio`}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 16, right: 16, bottom: 24, left: 8 }}>
          <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
          <XAxis
            dataKey="rep"
            type="number"
            domain={[0.5, lecturas.length + 0.5]}
            ticks={data.map((d) => d.rep)}
            tick={{ fontSize: 12 }}
            label={{ value: "Número de repetición", position: "insideBottom", offset: -14, fontSize: 12 }}
          />
          <YAxis
            domain={["auto", "auto"]}
            tickFormatter={(v: number) => fmt(v, 3)}
            tick={{ fontSize: 12 }}
            width={64}
            label={{ value: `Lectura (${unidad})`, angle: -90, position: "insideLeft", fontSize: 12, dy: 40 }}
          />
          <Tooltip
            formatter={(v) => [`${fmt(Number(v))} ${unidad}`, "Lectura"]}
            labelFormatter={(l) => `Repetición ${l}`}
          />
          <ReferenceLine
            y={media}
            stroke="#0f766e"
            strokeDasharray="6 4"
            label={{ value: `Promedio ${fmt(media)} ${unidad}`, position: "insideTopRight", fill: "#0f766e", fontSize: 12 }}
          />
          {referencia !== undefined && (
            <ReferenceLine
              y={referencia}
              stroke="#b45309"
              label={{ value: `Referencia ${fmt(referencia)} ${unidad}`, position: "insideBottomRight", fill: "#92400e", fontSize: 12 }}
            />
          )}
          <Line
            dataKey="v"
            type="linear"
            stroke="#94a3b8"
            strokeWidth={1}
            dot={{ r: 5, fill: "#0f172a", stroke: "#0f172a" }}
            activeDot={{ r: 7 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
