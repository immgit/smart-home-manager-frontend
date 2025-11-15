'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card, CardContent, Typography } from '@mui/material';
import type { EnergyReading } from '@/lib/types';

interface EnergyChartProps {
  readings: EnergyReading[];
}

export default function EnergyChart({ readings }: EnergyChartProps) {
  // Format data for chart
  const chartData = readings.map(reading => ({
    time: new Date(reading.timestamp).toLocaleTimeString(),
    production: Number(reading.production_kw.toFixed(2)),
    consumption: Number(reading.consumption_kw.toFixed(2)),
  })).reverse(); // Reverse to show oldest to newest

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Energy Over Time
        </Typography>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" />
            <YAxis label={{ value: 'kW', angle: -90, position: 'insideLeft' }} />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="production"
              stroke="#4caf50"
              name="Production"
              strokeWidth={2}
            />
            <Line
              type="monotone"
              dataKey="consumption"
              stroke="#f44336"
              name="Consumption"
              strokeWidth={2}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

