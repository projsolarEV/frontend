import React from 'react';

function fmtTime(dt) {
  const d = new Date(dt);
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

export default function SlotGrid({ prices, selectable, selected, setSelected, occupied = [], counts = {}, locked = [], showTotal = true }) {
  const occupiedSet = new Set(occupied);
  const lockedSet = new Set(locked);

  const toggle = (idx) => {
    if (!selectable || lockedSet.has(idx)) return;
    const next = new Set(selected);
    next.has(idx) ? next.delete(idx) : next.add(idx);
    setSelected(next);
  };

  const total = Array.from(selected).reduce((s, i) => s + (prices.find(p=>p.index===i)?.price||0), 0).toFixed(2);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">Day-Ahead Price Signal</h3>
        {showTotal && (
          <div className="text-sm">Total (selected): <span className="font-semibold">{total}</span></div>
        )}
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8 gap-3">
        {prices.map(p => {
          const isSelected = selected.has(p.index);
          const isLocked = lockedSet.has(p.index);
          const count = counts[p.index] || 0;

          return (
            <button
              key={p.index}
              onClick={() => toggle(p.index)}
              disabled={isLocked || !selectable}
              className={[
                'text-left rounded-2xl border p-3 shadow-sm transition',
                isSelected ? 'ring-2 ring-black bg-zinc-100' : '',
                isLocked ? 'bg-zinc-200 text-zinc-500 cursor-not-allowed' : 'bg-white',
                !isLocked && selectable ? 'hover:shadow' : ''
              ].join(' ')}
              title={isLocked ? 'Full (6/6)' : undefined}
            >
              <div className="flex items-center justify-between">
                <div className="text-xs text-zinc-500">Slot {String(p.index).padStart(2,'0')}</div>
                <div className="text-xs">{count}/6</div>
              </div>
              <div className="text-sm">{fmtTime(p.start)} – {fmtTime(p.end)}</div>
              <div className="text-xl font-semibold mt-1">{p.price.toFixed(2)}</div>
              {isLocked && <div className="text-xs mt-1">Full</div>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
