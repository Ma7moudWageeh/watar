import React from 'react';
import { X } from 'lucide-react';

export function PackageFormModal({
  isOpen,
  isOwner,
  editingPkg,
  formData,
  formError,
  onClose,
  onChange,
  onSubmit,
}) {
  if (!isOpen || !isOwner) return null;

  return (
    <div className="fixed inset-0 bg-[#111111]/80 flex items-center justify-center p-4 z-50">
      <div className="bg-brand-surface border border-[#2a2c2c] rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-[#2a2c2c] flex justify-between items-center">
          <h3 className="text-lg font-black font-display uppercase tracking-wider text-white">
            {editingPkg ? 'Edit Package' : 'Add New Package'}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          {formError && (
            <div className="mb-4 bg-red-500/10 border border-red-500/50 text-red-500 p-3 rounded-xl text-sm">
              {formError}
            </div>
          )}

          <form id="packageForm" onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">Package Name</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={onChange}
                className="w-full px-4 py-2.5 bg-brand-panel border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-brand-accent"
                placeholder="e.g. 1 Month Standard"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">Duration (Days)</label>
                <input
                  type="number"
                  name="duration_days"
                  value={formData.duration_days}
                  onChange={onChange}
                  min="1"
                  className="w-full px-4 py-2.5 bg-brand-panel border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-brand-accent"
                  placeholder="30"
                />
              </div>
              <div className="space-y-1">
                <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">Price (EGP)</label>
                <input
                  type="number"
                  name="default_price"
                  value={formData.default_price}
                  onChange={onChange}
                  min="0"
                  step="0.01"
                  className="w-full px-4 py-2.5 bg-brand-panel border border-[#2a2c2c] rounded-xl text-white outline-none focus:border-brand-accent"
                  placeholder="200"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">Description (Optional)</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={onChange}
                rows="3"
                className="w-full px-4 py-2.5 bg-brand-panel border border-[#2a2c2c] rounded-xl text-white outline-none resize-none"
                placeholder="Included perks..."
              ></textarea>
            </div>
          </form>
        </div>

        <div className="px-6 py-4 border-t border-[#2a2c2c] bg-[#202222]/50 flex justify-end space-x-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 bg-[#202222] hover:bg-slate-600 text-white rounded font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="packageForm"
            className="px-4 py-2.5 bg-brand-accent hover:bg-[#b8e600] text-black rounded font-medium shadow-md transition-colors"
          >
            {editingPkg ? 'Save Changes' : 'Create Package'}
          </button>
        </div>
      </div>
    </div>
  );
}
