import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatMoney } from '../../../shared/lib/money'
import type { DailySalesPoint } from '../types'

type DailySalesChartProps = {
  points: readonly DailySalesPoint[]
}

/**
 * `FR-REP-06`: the only chart in the MVP. It renders nothing but the derived
 * daily series, has no axes of its own invention and is `aria-hidden`: the
 * accessible alternative is the daily table next to it, which carries the same
 * numbers.
 */
export function DailySalesChart({ points }: DailySalesChartProps) {
  return (
    <div className="h-64 w-full" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={[...points]}
          margin={{ top: 8, right: 8, bottom: 8, left: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tickLine={false} fontSize={11} />
          <YAxis
            tickLine={false}
            axisLine={false}
            fontSize={11}
            width={56}
          />
          <Tooltip formatter={(value) => formatMoney(String(value))} />
          <Bar
            dataKey="value"
            name="Ventas"
            fill="#1F5C4A"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
