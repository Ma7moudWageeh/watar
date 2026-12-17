import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, User, Lock, KeyRound } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import logo from '../../assets/branding/watar-logo-primary.png';
import watarMonogram from '../../assets/branding/watar-monogram.png';
import { useSetupWizard } from './hooks/useSetupWizard';

export default function SetupWizardPage() {
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);

  const {
    formData,
    error,
    loading,
    imageError,
    setImageError,
    handleChange,
    handleSubmit,
  } = useSetupWizard({ login, navigate });

  return (
    <div className="min-h-screen bg-[#111111] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#161717] rounded-xl border border-[#2A2C2C] p-8 space-y-6">
        <div className="text-center space-y-2">
          {!imageError ? (
            <img
              src={logo}
              alt="WATAR"
              onError={() => setImageError(true)}
              className="h-12 w-auto mx-auto object-contain"
            />
          ) : (
            <img
              src={watarMonogram}
              alt="WATAR"
              className="w-14 h-14 mx-auto object-contain"
            />
          )}
          <h1 className="text-2xl font-bold uppercase tracking-wider text-white">
            WATAR Setup
          </h1>
          <p className="text-[#868989] text-sm">Create the master owner account</p>
        </div>

        {error && (
          <div className="bg-[#F43F5E]/10 border border-[#F43F5E]/40 text-[#F43F5E] p-3 rounded-xl text-xs font-semibold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[#B4B8B8] text-[11px] font-bold uppercase tracking-wider">Full Name</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <User className="h-4 w-4 text-[#868989]" strokeWidth={2} />
              </div>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                className="w-full pl-10 pr-4 py-2.5 bg-[#111111] border border-[#2A2C2C] rounded-xl text-white text-sm focus:border-[#CCFF00] outline-none transition-colors"
                placeholder="Owner full name"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[#B4B8B8] text-[11px] font-bold uppercase tracking-wider">Username</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <User className="h-4 w-4 text-[#868989]" strokeWidth={2} />
              </div>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                className="w-full pl-10 pr-4 py-2.5 bg-[#111111] border border-[#2A2C2C] rounded-xl text-white text-sm focus:border-[#CCFF00] outline-none transition-colors"
                placeholder="owner"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[#B4B8B8] text-[11px] font-bold uppercase tracking-wider">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Lock className="h-4 w-4 text-[#868989]" strokeWidth={2} />
              </div>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full pl-10 pr-4 py-2.5 bg-[#111111] border border-[#2A2C2C] rounded-xl text-white text-sm focus:border-[#CCFF00] outline-none transition-colors"
                placeholder="Minimum 6 characters"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[#B4B8B8] text-[11px] font-bold uppercase tracking-wider">Confirm Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <ShieldCheck className="h-4 w-4 text-[#868989]" strokeWidth={2} />
              </div>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                className="w-full pl-10 pr-4 py-2.5 bg-[#111111] border border-[#2A2C2C] rounded-xl text-white text-sm focus:border-[#CCFF00] outline-none transition-colors"
                placeholder="Repeat password"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[#B4B8B8] text-[11px] font-bold uppercase tracking-wider">Security PIN (4-6 digits)</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <KeyRound className="h-4 w-4 text-[#868989]" strokeWidth={2} />
              </div>
              <input
                type="password"
                name="masterPin"
                value={formData.masterPin}
                onChange={handleChange}
                maxLength="6"
                className="w-full pl-10 pr-4 py-2.5 bg-[#111111] border border-[#2A2C2C] rounded-xl text-white text-sm focus:border-[#CCFF00] outline-none transition-colors tracking-widest watar-numeric"
                placeholder="4-6 digits"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-[#CCFF00] hover:bg-[#b8e600] text-[#111111] font-bold text-sm uppercase tracking-wider rounded-xl transition-colors disabled:opacity-50 mt-4"
          >
            {loading ? 'Creating Owner...' : 'Complete Setup'}
          </button>
        </form>
      </div>
    </div>
  );
}
