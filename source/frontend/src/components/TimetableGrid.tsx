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
  color?: string;   // farba "bunky"
  offeringId?: string;
  slotType?: string;
  removable?: boolean;
};

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

type Props = {
  items: GridItem[];
  startHour?: number; // default 8
  endHour?: number;   // default 20
  onRemove?: (item: GridItem) => void;
  removeDisabled?: boolean;
};

export default function TimetableGrid({
  items,
  startHour = 8,
  endHour = 20,
  onRemove,
  removeDisabled = false,
}: Props) {
  const dayHeight = (endHour - startHour) * 60; // 1px = 1 min
  const scale = 1;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `120px repeat(${WEEKDAYS.length}, 1fr)`,
        gap: 12,
      }}
    >
      <div />
      {WEEKDAYS.map((d) => (
        <div key={d} style={{ fontWeight: 600, opacity: 0.8 }}>
          {d}
        </div>
      ))}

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
          const top = i * 60 * scale;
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
            {Array.from({ length: endHour - startHour }).map((_, i) => {
              const top = i * 60 * scale;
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

            {dayItems.map((it) => {
              const top = (toMin(it.startsAt) - startHour * 60) * scale;
              const height = Math.max((toMin(it.endsAt) - toMin(it.startsAt)) * scale, 26);
              const showRemove = !!onRemove && (it.removable ?? true);
              return (
                <div
                  key={it.id}
                  style={{
                    position: 'absolute',
                    left: 8,
                    right: 8,
                    top,
                    height,
                    borderRadius: 10,
                    background: it.color ?? 'rgba(99,102,241,0.9)',
                    boxShadow: '0 6px 16px rgba(0,0,0,.25)',
                    padding: '8px 10px',
                    color: 'white',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    position: 'absolute',
                  }}
                  title={`${it.startsAt}-${it.endsAt}`}
                >
                  {showRemove && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!removeDisabled) onRemove?.(it);
                      }}
                      disabled={removeDisabled}
                      style={{
                        position: 'absolute',
                        top: 4,
                        right: 4,
                        width: 20,
                        height: 20,
                        borderRadius: '50%',
                        border: 'none',
                        background: removeDisabled ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.55)',
                        color: '#fff',
                        cursor: removeDisabled ? 'not-allowed' : 'pointer',
                        lineHeight: '20px',
                        fontSize: 12,
                      }}
                      aria-label="Odstrániť slot"
                      title="Odstrániť slot"
                    >
                      ×
                    </button>
                  )}
                  <div style={{ fontWeight: 700, fontSize: 13, lineHeight: 1.15, paddingRight: showRemove ? 22 : 0 }}>
                    {it.title}
                  </div>
                  <div style={{ fontSize: 12, opacity: 0.9 }}>
                    {it.subtitle}{it.subtitle ? ' · ' : ''}{it.startsAt}-{it.endsAt}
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
