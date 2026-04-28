import React from 'react';

export const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI'] as const;
export type Weekday = typeof WEEKDAYS[number];

export type GridItem = {
  id: string;
  weekday: Weekday;
  startsAt: string; // "HH:MM"
  endsAt: string;   // "HH:MM"
  title: string;
  subtitle?: string;
  color?: string;   // farba “bunky”
};

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

type Props = {
  items: GridItem[];
  startHour?: number; // default 8
  endHour?: number;   // default 20
};

export default function TimetableGrid({
  items,
  startHour = 8,
  endHour = 20,
}: Props) {
  const dayHeight = (endHour - startHour) * 60; // 1px = 1 min (škálujeme potom)
  const scale = 1; // ak chceš kompaktnejšie, skús 0.9, 0.8...

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `120px repeat(${WEEKDAYS.length}, 1fr)`,
        gap: 12,
      }}
    >
      {/* roh + headery hodín */}
      <div />
      {WEEKDAYS.map((d) => (
        <div key={d} style={{ fontWeight: 600, opacity: 0.8 }}>
          {d}
        </div>
      ))}

      {/* Stĺpec s hodinami (časová os) */}
      <div
        style={{
          position: 'relative',
          height: dayHeight * scale,
          borderRight: '1px solid rgba(255,255,255,0.08)',
          paddingTop: 2,
        }}
      >
        {Array.from({ length: endHour - startHour + 1 }).map((_, i) => {
          const h = startHour + i;
          const top = (i * 60) * scale;
          return (
            <div
              key={h}
              style={{
                position: 'absolute',
                top,
                transform: 'translateY(-8px)',
                fontSize: 12,
                opacity: 0.6,
              }}
            >
              {String(h).padStart(2, '0')}:00
            </div>
          );
        })}
      </div>

      {/* Deň po dni */}
      {WEEKDAYS.map((day) => {
        const dayItems = items.filter((it) => it.weekday === day);
        return (
          <div
            key={day}
            style={{
              position: 'relative',
              height: dayHeight * scale,
              background: 'rgba(255,255,255,0.02)',
              borderRadius: 12,
              overflow: 'hidden',
            }}
          >
            {/* mriežka po hodinách */}
            {Array.from({ length: endHour - startHour }).map((_, i) => {
              const top = (i * 60) * scale;
              return (
                <div
                  key={i}
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top,
                    height: 1,
                    background: 'rgba(255,255,255,0.06)',
                  }}
                />
              );
            })}

            {/* sloty */}
            {dayItems.map((it) => {
              const top = (toMin(it.startsAt) - startHour * 60) * scale;
              const h = (toMin(it.endsAt) - toMin(it.startsAt)) * scale;

              return (
                <div
                  key={it.id}
                  style={{
                    position: 'absolute',
                    left: 8,
                    right: 8,
                    top,
                    height: Math.max(h, 26),
                    borderRadius: 10,
                    background: it.color ?? 'rgba(99,102,241,0.9)',
                    boxShadow: '0 6px 16px rgba(0,0,0,.25)',
                    padding: '8px 10px',
                    color: 'white',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                  }}
                  title={`${it.startsAt}–${it.endsAt}`}
                >
                  <div style={{ fontWeight: 700, fontSize: 13, lineHeight: 1.15 }}>
                    {it.title}
                  </div>
                  <div style={{ fontSize: 12, opacity: 0.9 }}>
                    {it.subtitle} • {it.startsAt}–{it.endsAt}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
