import React, { useState, useEffect, useRef } from 'react';
import { useSearch } from '../../context/SearchContext.jsx';
import { searchGlobal, highlightMatch } from '../../services/globalSearchService.js';
import {
  Search,
  X,
  ArrowRight,
  Sparkles,
  Command,
  Database,
  Users,
  Building2,
  ListTodo,
  CheckCircle2,
  Phone,
  MapPin,
  Clock,
  Zap,
  Activity,
  Layers,
  ChevronRight,
  Trash2,
  Calendar,
  DollarSign,
  ShieldCheck,
  Navigation,
  Globe,
  FileSpreadsheet,
  Settings,
  Flag,
  CheckSquare,
  AlertTriangle
} from 'lucide-react';

const ICON_MAP = {
  Activity,
  AlertTriangle,
  UserCheck: Users,
  Users,
  ShieldCheck,
  Database,
  Building2,
  FileSpreadsheet,
  Flag,
  Navigation,
  Zap,
  Map: MapPin,
  DollarSign,
  CheckSquare,
  ListTodo,
  Sparkles,
  Calendar,
  Globe,
  MessageSquare: Activity,
  Mail: Activity,
  Shield: ShieldCheck,
  Settings
};

export const GlobalSearchModal = ({ onNavigateGlobal }) => {
  const {
    isSearchOpen,
    closeSearch,
    searchQuery,
    setSearchQuery,
    activeCategory,
    setActiveCategory,
    recentSearches,
    recordSearch,
    handleClearRecents
  } = useSearch();

  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const resultsContainerRef = useRef(null);

  // Auto-focus input when modal opens
  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          inputRef.current.select();
        }
      }, 50);
    }
  }, [isSearchOpen]);

  // Reset selected index when query or category changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery, activeCategory]);

  if (!isSearchOpen) return null;

  const searchResults = searchGlobal(searchQuery, { category: activeCategory });
  const allDisplayItems = searchResults.allResults || [];

  const handleSelectItem = (item) => {
    if (searchQuery.trim()) {
      recordSearch(searchQuery.trim());
    }
    closeSearch();

    if (item.type === 'module') {
      if (onNavigateGlobal) {
        onNavigateGlobal(item.viewId);
      }
    } else if (item.type === 'personnel') {
      if (item.role === 'Candidate') {
        if (onNavigateGlobal) onNavigateGlobal('dashboard');
      } else if (item.role === 'Campaign Manager') {
        if (onNavigateGlobal) onNavigateGlobal('campaign-manager');
      } else {
        if (onNavigateGlobal) onNavigateGlobal('volunteers');
      }
    } else if (item.type === 'electoral_data') {
      if (onNavigateGlobal) onNavigateGlobal('electoral-data-hub');
    } else if (item.type === 'task') {
      if (onNavigateGlobal) onNavigateGlobal('task-assignment');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < allDisplayItems.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : allDisplayItems.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (allDisplayItems[selectedIndex]) {
        handleSelectItem(allDisplayItems[selectedIndex]);
      }
    }
  };

  const categories = [
    { id: 'all', label: 'All Results', count: (searchResults.modules.length + searchResults.personnel.length + searchResults.data.length + searchResults.tasks.length) },
    { id: 'modules', label: 'Modules & Tools', count: searchResults.modules.length, icon: Layers },
    { id: 'personnel', label: 'Managers & Team', count: searchResults.personnel.length, icon: Users },
    { id: 'data', label: 'Data & Constituencies', count: searchResults.data.length, icon: Database },
    { id: 'tasks', label: 'Tasks & Operations', count: searchResults.tasks.length, icon: ListTodo }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-20 px-3 sm:px-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      {/* Click outside backdrop */}
      <div className="fixed inset-0" onClick={closeSearch} />

      {/* Main Command Modal Card */}
      <div
        className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh] z-10 animate-in zoom-in-95 duration-150"
        onKeyDown={handleKeyDown}
      >
        {/* Top Search Input Bar */}
        <div className="p-3 sm:p-4 border-b border-slate-200 bg-slate-50/70 flex items-center space-x-3">
          <div className="p-2 bg-blue-600 text-white rounded-xl shadow-xs">
            <Search className="w-5 h-5" />
          </div>

          <div className="flex-1 relative">
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search all modules, managers, booths, tasks, constituencies, data..."
              className="w-full bg-transparent text-slate-900 font-semibold text-sm sm:text-base placeholder:text-slate-400 outline-hidden pr-8"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-0 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="hidden sm:flex items-center space-x-1 px-2 py-1 bg-slate-200/80 rounded-lg text-[11px] font-bold text-slate-600">
            <span>ESC</span>
          </div>

          <button
            onClick={closeSearch}
            className="sm:hidden p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Category Chips */}
        <div className="px-3 sm:px-4 py-2 bg-slate-100/70 border-b border-slate-200 flex items-center space-x-1.5 overflow-x-auto text-xs no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap flex items-center space-x-1.5 cursor-pointer ${
                activeCategory === cat.id
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'bg-white text-slate-600 hover:bg-slate-200 hover:text-slate-900 border border-slate-200'
              }`}
            >
              {cat.icon && <cat.icon className="w-3.5 h-3.5" />}
              <span>{cat.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                  activeCategory === cat.id ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {cat.count}
              </span>
            </button>
          ))}
        </div>

        {/* Scrollable Results Area */}
        <div ref={resultsContainerRef} className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
          {/* Quick Suggestions & Recent Searches (When search is empty or short) */}
          {!searchQuery.trim() && (
            <div className="space-y-4">
              {recentSearches.length > 0 && (
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Recent Searches</span>
                    </span>
                    <button
                      onClick={handleClearRecents}
                      className="text-[11px] font-medium text-slate-400 hover:text-rose-600 flex items-center space-x-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Clear</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recentSearches.map((rec, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSearchQuery(rec)}
                        className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-600 transition-colors cursor-pointer"
                      >
                        {rec}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1">
                  Quick Access Modules
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {searchResults.modules.slice(0, 4).map((mod, idx) => {
                    const IconComp = ICON_MAP[mod.iconName] || Layers;
                    return (
                      <div
                        key={mod.id}
                        onClick={() => handleSelectItem(mod)}
                        className="p-3 bg-white hover:bg-blue-50/60 border border-slate-200 hover:border-blue-300 rounded-xl transition-all cursor-pointer flex items-center justify-between group"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-blue-100 text-blue-700 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-colors">
                            <IconComp className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900 group-hover:text-blue-700">
                              {mod.title}
                            </p>
                            <p className="text-[11px] text-slate-500 line-clamp-1">{mod.description}</p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600" />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Render Active Results */}
          {allDisplayItems.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Search className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">No results found for "{searchQuery}"</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Try searching by module name (e.g. "Voters", "GPS"), manager name (e.g. "Mohd. Tariq"), constituency (e.g. "Okhla"), or booth (e.g. "Booth #42").
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {allDisplayItems.map((item, index) => {
                const isSelected = index === selectedIndex;
                const IconComp = item.iconName ? ICON_MAP[item.iconName] || Layers : item.type === 'personnel' ? Users : item.type === 'electoral_data' ? Database : ListTodo;

                return (
                  <div
                    key={item.id || index}
                    onClick={() => handleSelectItem(item)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-blue-50/80 border-blue-400 shadow-xs ring-1 ring-blue-300'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    {/* Left: Icon & Details */}
                    <div className="flex items-start space-x-3.5 flex-1 min-w-0">
                      {item.photoUrl ? (
                        <img
                          src={item.photoUrl}
                          alt={item.name}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0 mt-0.5"
                        />
                      ) : (
                        <div
                          className={`p-2.5 rounded-xl shrink-0 mt-0.5 ${
                            item.type === 'module'
                              ? 'bg-blue-100 text-blue-700'
                              : item.type === 'personnel'
                              ? 'bg-emerald-100 text-emerald-700'
                              : item.type === 'electoral_data'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-purple-100 text-purple-700'
                          }`}
                        >
                          <IconComp className="w-4 h-4" />
                        </div>
                      )}

                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex items-center space-x-2 flex-wrap">
                          <span className="text-xs font-black text-slate-900 truncate">
                            {item.title || item.name}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                              item.type === 'module'
                                ? 'bg-blue-100 text-blue-800'
                                : item.type === 'personnel'
                                ? 'bg-emerald-100 text-emerald-800'
                                : item.type === 'electoral_data'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-purple-100 text-purple-800'
                            }`}
                          >
                            {item.badge || item.role || item.category || item.type}
                          </span>
                          {item.priority && (
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                item.priority === 'Urgent'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {item.priority}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-600 line-clamp-1">
                          {item.description || item.subtitle || item.zone || item.designation}
                        </p>

                        {/* Extra contextual metadata pill */}
                        <div className="flex items-center space-x-3 text-[11px] text-slate-500">
                          {item.phone && (
                            <span className="flex items-center space-x-1 text-slate-600 font-medium">
                              <Phone className="w-3 h-3 text-emerald-600" />
                              <span>{item.phone}</span>
                            </span>
                          )}
                          {item.electorate && (
                            <span className="font-semibold text-blue-700">{item.electorate}</span>
                          )}
                          {item.boothCount && (
                            <span className="hidden sm:inline text-slate-500">• {item.boothCount}</span>
                          )}
                          {item.assignee && (
                            <span className="text-slate-700 font-medium">Assignee: {item.assignee}</span>
                          )}
                          {item.coverage && (
                            <span className="text-emerald-700 font-bold">{item.coverage}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Quick Action Button */}
                    <div className="shrink-0 flex items-center self-end sm:self-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectItem(item);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
                          isSelected
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-700 hover:bg-blue-600 hover:text-white'
                        }`}
                      >
                        <span>
                          {item.type === 'module'
                            ? 'Open'
                            : item.type === 'personnel'
                            ? 'View Profile'
                            : item.type === 'electoral_data'
                            ? 'Explore'
                            : 'Open Task'}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <div className="flex items-center space-x-3">
            <span className="flex items-center space-x-1">
              <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded font-mono text-[10px] shadow-2xs">↑</kbd>
              <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded font-mono text-[10px] shadow-2xs">↓</kbd>
              <span>to navigate</span>
            </span>
            <span className="flex items-center space-x-1">
              <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded font-mono text-[10px] shadow-2xs">↵</kbd>
              <span>to open</span>
            </span>
            <span className="flex items-center space-x-1">
              <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded font-mono text-[10px] shadow-2xs">ESC</kbd>
              <span>to close</span>
            </span>
          </div>

          <div className="flex items-center space-x-1.5 font-bold text-slate-700">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Campaign Global Command & Search Engine</span>
          </div>
        </div>
      </div>
    </div>
  );
};
