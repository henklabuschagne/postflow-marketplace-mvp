/**
 * DevApiPanel — Developer tool for Phase 3 error resilience testing.
 *
 * Exposes apiConfig controls (error rate, latency, logging) in a
 * collapsible floating panel. Only visible when the logged-in user
 * has an Admin or SuperAdmin role.
 *
 * Usage:
 *   Bump errorRate to 0.15–0.3, then exercise comments, schedule,
 *   likes, replies, polls, etc. to verify graceful degradation.
 */

import { useState, useEffect } from 'react';
import { Bug, ChevronDown, ChevronUp, Zap, Clock, AlertTriangle, Eye, Database } from 'lucide-react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { apiConfig } from '../../lib/api/config';
import { appStore } from '../../lib/appStore';
import { useAppStore } from '../../hooks/useAppStore';

export function DevApiPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [showDomains, setShowDomains] = useState(false);
  const [errorRate, setErrorRate] = useState(apiConfig.errorRate);
  const [latencyMin, setLatencyMin] = useState(apiConfig.latency.min);
  const [latencyMax, setLatencyMax] = useState(apiConfig.latency.max);
  const [logging, setLogging] = useState(apiConfig.logging);

  // Sync local state → apiConfig on every change
  useEffect(() => {
    apiConfig.errorRate = errorRate;
  }, [errorRate]);

  useEffect(() => {
    apiConfig.latency.min = latencyMin;
    apiConfig.latency.max = latencyMax;
  }, [latencyMin, latencyMax]);

  useEffect(() => {
    apiConfig.logging = logging;
  }, [logging]);

  const presets = [
    { label: 'Off', rate: 0 },
    { label: '10%', rate: 0.1 },
    { label: '15%', rate: 0.15 },
    { label: '25%', rate: 0.25 },
    { label: '50%', rate: 0.5 },
  ];

  const latencyPresets = [
    { label: 'Fast', min: 20, max: 80 },
    { label: 'Normal', min: 80, max: 250 },
    { label: 'Slow', min: 500, max: 1500 },
    { label: '3G', min: 1000, max: 3000 },
  ];

  const isActive = errorRate > 0 || latencyMin > 250 || logging;

  return (
    <div className="fixed bottom-4 right-4 z-[9990]">
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg shadow-lg border transition-all text-xs ${
          isActive
            ? 'bg-amber-500 text-white border-amber-600 hover:bg-amber-600'
            : 'bg-card text-muted-foreground border-border hover:bg-muted'
        }`}
      >
        <Bug className="w-3.5 h-3.5" />
        <span>Dev API</span>
        {isActive && (
          <Badge variant="secondary" className="text-[10px] px-1 py-0 bg-white/20 text-white">
            {errorRate > 0 ? `${(errorRate * 100).toFixed(0)}% err` : 'active'}
          </Badge>
        )}
        {isOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
      </button>

      {/* Panel */}
      {isOpen && (
        <div className="absolute bottom-12 right-0 w-72 bg-card border border-border rounded-lg shadow-2xl overflow-hidden">
          <div className="p-3 border-b border-border bg-muted/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bug className="w-4 h-4 text-amber-500" />
                <span className="text-sm" style={{ fontWeight: 600 }}>Mock API Controls</span>
              </div>
              <span className="text-[10px] text-muted-foreground">Phase 3 Testing</span>
            </div>
          </div>

          <div className="p-3 space-y-4">
            {/* Error Rate */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                <span className="text-xs" style={{ fontWeight: 500 }}>Error Rate</span>
                <span className="text-xs text-muted-foreground ml-auto font-mono">
                  {(errorRate * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={errorRate}
                onChange={(e) => setErrorRate(parseFloat(e.target.value))}
                className="w-full mb-2"
              />
              <div className="flex gap-1">
                {presets.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => setErrorRate(p.rate)}
                    className={`flex-1 text-[10px] py-1 rounded border transition-colors ${
                      Math.abs(errorRate - p.rate) < 0.01
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-muted border-border hover:bg-muted/80'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Latency */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-3.5 h-3.5 text-blue-500" />
                <span className="text-xs" style={{ fontWeight: 500 }}>Latency</span>
                <span className="text-xs text-muted-foreground ml-auto font-mono">
                  {latencyMin}–{latencyMax}ms
                </span>
              </div>
              <div className="flex gap-1">
                {latencyPresets.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => { setLatencyMin(p.min); setLatencyMax(p.max); }}
                    className={`flex-1 text-[10px] py-1 rounded border transition-colors ${
                      latencyMin === p.min && latencyMax === p.max
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-muted border-border hover:bg-muted/80'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Logging */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="w-3.5 h-3.5 text-green-500" />
                <span className="text-xs" style={{ fontWeight: 500 }}>Console Logging</span>
              </div>
              <button
                onClick={() => setLogging(!logging)}
                className={`px-2 py-1 text-[10px] rounded border transition-colors ${
                  logging
                    ? 'bg-green-500 text-white border-green-600'
                    : 'bg-muted border-border'
                }`}
              >
                {logging ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Store Domain Counts */}
            <div className="pt-3 mt-1 border-t border-border">
              <button
                onClick={() => setShowDomains(!showDomains)}
                className="flex items-center justify-between w-full"
              >
                <div className="flex items-center gap-2">
                  <Database className="w-3.5 h-3.5 text-cyan-500" />
                  <span className="text-xs" style={{ fontWeight: 500 }}>Store Domains</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {(() => {
                      const counts = [
                        appStore.approvals.length,
                        appStore.notifications.length,
                        appStore.activity.length,
                        appStore.teamMembers.length,
                        appStore.scheduleTasks.length,
                        appStore.comments.length,
                        appStore.messages.length,
                        appStore.chats.length,
                        appStore.workspaceFileVersions.length,
                        appStore.versionFileVersions.length,
                        appStore.timelineComments.length,
                        appStore.externalStorageLinks.length,
                        appStore.userAvailability.length,
                        appStore.changeRequests.length,
                        appStore.invitations.length,
                        appStore.customTeams.length,
                        appStore.featureFlags.length,
                        appStore.actionItems.length,
                        appStore.reviewSessions.length,
                        appStore.scheduleApprovals.length,
                        appStore.versionControlAssets.length,
                        appStore.versions.length,
                        appStore.episodes.length,
                        appStore.sequences.length,
                        appStore.shots.length,
                      ];
                      return counts.reduce((a, b) => a + b, 0) + ' items';
                    })()}
                  </span>
                  {showDomains ? <ChevronUp className="w-3 h-3 text-muted-foreground" /> : <ChevronDown className="w-3 h-3 text-muted-foreground" />}
                </div>
              </button>

              {showDomains && (
                <div className="mt-2 space-y-0.5 max-h-48 overflow-y-auto">
                  {[
                    { label: 'Approvals', count: appStore.approvals.length },
                    { label: 'Notifications', count: appStore.notifications.length },
                    { label: 'Activity', count: appStore.activity.length },
                    { label: 'Team Members', count: appStore.teamMembers.length },
                    { label: 'Schedule Tasks', count: appStore.scheduleTasks.length },
                    { label: 'Comments', count: appStore.comments.length },
                    { label: 'Messages', count: appStore.messages.length },
                    { label: 'Chats', count: appStore.chats.length },
                    { label: 'Workspace File Versions', count: appStore.workspaceFileVersions.length },
                    { label: 'Version File Versions', count: appStore.versionFileVersions.length },
                    { label: 'Timeline Comments', count: appStore.timelineComments.length },
                    { label: 'External Storage Links', count: appStore.externalStorageLinks.length },
                    { label: 'User Availability', count: appStore.userAvailability.length },
                    { label: 'Change Requests', count: appStore.changeRequests.length },
                    { label: 'Invitations', count: appStore.invitations.length },
                    { label: 'Custom Teams', count: appStore.customTeams.length },
                    { label: 'Feature Flags', count: appStore.featureFlags.length },
                    { label: 'Action Items', count: appStore.actionItems.length },
                    { label: 'Review Sessions', count: appStore.reviewSessions.length },
                    { label: 'Schedule Approvals', count: appStore.scheduleApprovals.length },
                    { label: 'Timeline Data', count: appStore.timelineData.comments.length + appStore.timelineData.markers.length, suffix: `(${appStore.timelineData.comments.length}c + ${appStore.timelineData.markers.length}m)` },
                    { label: 'VC Assets (computed)', count: appStore.versionControlAssets.length, suffix: `(from ${appStore.versions.length} unified ver)` },
                    { label: 'Unified Versions', count: appStore.versions.length },
                    { label: 'Unified Comments', count: appStore.unifiedComments.length },
                    { label: 'Timeline Comments (computed)', count: appStore.timelineComments.length },
                    { label: 'Episodes', count: appStore.episodes.length },
                    { label: 'Sequences', count: appStore.sequences.length },
                    { label: 'Shots', count: appStore.shots.length },
                  ].map(({ label, count, suffix }) => (
                    <div key={label} className="flex items-center justify-between px-1 py-0.5">
                      <span className="text-[10px] text-muted-foreground truncate">{label}</span>
                      <span className="text-[10px] font-mono text-foreground ml-2 whitespace-nowrap">
                        {count}{suffix ? ` ${suffix}` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Persistence Info + Reset */}
            <div className="pt-3 mt-1 border-t border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="w-3.5 h-3.5 text-violet-500" />
                  <span className="text-xs" style={{ fontWeight: 500 }}>Data Persistence</span>
                </div>
                <span className="text-[10px] text-muted-foreground">
                  {appStore.hasPersistedData() ? 'Saved' : 'Default'}
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground mt-1 mb-2">
                All changes persist in localStorage across reloads.
              </p>
              <button
                onClick={() => {
                  if (window.confirm('Reset all data to initial demo state? This clears everything you\'ve added (projects, comments, tasks, etc.) and reloads the app.')) {
                    appStore.resetAllData();
                  }
                }}
                className="w-full text-[10px] py-1.5 rounded border border-red-300 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
              >
                Reset All Data to Defaults
              </button>
            </div>
          </div>

          {/* Status Bar */}
          <div className={`px-3 py-2 border-t text-[10px] ${
            errorRate > 0.2
              ? 'bg-red-50 dark:bg-red-950/20 border-red-200 text-red-600'
              : errorRate > 0
                ? 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 text-amber-600'
                : 'bg-muted/30 border-border text-muted-foreground'
          }`}>
            {errorRate === 0 && 'No errors injected — normal operation'}
            {errorRate > 0 && errorRate <= 0.15 && `Low error rate — ~${(errorRate * 100).toFixed(0)}% of API calls will fail`}
            {errorRate > 0.15 && errorRate <= 0.3 && `Moderate error rate — stress testing mode`}
            {errorRate > 0.3 && `High error rate — chaos testing mode`}
          </div>
        </div>
      )}
    </div>
  );
}