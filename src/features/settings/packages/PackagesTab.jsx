import React from 'react';
import { AlertTriangle, CheckCircle2, Edit2, Power, Trash2, X } from 'lucide-react';

export function PackagesTab({
  packagesHook,
  isOwner,
}) {
  const {
    packages,
    loading,
    packageMsg,
    setPackageMsg,
    openModal,
    handleToggle,
    openDeleteModal,
  } = packagesHook;

  return (
    <div className="space-y-4">
      {packageMsg.text && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-center justify-between ${
            packageMsg.type === 'error'
              ? 'bg-red-500/10 border-red-500/30 text-red-400'
              : 'bg-green-500/10 border-green-500/30 text-green-400'
          }`}
        >
          <div className="flex items-center">
            {packageMsg.type === 'error' ? (
              <AlertTriangle className="w-5 h-5 mr-2 flex-shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 mr-2 flex-shrink-0" />
            )}
            <span>{packageMsg.text}</span>
          </div>
          <button onClick={() => setPackageMsg({ type: '', text: '' })} className="text-slate-400 hover:text-white ml-2">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-[#2a2c2c] bg-brand-panel">
          <h2 className="text-xl font-semibold text-white">Membership Plans</h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading packages...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#202222]/50 text-slate-300 text-sm">
                  <th className="px-6 py-4 font-medium">Package Name</th>
                  <th className="px-6 py-4 font-medium">Duration</th>
                  <th className="px-6 py-4 font-medium">Price</th>
                  <th className="px-6 py-4 font-medium">Description</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  {isOwner && <th className="px-6 py-4 font-medium text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {packages.map((pkg) => (
                  <tr key={pkg.id} className="hover:bg-[#202222]/20 transition-colors">
                    <td className="px-6 py-4 font-medium text-white">{pkg.title}</td>
                    <td className="px-6 py-4 text-slate-300">{pkg.duration_days} days</td>
                    <td className="px-6 py-4 text-slate-300">{Number(pkg.default_price).toFixed(2)} EGP</td>
                    <td className="px-6 py-4 text-slate-400 text-sm max-w-xs truncate">{pkg.description || '-'}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          pkg.is_active === 1
                            ? 'bg-brand-success/10 text-brand-success border-brand-success/20'
                            : 'bg-brand-danger/10 text-brand-danger border-brand-danger/20'
                        }`}
                      >
                        {pkg.is_active === 1 ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    {isOwner && (
                      <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => openModal(pkg)}
                          className="text-slate-400 hover:text-white p-1.5 rounded-lg transition-colors"
                          title="Edit Package"
                        >
                          <Edit2 className="w-5 h-5 inline" />
                        </button>
                        <button
                          onClick={() => handleToggle(pkg.id)}
                          className={`${
                            pkg.is_active === 1 ? 'text-brand-danger hover:text-red-400' : 'text-brand-success hover:text-green-400'
                          } p-1.5 rounded-lg transition-colors`}
                          title={pkg.is_active === 1 ? 'Deactivate' : 'Activate'}
                        >
                          <Power className="w-5 h-5 inline" />
                        </button>
                        <button
                          onClick={() => openDeleteModal(pkg)}
                          className="text-red-400 hover:text-red-300 hover:bg-red-500/10 p-1.5 rounded-lg transition-colors"
                          title="Delete Package"
                        >
                          <Trash2 className="w-5 h-5 inline" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
                {packages.length === 0 && (
                  <tr>
                    <td colSpan={isOwner ? 6 : 5} className="px-6 py-8 text-center text-slate-400">
                      No packages found. Click &apos;Add Package&apos; to create one.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
