import React, { useContext } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, LineChart, Settings, User } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import logo from '../../assets/branding/watar-logo-primary.png';
import watarMonogram from '../../assets/branding/watar-monogram.png';

const navItems = [
  { path: '/dashboard', labelKey: 'common.nav.dashboard', icon: LayoutDashboard },
  { path: '/clients', labelKey: 'common.nav.clients', icon: Users },
  { path: '/reports', labelKey: 'common.nav.reports', icon: LineChart, ownerOnly: true },
  { path: '/settings', labelKey: 'common.nav.settings', icon: Settings },
];

const Sidebar = ({ collapsed = false }) => {
  const { user } = useContext(AuthContext);
  const { t } = useLanguage();
  const isOwner = user?.role?.toLowerCase() === 'owner';
  const [imageError, setImageError] = React.useState(false);

  return (
    <aside
      className={`fixed start-0 top-0 h-full ${collapsed ? 'w-20' : 'w-64'} bg-[#161717] border-e border-[#2A2C2C] flex flex-col z-20`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-[#2A2C2C]">
        {collapsed ? (
          <img
            src={watarMonogram}
            alt="WATAR"
            className="w-8 h-8 mx-auto object-contain"
          />
        ) : !imageError ? (
          <img
            src={logo}
            alt="WATAR"
            onError={() => setImageError(true)}
            className="h-8 w-auto object-contain"
          />
        ) : (
          <img
            src={watarMonogram}
            alt="WATAR"
            className="w-8 h-8 object-contain"
          />
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-6 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          if (item.ownerOnly && !isOwner) return null;
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center px-6 py-3 font-semibold text-sm tracking-wider uppercase transition-colors border-s-[3px] ${
                  isActive
                    ? 'border-[#CCFF00] bg-[#202222] text-white'
                    : 'border-transparent text-[#868989] hover:bg-[#202222] hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-5 h-5 ${collapsed ? 'mx-auto' : 'me-3'} ${isActive ? 'text-[#CCFF00]' : ''}`}
                    strokeWidth={2}
                  />
                  {!collapsed && t(item.labelKey)}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* User Badge */}
      <div className="p-4 border-t border-[#2A2C2C]">
        <div className="flex items-center justify-between p-3 bg-[#CCFF00] rounded-xl">
          <div className="flex items-center min-w-0">
            <User className="w-5 h-5 text-[#111111] me-2.5 shrink-0" strokeWidth={2} />
            {!collapsed && (
              <div className="truncate">
                <div className="text-[#111111] font-extrabold uppercase text-xs tracking-wider truncate" dir="ltr">
                  {user?.username || 'SYSTEM'}
                </div>
                <div className="text-[#111111]/80 font-bold text-[10px] uppercase tracking-widest">
                  {isOwner ? t('common.roles.owner') : t('common.roles.reception')}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
