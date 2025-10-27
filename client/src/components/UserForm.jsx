import React from 'react';

export default function UserForm({ value, onChange, onRegister }) {
  return (
    <div className="bg-white shadow rounded-2xl p-4 md:p-6 space-y-4">
      <h2 className="text-xl font-semibold">EV Registration</h2>
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm mb-1">Name</label>
          <input className="w-full border rounded-xl px-3 py-2" value={value.name} onChange={e=>onChange({...value, name:e.target.value})} />
        </div>
        <div>
          <label className="block text-sm mb-1">Email</label>
          <input className="w-full border rounded-xl px-3 py-2" value={value.email} onChange={e=>onChange({...value, email:e.target.value})} />
        </div>
        <div>
          <label className="block text-sm mb-1">User Type</label>
          <select className="w-full border rounded-xl px-3 py-2" value={value.userType} onChange={e=>onChange({...value, userType:e.target.value})}>
            <option value="priority">Priority</option>
            <option value="flexible">Flexible</option>
          </select>
        </div>
        <div>
          <label className="block text-sm mb-1">Vehicle ID (optional)</label>
          <input className="w-full border rounded-xl px-3 py-2" value={value.vehicleId} onChange={e=>onChange({...value, vehicleId:e.target.value})} />
        </div>
      </div>
      <button onClick={onRegister} className="px-4 py-2 rounded-xl bg-black text-white">Save / Continue</button>
    </div>
  );
}
