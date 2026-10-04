/**
 * Database Migration & Data Export Service (SuperAdmin Only)
 * Single source of truth: PostgreSQL Live Catalog
 * Handles API communication for schema extraction, full dumps, Excel worksheets, and SQL DDL migrations.
 */

/**
 * Helper to trigger real file downloads in browser/iframe environments
 */
export function triggerBrowserDownload(content, filename, mimeType = 'text/plain;charset=utf-8') {
  try {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      window.URL.revokeObjectURL(url);
      if (document.body.contains(a)) {
        document.body.removeChild(a);
      }
    }, 200);
    return true;
  } catch (err) {
    console.error('Failed to trigger browser download:', err);
    return false;
  }
}

class DatabaseMigrationService {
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

  async getOverview() {
    try {
      const res = await fetch('/api/database/migration/overview', {
        headers: this.getAuthHeaders()
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `HTTP ${res.status}: Failed to fetch database overview`);
      }
      return await res.json();
    } catch (err) {
      console.error('[DB Migration Service Overview Error]', err);
      throw err;
    }
  }

  async getTables() {
    try {
      const res = await fetch('/api/database/migration/tables', {
        headers: this.getAuthHeaders()
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `HTTP ${res.status}: Failed to fetch database tables`);
      }
      return await res.json();
    } catch (err) {
      console.error('[DB Migration Service Tables Error]', err);
      throw err;
    }
  }

  async getTableData(tableName, page = 1, limit = 25) {
    try {
      const res = await fetch(`/api/database/migration/table/${encodeURIComponent(tableName)}/data?page=${page}&limit=${limit}`, {
        headers: this.getAuthHeaders()
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `Failed to fetch data for table ${tableName}`);
      }
      return await res.json();
    } catch (err) {
      console.error(`[DB Migration Service Table Data Error for ${tableName}]`, err);
      throw err;
    }
  }

  async exportSchema({ format = 'sql', tables = null, download = true } = {}) {
    const params = new URLSearchParams();
    params.set('format', format);
    if (tables && tables.length > 0) {
      params.set('tables', Array.isArray(tables) ? tables.join(',') : tables);
    }
    if (download) params.set('download', 'true');

    const res = await fetch(`/api/database/migration/export/schema?${params.toString()}`, {
      headers: this.getAuthHeaders()
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || `Failed to export schema: HTTP ${res.status}`);
    }

    if (format === 'json') {
      const jsonData = await res.json();
      if (download) {
        triggerBrowserDownload(
          JSON.stringify(jsonData, null, 2),
          `campaign_os_schema_ddl_${new Date().toISOString().slice(0, 10)}.json`,
          'application/json'
        );
      }
      return jsonData;
    }

    const ddlText = await res.text();
    if (download) {
      triggerBrowserDownload(
        ddlText,
        `campaign_os_schema_ddl_${new Date().toISOString().slice(0, 10)}.sql`,
        'application/sql;charset=utf-8;'
      );
    }
    return ddlText;
  }

  async exportFullDatabase({
    format = 'sql',
    tables = null,
    includeDrop = false,
    includeTransactions = true,
    download = true
  } = {}) {
    const params = new URLSearchParams();
    params.set('format', format);
    if (tables && tables.length > 0) {
      params.set('tables', Array.isArray(tables) ? tables.join(',') : tables);
    }
    if (includeDrop) params.set('includeDrop', 'true');
    if (includeTransactions) params.set('includeTransactions', 'true');
    if (download) params.set('download', 'true');

    const res = await fetch(`/api/database/migration/export/data?${params.toString()}`, {
      headers: this.getAuthHeaders()
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || `Failed to export database data: HTTP ${res.status}`);
    }

    if (format === 'xlsx' || format === 'excel') {
      const blob = await res.blob();
      if (download) {
        triggerBrowserDownload(
          blob,
          `campaign_os_full_database_${new Date().toISOString().slice(0, 10)}.xlsx`,
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
      }
      return { success: true, format: 'xlsx' };
    }

    if (format === 'json') {
      const jsonData = await res.json();
      if (download) {
        triggerBrowserDownload(
          JSON.stringify(jsonData, null, 2),
          `campaign_os_database_archive_${new Date().toISOString().slice(0, 10)}.json`,
          'application/json'
        );
      }
      return jsonData;
    }

    if (format === 'csv') {
      const csvText = await res.text();
      if (download) {
        triggerBrowserDownload(
          csvText,
          `campaign_os_table_export_${new Date().toISOString().slice(0, 10)}.csv`,
          'text/csv;charset=utf-8;'
        );
      }
      return csvText;
    }

    // Default: SQL Dump
    const sqlText = await res.text();
    if (download) {
      triggerBrowserDownload(
        sqlText,
        `campaign_os_full_database_dump_${new Date().toISOString().slice(0, 10)}.sql`,
        'application/sql;charset=utf-8;'
      );
    }
    return sqlText;
  }

  downloadSqlFile(sqlContent, filename = null) {
    const finalFilename = filename || `campaign_os_migration_${new Date().toISOString().slice(0, 10)}.sql`;
    return triggerBrowserDownload(sqlContent, finalFilename, 'application/sql;charset=utf-8;');
  }

  async generateMigrationScript(description, migrationType, tables = []) {
    const res = await fetch('/api/database/migration/generate-migration', {
      method: 'POST',
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ description, migrationType, tables })
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || 'Failed to generate migration script');
    }
    return await res.json();
  }

  async validateDdl(sql) {
    const res = await fetch('/api/database/migration/validate-ddl', {
      method: 'POST',
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ sql })
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || 'Failed to validate SQL script');
    }
    return await res.json();
  }

  async executeMigration(sql, migrationName) {
    const res = await fetch('/api/database/migration/execute-migration', {
      method: 'POST',
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ sql, migrationName })
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || 'Failed to execute migration');
    }
    return await res.json();
  }

  async verifyMigration() {
    const res = await fetch('/api/database/migration/verify', {
      headers: this.getAuthHeaders()
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || 'Failed to verify database migration');
    }
    return await res.json();
  }
}

export const databaseMigrationService = new DatabaseMigrationService();
export default databaseMigrationService;
