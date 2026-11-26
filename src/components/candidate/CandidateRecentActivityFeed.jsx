import React from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  ChevronRight,
  MapPin,
  Paperclip,
  ExternalLink
} from 'lucide-react';

export const CandidateRecentActivityFeed = ({
  candidate,
  cmTasks = [],
  personalTasks = [],
  fieldActivities = [],
  onNavigateTab
}) => {
  const activities = [];

  (Array.isArray(fieldActivities) ? fieldActivities : []).slice(0, 8).forEach((fa) => {
    const rawTs = fa.createdAt || fa.created_at || null;
    const lat = fa.latitude != null ? Number(fa.latitude) : null;
    const lng = fa.longitude != null ? Number(fa.longitude) : null;
    const acc = fa.gpsAccuracy != null ? Number(fa.gpsAccuracy) : (fa.gps_accuracy != null ? Number(fa.gps_accuracy) : null);
    const evidenceItems = Array.isArray(fa.evidenceItems) ? fa.evidenceItems : [];
    const primaryEvidenceUrl = evidenceItems[0]?.secureUrl || fa.evidenceUrl || fa.evidence_url || null;

    activities.push({
      id: `field-${fa.id}`,
      category: 'field_activity',
      badge: fa.activityType || fa.activity_type || 'Field Activity',
      title: `${fa.volunteerName || fa.volunteer_name || 'Field Volunteer'} — ${fa.activityType || fa.activity_type || 'Field Activity'}`,
      description: fa.notes || fa.feedbackNotes || fa.locationText || 'Field update recorded',
      actor: fa.volunteerName || fa.volunteer_name || null,
      location: [fa.wardName || fa.ward_name, fa.boothNumber ? `Booth #${fa.boothNumber}` : null].filter(Boolean).join(' • '),
      lat,
      lng,
      acc,
      evidenceCount: evidenceItems.length || (primaryEvidenceUrl ? 1 : 0),
      evidenceUrl: primaryEvidenceUrl,
      time: rawTs ? new Date(rawTs).toLocaleString() : 'Recorded',
      sortTime: rawTs ? new Date(rawTs).getTime() : 0,
      icon: MapPin,
      tab: 'analytics'
    });
  });

  [...cmTasks, ...personalTasks]
    .filter(t => t.status === 'Completed' || t.status === 'In Progress' || t.status === 'Submitted for Review')
    .slice(0, 6)
    .forEach((t) => {
      const rawTs = t.updatedAt || t.updated_at || t.dueDate || null;
      activities.push({
        id: `act-${t.id}`,
        category: 'task',
        badge: t.status,
        title: `${t.title} (${t.status})`,
        description: t.description || `Assigned to ${t.assignedManagerName || t.assignedTo || 'Operations Team'}`,
        time: t.dueDate || 'Recent',
        sortTime: rawTs ? new Date(rawTs).getTime() : 0,
        icon: CheckCircle2,
        tab: 'tasks'
      });
    });

  activities.sort((a, b) => (b.sortTime || 0) - (a.sortTime || 0));
  const visibleActivities = activities.slice(0, 10);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <span className="p-2 rounded-xl bg-slate-50 text-slate-700 border border-slate-200/60">
            <Activity className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Recent Campaign Activity
            </h2>
            <p className="text-xs font-semibold text-slate-500">
              Verified field logs, GPS evidence, and task operations for {candidate?.name || 'Candidate'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab && onNavigateTab('tasks')}
          className="text-xs font-bold text-amber-700 hover:text-amber-800 hover:underline flex items-center cursor-pointer"
        >
          View All Tasks <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
        </button>
      </div>

      {/* Chronological Timeline List */}
      {visibleActivities.length > 0 ? (
        <div className="relative pl-4 sm:pl-6 space-y-4 before:absolute before:left-2 sm:before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
          {visibleActivities.map((item) => {
            const isField = item.category === 'field_activity';
            return (
              <div
                key={item.id}
                onClick={() => onNavigateTab && onNavigateTab(item.tab)}
                className="relative group cursor-pointer"
              >
                {/* Dot Icon Indicator */}
                <div className={`absolute -left-4 sm:-left-6 top-1 w-5 h-5 rounded-full bg-white border-2 flex items-center justify-center shadow-xs ${
                  isField ? 'border-blue-500' : 'border-amber-500'
                }`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${isField ? 'bg-blue-600' : 'bg-amber-600'}`} />
                </div>

                {/* Activity Card */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-white group-hover:border-amber-400 group-hover:bg-slate-50/50 transition-all space-y-1.5">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        isField ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}>
                        {item.badge}
                      </span>
                      <h4 className="text-xs font-black text-slate-900 group-hover:text-amber-700 transition-colors">
                        {item.title}
                      </h4>
                    </div>
                    <span className="text-[10px] font-semibold text-slate-400 flex items-center shrink-0">
                      <Clock className="w-3 h-3 mr-1" />
                      {item.time}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 font-medium leading-relaxed">
                    {item.description}
                  </p>

                  {isField && (item.location || (item.lat != null && item.lng != null) || item.evidenceCount > 0) && (
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] text-slate-600">
                      {item.location && (
                        <span className="font-semibold text-slate-700">{item.location}</span>
                      )}
                      {item.lat != null && item.lng != null && (
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${item.lat}&mlon=${item.lng}#map=16/${item.lat}/${item.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono hover:bg-emerald-100"
                        >
                          <MapPin className="w-3 h-3" />
                          <span>{item.lat.toFixed(4)}, {item.lng.toFixed(4)}{item.acc != null ? ` (±${item.acc}m)` : ''}</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                      {item.evidenceCount > 0 && item.evidenceUrl && (
                        <a
                          href={item.evidenceUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold hover:bg-blue-100"
                        >
                          <Paperclip className="w-3 h-3" />
                          <span>{item.evidenceCount} Evidence File{item.evidenceCount > 1 ? 's' : ''}</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-6 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
          <p className="text-sm font-bold text-slate-700">No Recent Activity</p>
          <p className="text-xs text-slate-400 mt-0.5">Campaign actions and verified field updates will appear here.</p>
        </div>
      )}
    </div>
  );
};
