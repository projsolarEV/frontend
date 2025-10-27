import React, { useEffect, useMemo, useState } from 'react';
import { Signup, Login } from './components/Auth.jsx';
import SlotGrid from './components/SlotGrid.jsx';
import BookingSummary from './components/BookingSummary.jsx';
import MilpResults from './components/MilpResults.jsx';
import { importPricesCsv, /* ...existing imports... */ } from './api.js';
import welcomeIllustration from './images/G1291353622-Electric_car_charging-ULcom-HEADER-2400x1600.avif';


import {
  // prices / occupancy
  getPrices, seedPrices, getOccupied, getOccupiedCounts,
  // bookings (authed)
  createBooking, listMyBookings, reduceBooking, cancelBooking,
  // role change
  registerFlexible,
  // flexible requests
  setFlexibleRequest, getFlexibleRequest,
  // CSV downloads (admin)
  downloadPriorityCountsCsv,          // slot,count
  downloadPriorityListCsv,            // customerId,slots
  downloadFlexibleRequestsCsv         // customerId,requestedSlots
} from './api.js';

const TZ = 'Asia/Colombo';
function todayLocal() {
  return new Date().toLocaleDateString('en-CA', { timeZone: TZ });
}

export default function App() {
  // persist user session from localStorage
  const [user, setUser] = useState(() => {
    const u = localStorage.getItem('user');
    return u ? JSON.parse(u) : null;
  });

  const [date, setDate] = useState(todayLocal());
  const [prices, setPrices] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [authMode, setAuthMode] = useState(null);

  // occupancy & capacity
  const [occupied, setOccupied] = useState([]); // indexes with any bookings
  const [counts, setCounts] = useState({});     // index -> number of bookings
  const [locked, setLocked] = useState([]);     // indexes at capacity (6)

  // flexible requests (per date)
  const [myFlexibleRequest, setMyFlexibleRequest] = useState(null); // { requestedSlots } | null

  const isAdmin = user?.email === 'solarev@gmail.com';
  const userRole = user ? (isAdmin ? 'admin' : user.userType) : null;
  const selectable = userRole === 'priority';

  const selectedList = useMemo(
    () => Array.from(selected).sort((a, b) => a - b),
    [selected]
  );
  const selectedTotal = useMemo(
    () =>
      selectedList
        .reduce((s, i) => s + (prices.find(p => p.index === i)?.price || 0), 0)
        .toFixed(2),
    [selectedList, prices]
  );

  const [uploading, setUploading] = useState(false);

async function handleImportCsv(file, mode = 'merge') {
  if (!file) return;
  setUploading(true);
  try {
    const res = await importPricesCsv(date, file, mode);
    // refresh prices on success
    setPrices(res.prices || []);
    alert(`Imported prices for ${res.date}. Updated ${res.updated} slots.`);
  } catch (e) {
    alert(e.response?.data?.error || e.message);
  } finally {
    setUploading(false);
  }
}


  async function ensurePrices(d) {
    const data = await getPrices(d);
    if (!data.length) {
      await seedPrices(d);
      return getPrices(d);
    }
    return data;
  }

  // Load prices + occupancy for selected date
  useEffect(() => {
    (async () => {
      const data = await ensurePrices(date);
      setPrices(data);

      const occ = await getOccupied(date);
      const c = await getOccupiedCounts(date);
      setOccupied(occ);
      setCounts(c.counts || {});
      setLocked(c.locked || []);
    })();
  }, [date]);

  // Load my booking when user or date changes
  useEffect(() => {
    (async () => {
      if (!user) {
        setBooking(null);
        return;
      }
      const bs = await listMyBookings(date);
      setBooking(bs.find(b => b.status === 'active') || null);
    })();
  }, [user, date]);

  // Load my flexible request when user/date changes (only if flexible)
  useEffect(() => {
    (async () => {
      if (userRole === 'flexible') {
        const r = await getFlexibleRequest(date);
        setMyFlexibleRequest(r);
      } else {
        setMyFlexibleRequest(null);
      }
    })();
  }, [userRole, date]);

  async function handleBook() {
    if (!user) return alert('Please log in as a Priority user to book.');
    if (!selectable) return alert('Only Priority users can book.');
    setLoading(true);
    try {
      const b = await createBooking({ userId: user._id, date, slotIndexes: selectedList });
      setBooking(b);
      setSelected(new Set());

      // refresh occupancy & locks
      const c = await getOccupiedCounts(date);
      setCounts(c.counts || {});
      setLocked(c.locked || []);
    } catch (e) {
      alert(e.response?.data?.error || e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleReduce() {
    if (!booking) return;
    const remove = prompt('Enter slot indexes to remove (comma separated), e.g., 0,1,2');
    if (!remove) return;
    const indices = remove
      .split(',')
      .map(s => parseInt(s.trim(), 10))
      .filter(n => !Number.isNaN(n));

    setLoading(true);
    try {
      const b = await reduceBooking(booking._id, indices);
      setBooking(b);

      const c = await getOccupiedCounts(date);
      setCounts(c.counts || {});
      setLocked(c.locked || []);
    } catch (e) {
      alert(e.response?.data?.error || e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCancel() {
    if (!booking) return;
    if (!confirm('Cancel this booking?')) return;

    setLoading(true);
    try {
      await cancelBooking(booking._id);
      setBooking(null);

      const c = await getOccupiedCounts(date);
      setCounts(c.counts || {});
      setLocked(c.locked || []);
    } catch (e) {
      alert(e.response?.data?.error || e.message);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setSelected(new Set());
    setBooking(null);
    setAuthMode(null);
  }

  // Admin CSV download handler (3 CSVs)
  async function downloadCsv(type) {
    try {
      const dl = (blob, name) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = name; a.click();
        URL.revokeObjectURL(url);
      };

      if (type === 'priority_list') {
        const blob = (await downloadPriorityListCsv(date)).data;
        dl(blob, `priorityUserAvailability.csv`);
      } else if (type === 'priority_counts') {
        const blob = (await downloadPriorityCountsCsv(date)).data;
        dl(blob, `priorityUserAvailability.csv`);
      } else if (type === 'flexible_requests') {
        const blob = (await downloadFlexibleRequestsCsv(date)).data;
        dl(blob, 'FlexibleUsers.csv');
      }
    } catch (e) {
      alert(e.response?.data?.error || e.message);
    }
  }

  async function handleRegisterFlexible() {
    try {
      const updated = await registerFlexible();
      localStorage.setItem('user', JSON.stringify(updated));
      setUser(updated);
      alert('You are registered as a Flexible user. You can no longer book slots.');
    } catch (e) {
      alert(e.response?.data?.error || e.message);
    }
  }

  async function handleSaveFlexibleRequest() {
    const v = prompt(
      'Enter number of slots you want (integer ≥ 0):',
      String(myFlexibleRequest?.requestedSlots ?? 0)
    );
    if (v == null) return;
    const n = parseInt(v, 10);
    if (Number.isNaN(n) || n < 0) return alert('Please enter a valid non-negative integer.');
    try {
      const saved = await setFlexibleRequest(date, n);
      setMyFlexibleRequest(saved);
      alert('Saved your requested slots for this date.');
    } catch (e) {
      alert(e.response?.data?.error || e.message);
    }
  }

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-6">
      {/* Header */}
      <header className="flex items-center justify-between">
        <h1 className="text-2xl md:text-3xl font-bold">EV REGISTRATION</h1>
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="border rounded-xl px-3 py-2"
          />

          {user ? (
            <>
              {/* Offer role change to Flexible (only if logged in and not already flexible) */}
              {!isAdmin && userRole !== 'flexible' && (
                <button onClick={handleRegisterFlexible} className="px-3 py-2 rounded-xl border">
                  Register as Flexible User
                </button>
              )}
              <span className="text-sm">
                {isAdmin
                  ? <b>admin</b>
                  : <>ID: <b>{user.customerId}</b> ({userRole ?? 'unknown'})</>}
              </span>
              <button onClick={logout} className="px-3 py-2 rounded-xl border">
                Log out
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAuthMode('signup')}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold tracking-[0.2em] uppercase transition ${
                  authMode === 'signup'
                    ? 'bg-black text-white border-black'
                    : 'bg-white text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                Create Account
              </button>
              <button
                onClick={() => setAuthMode('login')}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold tracking-[0.2em] uppercase transition ${
                  authMode === 'login'
                    ? 'bg-black text-white border-black'
                    : 'bg-white text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                Login
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Auth panels */}
      {!user && (
        <div className="flex flex-col items-center gap-6">
          {authMode === null && (
            <div
              className="auth-welcome"
              style={{ backgroundImage: `url(${welcomeIllustration})` }}
            >
              <div className="auth-welcome-overlay">
                <span className="auth-pill">Welcome</span>
                <h2 className="auth-welcome-title">Power every EV appointment with confidence</h2>
                <p className="auth-welcome-copy">
                  Create an account to explore optimized charging slots or sign in to continue managing your schedule.
                </p>
                <div className="auth-welcome-actions">
                  <button
                    onClick={() => setAuthMode('signup')}
                    className="auth-primary"
                  >
                    Create Account
                  </button>
                  <button
                    onClick={() => setAuthMode('login')}
                    className="auth-secondary"
                  >
                    Login
                  </button>
                </div>
              </div>
            </div>
          )}
          {authMode === 'signup' && (
            <Signup onComplete={() => setAuthMode('login')} />
          )}
          {authMode === 'login' && (
            <Login
              onAuth={setUser}
              onComplete={() => setAuthMode(null)}
            />
          )}
        </div>
      )}

      {/* Main booking card (only when logged in) */}
      {user && (
        <div className="bg-white shadow rounded-2xl p-4 md:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-zinc-600">Timezone: {TZ}</div>

            {/* Admin-only CSV buttons (3 files) */}
            {isAdmin && (
  <div className="flex items-center gap-2">
    {/* Import CSV */}
    <label className="px-3 py-2 rounded-xl border cursor-pointer">
      {uploading ? 'Importing…' : 'Import Prices CSV'}
      <input
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={e => handleImportCsv(e.target.files?.[0], 'merge')}
        disabled={uploading}
      />
    </label>
    

    {/* Existing download buttons you already have */}
    <button onClick={() => downloadCsv('priority_list')} className="px-3 py-2 rounded-xl border">
      Download Priority CSV (IDs + slots)
    </button>
    <button onClick={() => downloadCsv('priority_counts')} className="px-3 py-2 rounded-xl border">
      Download Priority Counts CSV
    </button>
    <button onClick={() => downloadCsv('flexible_requests')} className="px-3 py-2 rounded-xl border">
      Download Flexible CSV (IDs + requested)
    </button>
  </div>
)}

          </div>

          {/* Flexible user's request panel */}
          {userRole === 'flexible' && (
            <div className="rounded-xl border p-3 flex items-center justify-between">
              <div className="text-sm">
                Your requested slots for {date}:{' '}
                <b>{myFlexibleRequest?.requestedSlots ?? 0}</b>
              </div>
              <button onClick={handleSaveFlexibleRequest} className="px-3 py-2 rounded-xl border">
                Set Requested Slots
              </button>
            </div>
          )}

          {/* Price grid with capacity/lock state */}
          <SlotGrid
            prices={prices}
            selectable={selectable}
            selected={selected}
            setSelected={setSelected}
            occupied={occupied}
            counts={counts}
            locked={locked}
            showTotal={!isAdmin}
          />

          {/* Booking toolbar (priority users only) */}
          {selectable && (
            <div className="flex items-center justify-between">
              <div className="text-sm">
                Selected slots: {selectedList.join(', ') || 'none'}
              </div>
              <button
                disabled={!selectedList.length || loading}
                onClick={handleBook}
                className="px-4 py-2 rounded-xl bg-black text-white disabled:opacity-50"
              >
                {loading ? 'Working…' : `Book • ${selectedTotal}`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* My booking summary (if any) */}
      <BookingSummary
        booking={booking}
        onReduce={handleReduce}
        onCancel={handleCancel}
      />

      {/* MILP algorithm results (admin only) */}
      {isAdmin && <MilpResults isAdmin={isAdmin} />}

      <footer className="text-xs text-zinc-500 pt-6">
        © {new Date().getFullYear()} EV Registration
      </footer>
    </div>
  );
}
