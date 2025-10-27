import React, { useEffect, useRef, useState } from 'react';
import { runMilp, listMilpResults, getMilpFile } from '../api.js';

/**
 * MilpResults component
 *
 * This component provides a simple interface for running the MILP Python
 * algorithm on the server and displaying the resulting images and CSVs.
 * A "Run MILP" button triggers execution of the Python script via the
 * /api/milp/run endpoint. Once complete the component fetches a list
 * of available result files and then requests each CSV to display its
 * contents in a table. Images are displayed via <img> tags using the
 * /api/milp/results/:file endpoint as the source.
 */
export default function MilpResults({ isAdmin = false }) {
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [csvTables, setCsvTables] = useState({});
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  const [hasRun, setHasRun] = useState(false);
  const imageUrlsRef = useRef([]);

  // Convert a CSV string into a 2D array. Simple splitting on commas.
  function parseCsv(text) {
    return text
      .trim()
      .split(/\r?\n/) // split lines
      .map((line) => line.split(','));
  }

  // Given a Blob response from axios, return its text contents.
  function blobToText(blob) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsText(blob);
    });
  }

  // Fetch and parse CSV files into tables
  async function fetchCsvTables(csvFiles) {
    const tables = {};
    await Promise.all(
      csvFiles.map(async (file) => {
        try {
          const res = await getMilpFile(file, { responseType: 'blob' });
          const text = await blobToText(res.data);
          tables[file] = parseCsv(text);
        } catch (err) {
          console.error('Failed to fetch CSV', file, err);
        }
      })
    );
    setCsvTables(tables);
  }

  function revokeImageUrls() {
    imageUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    imageUrlsRef.current = [];
  }

  async function fetchImagePreviews(imageFiles) {
    const previews = await Promise.all(
      imageFiles.map(async (file) => {
        try {
          const res = await getMilpFile(file, { responseType: 'blob' });
          const url = URL.createObjectURL(res.data);
          return { name: file, url };
        } catch (err) {
          console.error('Failed to fetch image', file, err);
          return null;
        }
      })
    );
    const valid = previews.filter(Boolean);
    revokeImageUrls();
    imageUrlsRef.current = valid.map(item => item.url);
    setImagePreviews(valid);
  }

  // Fetch lists of result files
  async function refreshResults() {
    if (!isAdmin) return;
    try {
      setError(null);
      const { images: imgFiles, csvs } = await listMilpResults();
      setImages(imgFiles);
      await fetchImagePreviews(imgFiles);
      await fetchCsvTables(csvs);
    } catch (err) {
      console.error('Failed to list MILP results', err);
      const message = err.response?.status === 403
        ? 'You do not have access to view MILP results.'
        : err.response?.data?.error || err.message;
      setError(message);
    }
  }

  // Handle run button click
  async function handleRun() {
    if (!isAdmin) return;
    setHasRun(true);
    setRunning(true);
    try {
      setError(null);
      await runMilp();
    } catch (err) {
      alert(err.response?.data?.error || err.message);
    } finally {
      setRunning(false);
      await refreshResults();
    }
  }

  // Initial load of existing results is disabled until the admin runs MILP manually.
  useEffect(() => {
    if (!isAdmin || !hasRun) return;
    refreshResults();
  }, [isAdmin, hasRun]);

  useEffect(() => () => revokeImageUrls(), []);

  if (!isAdmin) return null;

  return (
    <div className="bg-white shadow rounded-2xl p-4 md:p-6 space-y-4">
      <h2 className="text-xl font-bold">MILP Results</h2>
      {error && (
        <div className="text-sm text-red-600">
          {error}
        </div>
      )}
      <button
        onClick={handleRun}
        disabled={running}
        className="px-4 py-2 rounded-xl bg-blue-500 text-white disabled:opacity-50"
      >
        {running ? 'Running…' : 'Run MILP'}
      </button>

      {/* Images Grid */}
      {hasRun && imagePreviews.length > 0 && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {imagePreviews.map(({ name, url }) => (
            <figure
              key={name}
              className="flex flex-col gap-2 rounded-2xl border border-zinc-100 bg-white p-3 shadow-sm"
            >
              <img
                src={url}
                alt={name}
                className="w-full rounded-xl border border-zinc-200 object-contain"
              />
              <figcaption className="text-xs text-zinc-600 text-center truncate">
                {name}
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {hasRun && imagePreviews.length === 0 && images.length > 0 && (
        <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-600">
          Preview unavailable. Files generated:
          <ul className="mt-2 list-disc pl-5 space-y-1">
            {images.map((name) => (
              <li key={name} className="truncate">
                {name}
              </li>
            ))}
          </ul>
        </div>
      )}
      {/* CSV Tables */}
      {hasRun && Object.keys(csvTables).map((file) => {
        const table = csvTables[file];
        if (!table || table.length === 0) return null;
        const headers = table[0];
        const rows = table.slice(1);
        return (
          <div key={file} className="mt-8 overflow-x-auto">
            <h3 className="font-semibold mb-2">{file}</h3>
            <table className="min-w-full text-sm border">
              <thead className="bg-gray-100">
                <tr>
                  {headers.map((h, idx) => (
                    <th key={idx} className="border px-2 py-1 text-left">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className={rowIndex % 2 ? 'bg-gray-50' : ''}>
                    {row.map((cell, cellIndex) => (
                      <td key={cellIndex} className="border px-2 py-1">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
