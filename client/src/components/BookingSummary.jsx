import React from 'react';

export default function BookingSummary({ booking, onReduce, onCancel }) {
  if (!booking) return null;
  return (
    <div className="bg-white shadow rounded-2xl p-4 md:p-6 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Your Booking</h3>
        <div className="text-sm">Total: <span className="font-semibold">{booking.totalCost.toFixed(2)}</span></div>
      </div>
      <div className="text-sm text-zinc-600">Date: {booking.date} • Status: {booking.status}</div>
      <div className="flex flex-wrap gap-2">
        {booking.slots.sort((a,b)=>a.index-b.index).map(s => (
          <span key={s.index} className="px-2 py-1 rounded-full border">#{s.index} • {s.priceAtBooking.toFixed(2)}</span>
        ))}
      </div>
      <div className="flex gap-2">
        <button onClick={onReduce} className="px-3 py-2 rounded-xl border">Reduce Slots</button>
        <button onClick={onCancel} className="px-3 py-2 rounded-xl bg-red-600 text-white">Cancel Booking</button>
      </div>
    </div>
  );
}
