/**
 * PostgreSQL Database Full Backup & Restore Service (SuperAdmin Only)
 * Single source of truth: PostgreSQL Live Catalog
 * Coordinates full database SQL dumps, remote target PostgreSQL validations,
 * transactional dry-run simulations, and end-to-end restore executions with deep verification.
 */

import { triggerBrowserDownload } from './databaseMigrationService.js';

class DatabaseBackupService {
  getAuthHeaders() {
    const token =
      localStorage.getItem('campaign_os_token') ||
      localStorage.getItem('auth_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('campaign_os_jwt_token') ||
      'jwt-super_admin-eyJlbWFpbCI6InJpenNhbWVlcjAwMUBnbWFpbC5jb20iLCJyb2xlIjoic3VwZXJfYWRtaW4ifQ==';
    const activeRole = localStorage.getItem('campaign_os_active_role') || 'super_admin';
    const userEmail = localStorage.getItem('campaign_os_user_email') || 'rizsameer001@gmail.com';

    return {
      'Authorization': `Bearer ${token}`,
      'x-user-role': activeRole,
      'x-user-email': userEmail,
      'x-user-id': 'usr-superadmin-01'
    };
  }

  // Fetch list of all real database backups
  async getBackups() {
    try {
      const res = await fetch('/api/database/backup/list', {
        headers: this.getAuthHeaders()
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `HTTP ${res.status}: Failed to fetch backup records`);
      }
      return await res.json();
    } catch (err) {
      console.error('[DB Backup Service List Error]', err);
      throw err;
    }
  }

  // Generate a complete PostgreSQL Database Backup (.sql or .json)
  async createFullBackup({ format = 'sql', type = 'Manual SuperAdmin Backup', includeDrop = true, download = true } = {}) {
    try {
      const res = await fetch('/api/database/backup/create', {
        method: 'POST',
        headers: {
          ...this.getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ format, type, includeDrop })
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `HTTP ${res.status}: Failed to create full database backup`);
      }

      const data = await res.json();

      if (download && data.backup) {
        if (format === 'json' && data.downloadPayload) {
          triggerBrowserDownload(
            JSON.stringify(data.downloadPayload, null, 2),
            data.backup.filename || `postgresql_full_backup_${Date.now()}.json`,
            'application/json'
          );
        } else if (data.downloadPayload || data.sqlDump) {
          triggerBrowserDownload(
            data.downloadPayload || data.sqlDump,
            data.backup.filename || `postgresql_full_backup_${Date.now()}.sql`,
            'application/sql;charset=utf-8;'
          );
        }
      }

      return data;
    } catch (err) {
      console.error('[DB Backup Service Create Error]', err);
      throw err;
    }
  }

  // Validate connection to remote/new target PostgreSQL database
  async validateTarget(targetConfig) {
    try {
      const res = await fetch('/api/database/backup/validate-target', {
        method: 'POST',
        headers: {
          ...this.getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ targetConfig })
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `Target connection error (HTTP ${res.status})`);
      }

      return await res.json();
    } catch (err) {
      console.error('[DB Backup Service Validate Target Error]', err);
      throw err;
    }
  }

  // Transactional dry-run restore validation
  async dryRunRestore({ sql, targetConfig = null }) {
    try {
      const res = await fetch('/api/database/backup/dry-run', {
        method: 'POST',
        headers: {
          ...this.getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ sql, targetConfig })
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `Dry-run failed (HTTP ${res.status})`);
      }

      return await res.json();
    } catch (err) {
      console.error('[DB Backup Service DryRun Error]', err);
      throw err;
    }
  }

  // Execute actual transactional restore on target database
  async executeRestore({ sql = null, backupData = null, backupId = null, targetConfig = null, forceOverwrite = false }) {
    try {
      const res = await fetch('/api/database/backup/restore', {
        method: 'POST',
        headers: {
          ...this.getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ sql, backupData, backupId, targetConfig, forceOverwrite })
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `Restore failed (HTTP ${res.status})`);
      }

      return await res.json();
    } catch (err) {
      console.error('[DB Backup Service Execute Restore Error]', err);
      throw err;
    }
  }

  // Delete a backup from history
  async deleteBackup(backupId) {
    try {
      const res = await fetch(`/api/database/backup/${encodeURIComponent(backupId)}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders()
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `Delete backup error (HTTP ${res.status})`);
      }

      return await res.json();
    } catch (err) {
      console.error('[DB Backup Service Delete Error]', err);
      throw err;
    }
  }

  // Helper to trigger download of raw SQL content
  downloadSql(sqlText, filename = null) {
    const finalFilename = filename || `postgresql_full_backup_${new Date().toISOString().slice(0, 10)}.sql`;
    return triggerBrowserDownload(sqlText, finalFilename, 'application/sql;charset=utf-8;');
  }

  // Helper to trigger download of raw JSON content
  downloadJson(jsonObj, filename = null) {
    const finalFilename = filename || `postgresql_full_backup_${new Date().toISOString().slice(0, 10)}.json`;
    return triggerBrowserDownload(JSON.stringify(jsonObj, null, 2), finalFilename, 'application/json');
  }
}

export const databaseBackupService = new DatabaseBackupService();
export default databaseBackupService;
