import React, { useState } from 'react';
import { signup, login } from '../api';
import signupIllustration from '../images/G1291353622-Electric_car_charging-ULcom-HEADER-2400x1600.avif';
import loginIllustration from '../images/c46ebcb54e12c38e69ecab6aa5eb0986335215209f546097ffd7c25681aa9338.webp';

export function Signup({ onComplete }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', vehicleId: '' });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e?.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      await signup(form);
      alert('Account created. Please log in with your credentials.');
      setForm({ name: '', email: '', password: '', vehicleId: '' });
      onComplete?.('created');
    } catch (error) {
      alert(error.response?.data?.error || error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-card">
      <div className="auth-visual">
        <img
          src={signupIllustration}
          alt="Driver charging electric car at sunset"
          className="auth-visual-img"
          loading="lazy"
        />
        <div className="auth-visual-overlay">
          <span className="auth-pill">Create account</span>
          <h2 className="auth-visual-title">Power up your EV journey</h2>
          <p className="auth-visual-copy">
            Reserve smarter charging slots and keep every vehicle ready to roll.
          </p>
        </div>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <header className="auth-header">
          <h2 className="auth-title">Create your account</h2>
          <p className="auth-subtitle">
            Join the platform in a few seconds and start scheduling optimized sessions.
          </p>
        </header>

        <div className="auth-fields">
          <label className="auth-field">
            <span>Name</span>
            <input
              type="text"
              className="auth-input"
              placeholder="Alex Perera"
              autoComplete="name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </label>
          <label className="auth-field">
            <span>Email</span>
            <input
              type="email"
              className="auth-input"
              placeholder="you@example.com"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </label>
          <label className="auth-field auth-field-col-span">
            <span>Password</span>
            <input
              type="password"
              className="auth-input"
              placeholder="Minimum 6 characters"
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </label>
          <label className="auth-field auth-field-col-span">
            <span>Vehicle ID (optional)</span>
            <input
              className="auth-input"
              placeholder="EV-1234"
              value={form.vehicleId}
              onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}
            />
          </label>
        </div>

        <button type="submit" className="auth-primary" disabled={loading}>
          {loading ? 'Creating your account…' : 'Create account'}
        </button>
      </form>
    </div>
  );
}

export function Login({ onAuth, onComplete }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e?.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const { token, user } = await login(form);
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      onAuth(user);
      alert(`Welcome back! Your ID: ${user.customerId}`);
      onComplete?.();
    } catch (error) {
      alert(error.response?.data?.error || error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-card">
      <div className="auth-visual">
        <img
          src={loginIllustration}
          alt="Charging station evening lights"
          className="auth-visual-img"
          loading="lazy"
        />
        <div className="auth-visual-overlay">
          <span className="auth-pill">Welcome back</span>
          <h2 className="auth-visual-title">Manage every slot in one place</h2>
          <p className="auth-visual-copy">
            Track bookings, balance capacity, and keep your fleet powered effortlessly.
          </p>
        </div>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        <header className="auth-header">
          <h2 className="auth-title">Sign in to continue</h2>
          <p className="auth-subtitle">
            Access real-time availability and manage your reservations instantly.
          </p>
        </header>

        <div className="auth-fields auth-fields-single">
          <label className="auth-field">
            <span>Email</span>
            <input
              type="email"
              className="auth-input"
              placeholder="you@example.com"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </label>
          <label className="auth-field">
            <span>Password</span>
            <input
              type="password"
              className="auth-input"
              placeholder="Your password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </label>
        </div>

        <button type="submit" className="auth-primary" disabled={loading}>
          {loading ? 'Verifying credentials…' : 'Log in'}
        </button>
      </form>
    </div>
  );
}
