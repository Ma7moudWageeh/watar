import React, { useState } from 'react';
import {
  Search, Edit2, Trash2, User, ChevronRight, Cake,
} from 'lucide-react';
import { getAvatarGlowClass, getClientEffectiveStatus, isClientBirthdayToday } from '../../../utils/dateFormat';
import { getInitials } from '../utils/clientFilters';
import { getStatusBadge } from '../../../utils/statusBadges';
import { WhatsAppContextualButtons } from '../../../components/common/WhatsAppButton';

export function ClientAvatar({ client, name }) {
  const [broken, setBroken] = useState(false);
  const photoUrl = client?.profile_photo_url || client?.photoUrl || client?.photo_url;
  const initials = getInitials(name || client?.full_name || client?.name);
  const glowClass = getAvatarGlowClass(client);

  return (
    <div
      className={`relative w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm transition-all duration-300 ${glowClass} bg-slate-900/80 text-lime-400 select-none mr-3 flex-shrink-0`}
    >
      {photoUrl && !broken ? (
        <img
          src={photoUrl}
          alt={name || client?.name}
          className="w-full h-full object-cover rounded-xl"
          onError={() => setBroken(true)}
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );
}

/**
 * ClientsTable: search toolbar, client list rows, empty states, and pagination footer.
 * Note: layer enforcement forbids importing services/api here; all actions are received via props.
 */
export function ClientsTable({
  isOwner = false,
  activeTab = 'ALL',
  setActiveTab = () => {},
  searchQuery = '',
  onSearchChange = () => {},
  displayedClients = [],
  totalCount = 0,
  loading = false,
  onOpenClient = () => {},
  onEditClient = () => {},
  onDeleteClient = () => {},
  onSettleDebt = () => {},
}) {
  return (
    <div className="card overflow-hidden bg-[#161717] border border-[#2a2c2c] flex flex-col min-h-[500px]">
      {/* Search Toolbar */}
      <div className="p-5 border-b border-[#2a2c2c] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative max-w-md w-full">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-500" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search clients..."
            className="w-full pl-9 pr-4 py-2 bg-[#242626] border border-[#2a2c2c] rounded-xl text-white text-sm focus:border-[#CCFF00] outline-none transition-colors"
          />
        </div>
        <div className="flex items-center gap-3">
          <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">
            Showing {displayedClients.length} · Filter: <span className="text-slate-300 font-semibold">{activeTab === 'BIRTHDAYS' ? 'Birthdays' : activeTab}</span>
          </p>
          {activeTab !== 'ALL' && (
            <button
              type="button"
              onClick={() => setActiveTab('ALL')}
              className="text-[11px] font-bold text-slate-400 hover:text-white underline cursor-pointer"
              title="Reset to All Clients"
            >
              Clear Filter
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-500 font-bold uppercase tracking-widest text-sm flex-1">Loading...</div>
      ) : (
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#202222] text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                <th className="px-6 py-4 border-b border-[#2a2c2c]">Code</th>
                <th className="px-6 py-4 border-b border-[#2a2c2c]">Client Name</th>
                <th className="px-6 py-4 border-b border-[#2a2c2c]">Phone</th>
                <th className="px-6 py-4 border-b border-[#2a2c2c]">Status</th>
                {activeTab === 'DEBT' && (
                  <th className="px-6 py-4 border-b border-[#2a2c2c]">Remaining Balance</th>
                )}
                <th className="px-6 py-4 border-b border-[#2a2c2c] text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2a2c2c]">
              {displayedClients.map((client) => (
                <tr
                  key={client.id}
                  className="hover:bg-[#202222] transition-colors cursor-pointer group"
                  onClick={() => onOpenClient(client.id)}
                >
                  <td className="px-6 py-4 text-slate-500 font-mono text-xs">{client.client_code}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <ClientAvatar client={client} />
                      <span className="font-bold text-white text-sm">
                        {client.name}
                      </span>
                      {isClientBirthdayToday(client) && (
                        <span 
                          title="Today is their birthday!"
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-yellow-400/15 text-yellow-400 border border-yellow-400/30 ml-2"
                        >
                          <Cake className="w-3 h-3 text-yellow-400" />
                          <span>Birthday Today 🎉</span>
                        </span>
                      )}
                      {Number(client.remaining_debt) > 0 && activeTab !== 'DEBT' && (
                        <span 
                          title={`Remaining Balance: ${Number(client.remaining_debt).toLocaleString()} EGP`}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 ml-2"
                        >
                          <span>💰</span>
                          <span>{Number(client.remaining_debt).toLocaleString()} EGP</span>
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-400 text-xs font-mono">{client.phone}</td>
                  <td className="px-6 py-4">{getStatusBadge(getClientEffectiveStatus(client))}</td>
                  {activeTab === 'DEBT' && (
                    <td className="px-6 py-4">
                      {Number(client.remaining_debt) > 0 ? (
                        <div className="flex flex-col items-start">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                            <span>💰</span>
                            <span>{Number(client.remaining_debt).toLocaleString()} EGP</span>
                          </span>
                          <span className="text-[10px] text-slate-500 mt-0.5">Unpaid Balance</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">Fully Paid</span>
                      )}
                    </td>
                  )}
                  <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      {activeTab === 'DEBT' && Number(client.remaining_debt) > 0 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSettleDebt(client);
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg transition-colors cursor-pointer mr-1"
                          title="Settle Outstanding Dues"
                        >
                          <span>💰</span> Settle
                        </button>
                      )}

                      <WhatsAppContextualButtons client={client} size="md" />

                      <button
                        onClick={(e) => { e.stopPropagation(); onEditClient(client); }}
                        className="p-1.5 text-slate-400 hover:text-white hover:bg-[#2a2c2c] rounded-xl transition-colors cursor-pointer"
                        title="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      {isOwner && (
                        <button
                          onClick={(e) => onDeleteClient(e, client.id)}
                          className="p-1.5 text-slate-400 hover:text-[#EF4444] hover:bg-[#EF4444]/10 rounded-xl transition-colors"
                          title="Delete"
                        ><Trash2 className="w-4 h-4" /></button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenClient(client.id)}
                        className="p-1 text-slate-600 hover:text-white transition-colors cursor-pointer"
                        title="View Profile"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {displayedClients.length === 0 && (
                <tr>
                  <td colSpan={activeTab === 'DEBT' ? 6 : 5} className="px-6 py-16 text-center text-slate-500">
                    <User className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p className="font-bold uppercase tracking-widest text-sm">
                      {activeTab === 'BIRTHDAYS'
                        ? 'No birthdays today.'
                        : activeTab === 'DEBT'
                        ? 'No members with outstanding debt.'
                        : 'No athletes found.'}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      
      {/* Footer row */}
      <div className="p-4 border-t border-[#2a2c2c] bg-[#161717] text-xs font-bold uppercase tracking-widest text-slate-500">
        {displayedClients.length} result{displayedClients.length !== 1 ? 's' : ''} shown — {totalCount} total registered
      </div>
    </div>
  );
}

export default ClientsTable;
