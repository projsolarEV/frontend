import axios from 'axios';

export const API = axios.create({ baseURL: 'http://localhost:4000/api' });

// Attach token if present
API.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// auth

// signup now without userType
export const signup = (payload) =>
  API.post('/auth/signup', {
    name: payload.name,
    email: payload.email,
    password: payload.password,
    vehicleId: payload.vehicleId || ''
  }).then(r => r.data);

// new: register as flexible (auth required)
export const registerFlexible = () =>
  API.post('/profile/register-flexible').then(r => r.data.user);

export const login  = (payload) => API.post('/auth/login', payload).then(r => r.data);

// prices/bookings
export const getPrices = (date) => API.get('/prices', { params: { date } }).then(r => r.data);
export const seedPrices = (date) => API.post('/prices/seed', { date }).then(r => r.data);

export const listMyBookings = (date) => API.get('/bookings/mine', { params: { date } }).then(r => r.data);
export const createBooking = (payload) => API.post('/bookings', payload).then(r => r.data);
export const reduceBooking = (id, removeIndexes) => API.patch(`/bookings/${id}/reduce`, { removeIndexes }).then(r => r.data);
export const cancelBooking = (id) => API.delete(`/bookings/${id}`).then(r => r.data);

export const getOccupied = (date) => API.get('/bookings/occupied', { params: { date } }).then(r => r.data.indexes);
export const getOccupiedCounts = (date) => API.get('/bookings/occupiedCounts', { params: { date } }).then(r => r.data);

// exports (optional: open in new tab by link)
export const downloadPriorityCsv = (date) => API.get('/exports/priority.csv', { params: { date }, responseType: 'blob' });
export const downloadFlexibleCsv = () => API.get('/exports/flexible.csv', { responseType: 'blob' });




// flexible request (set/get)
export const setFlexibleRequest = (date, requestedSlots) =>
  API.post('/profile/flexible-request', { date, requestedSlots }).then(r => r.data.request);

export const getFlexibleRequest = (date) =>
  API.get('/profile/flexible-request', { params: { date } }).then(r => r.data.request);

// admin CSVs




// Admin CSV downloads
export const downloadFlexibleRequestsCsv = (date) =>
  API.get('/exports/flexible_requests.csv', { params: { date }, responseType: 'blob' });

export const downloadPriorityListCsv = (date) =>
  API.get('/exports/priority_list.csv', { params: { date }, responseType: 'blob' });

export const downloadPriorityCountsCsv = (date) =>
  API.get('/exports/priority_counts.csv', { params: { date }, responseType: 'blob' });

// -----------------------------------------------------------------------------
// MILP/algorithm API wrappers
// These helper functions call the new endpoints exposed by the server for running
// the MILP algorithm and retrieving its results. See server/routes/milp.js for
// implementation details.

/**
 * Trigger execution of the MILP Python script on the server. Returns
 * { ok: boolean, stdout: string, stderr: string } on success.
 */
export const runMilp = () =>
  API.post('/milp/run').then(r => r.data);

/**
 * Fetch the list of result files currently available. Returns an object
 * { images: string[], csvs: string[] }.
 */
export const listMilpResults = () =>
  API.get('/milp/results').then(r => r.data);

/**
 * Fetch an individual result file. The server responds with the raw file
 * contents so the caller should specify responseType: 'blob' when needed.
 * @param {string} filename The name of the file in the results directory.
 */
export const getMilpFile = (filename, opts = {}) =>
  API.get(`/milp/results/${filename}`, { ...opts });

export const importPricesCsv = (date, file, mode = 'merge') => {
  const fd = new FormData();
  fd.append('date', date);
  fd.append('mode', mode);
  fd.append('file', file);
  return API.post('/prices/import-csv', fd, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(r => r.data);
};

