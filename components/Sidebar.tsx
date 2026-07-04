import React from 'react';
import { LegalCategory } from '../types';
import { 
  ScaleIcon, 
  HomeIcon, 
  ShieldIcon, 
  BriefcaseIcon, 
  BuildingIcon, 
  GridIcon, 
  XIcon 
} from './Icons';

interface SidebarProps {
  activeCategory: LegalCategory;
  onSelectCategory: (category: LegalCategory) => void;
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORIES = [
  { id: LegalCategory.GENERAL, label: '综合法律', icon: GridIcon },
  { id: LegalCategory.CIVIL, label: '民法典', icon: HomeIcon },
  { id: LegalCategory.CRIMINAL, label: '刑法', icon: ShieldIcon },
  { id: LegalCategory.LABOR, label: '劳动法', icon: BriefcaseIcon },
  { id: LegalCategory.COMMERCIAL, label: '公司法', icon: BuildingIcon },
];

const Sidebar: React.FC<SidebarProps> = ({ activeCategory, onSelectCategory, isOpen, onClose }) => {
  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside 
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white transform transition-transform duration-300 ease-in-out lg:transform-none flex flex-col h-full shadow-2xl lg:shadow-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header Logo Area */}
        <div className="p-6 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-amber-500 rounded-lg text-slate-900">
               <ScaleIcon className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-serif font-bold tracking-wide">律盘</h1>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden text-slate-400 hover:text-white">
            <XIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-6 px-3 space-y-1">
          <p className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">法律分类</p>
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  onSelectCategory(cat.id);
                  if (window.innerWidth < 1024) onClose();
                }}
                className={`w-full flex items-center gap-3 px-3 py-3 text-sm font-medium rounded-xl transition-all duration-200 ${
                  isActive 
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20' 
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-white'}`} />
                {cat.label}
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800">
          <div className="bg-slate-800/50 rounded-xl p-3">
             <p className="text-xs text-slate-400 leading-relaxed text-center">
               基于 DeepSeek V4<br/>智能法律解读
             </p>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
