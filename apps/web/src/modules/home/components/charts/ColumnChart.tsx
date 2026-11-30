import { useState } from 'react';

export interface Column {
  key: string;
  label: string;
  value: number;
  current: boolean;
  tooltip: string;
}

interface Props {
  columns: Column[];
  label: string;
}

const HEIGHT = 120;
const SLOT = 28;
const BAR = 18;
const RADIUS = 4;
const TOP_ROOM = 18;

function columnPath(x: number, top: number, height: number): string {
  const radius = Math.min(RADIUS, height, BAR / 2);
  const bottom = top + height;
  return `M${x},${bottom} V${top + radius} Q${x},${top} ${x + radius},${top} H${x + BAR - radius} Q${x + BAR},${top} ${x + BAR},${top + radius} V${bottom} Z`;
}

export function ColumnChart({ columns, label }: Props) {
  const [hovered, setHovered] = useState<number | null>(null);
  const max = Math.max(1, ...columns.map(column => column.value));
  const peak = columns.findIndex(column => column.value === max);
  const width = columns.length * SLOT;
  const scale = (value: number) => (value / max) * (HEIGHT - TOP_ROOM);
  const active = hovered === null ? undefined : columns[hovered];

  return (
    <div className="colchart" onPointerLeave={() => setHovered(null)}>
      <svg viewBox={`0 0 ${width} ${HEIGHT + 16}`} role="img" aria-label={label}>
        <line className="colchart-base" x1={0} x2={width} y1={HEIGHT + 0.5} y2={HEIGHT + 0.5} />
        {columns.map((column, index) => {
          const x = index * SLOT + (SLOT - BAR) / 2;
          const height = scale(column.value);
          return (
            <g key={column.key} className={`colchart-col ${column.current ? 'current' : ''} ${hovered === index ? 'on' : ''}`.trim()}>
              {column.value > 0 && <path d={columnPath(x, HEIGHT - height, height)} />}
              {index === peak && column.value > 0 && (
                <text className="colchart-peak" x={x + BAR / 2} y={HEIGHT - height - 5} textAnchor="middle">
                  {column.value}
                </text>
              )}
              <text className="colchart-tick" x={x + BAR / 2} y={HEIGHT + 13} textAnchor="middle">
                {column.label}
              </text>
              <rect className="colchart-hit" x={index * SLOT} y={0} width={SLOT} height={HEIGHT + 16} onPointerEnter={() => setHovered(index)} />
            </g>
          );
        })}
      </svg>
      {active && hovered !== null && (
        <div className="chart-tip" style={{ left: `${((hovered + 0.5) / columns.length) * 100}%` }} aria-hidden="true">
          {active.tooltip}
        </div>
      )}
    </div>
  );
}
