'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Building2, Users, Ticket, Zap } from 'lucide-react';

const navItems = [
  { label: 'Dashboard', href: '/', icon: LayoutDashboard, section: 'OVERVIEW' },
  { label: 'Stations', href: '/', icon: Building2, section: 'FLEET' },
  { label: 'Technicians', href: '/technicians', icon: Users, section: 'FLEET' },
  { label: 'Tickets', href: '/tickets', icon: Ticket, section: 'MAINTENANCE' },
];

export default function NavBar() {
  const pathname = usePathname();

  const grouped: Record<string, typeof navItems> = {};
  navItems.forEach(item => {
    if (!grouped[item.section]) grouped[item.section] = [];
    grouped[item.section].push(item);
  });

  return (
    <aside className="fixed left-0 top-0 h-screen w-60 bg-white border-r border-gray-100 flex flex-col z-50">
      {/* Purple accent line */}
      <div className="h-0.5 bg-gradient-to-r from-purple-600 via-purple-400 to-purple-100" />

      {/* Brand */}
      <div className="px-5 pt-5 pb-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-purple-600 flex items-center justify-center shadow-md shadow-purple-200">
          <Zap className="w-5 h-5 text-white" strokeWidth={2.5} />
        </div>
        <div>
          <span className="text-xl font-black tracking-tight text-gray-900">FIXT</span>
          <p className="text-[10px] text-gray-400 -mt-0.5 font-medium tracking-wide">EV Maintenance</p>
        </div>
      </div>

      <nav className="flex-1 px-3 mt-2 space-y-5 overflow-y-auto">
        {Object.entries(grouped).map(([section, items]) => (
          <div key={section}>
            <p className="px-3 mb-1.5 text-[9px] font-bold uppercase tracking-widest text-gray-300">{section}</p>
            <div className="space-y-0.5">
              {items.map(item => {
                const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-purple-50 text-purple-700'
                        : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
                    }`}
                  >
                    <item.icon className={`w-[18px] h-[18px] shrink-0 ${isActive ? 'text-purple-600' : 'text-gray-400'}`} />
                    {item.label}
                    {isActive && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-purple-500" />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <p className="text-[10px] text-gray-400 font-medium">All systems operational</p>
        </div>
      </div>
    </aside>
  );
}
