import { useCallback, useEffect, useState } from "react";
import { BookOpen, Shield, UserCheck, Users, UserX } from "lucide-react";
import { ErrorMessage } from "../components/ErrorMessage";
import { useAuth } from "../context/auth";
import {
  api,
  errorText,
  type AdminAuditEntry,
  type AdminStats,
  type User,
} from "../services/api";

// --- US1.2: Admin Account & RBAC (Dashboard Metrics, User Management & Audit Trail) ---
export function Admin() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [auditLogs, setAuditLogs] = useState<AdminAuditEntry[]>([]);
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [targetIdInput, setTargetIdInput] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<number | null>(null);

  const loadStatsAndLogs = useCallback(async (targetId?: number) => {
    const [statsData, logsData] = await Promise.all([
      api.adminGetStats().catch(() => null),
      api.adminGetAuditLogs(targetId).catch(() => null),
    ]);
    if (statsData && !Array.isArray(statsData) && typeof statsData.total_users === "number") {
      setStats(statsData);
    }
    if (
      Array.isArray(logsData) &&
      logsData.every((entry) => entry && typeof entry === "object" && "before" in entry && "after" in entry)
    ) {
      setAuditLogs(logsData);
    }
  }, []);

  // --- US1.2: Load User List with Optional Role / Active Status Filtering ---
  useEffect(() => {
    let active = true;
    const filters: { role?: string; is_active?: boolean } = {};
    if (roleFilter) filters.role = roleFilter;
    if (statusFilter === "active") filters.is_active = true;
    if (statusFilter === "deactivated") filters.is_active = false;

    api.adminListUsers(filters)
      .then((items) => { if (active) setUsers(items); })
      .catch((e) => { if (active) setError(errorText(e)); });
    return () => { active = false; };
  }, [roleFilter, statusFilter]);

  // --- US-1.2-T-1 & US-1.2-T-2: Load Platform KPI Stats and Audit Logs ---
  useEffect(() => {
    const trimmed = targetIdInput.trim();
    const parsedTarget = /^\d+$/.test(trimmed) ? Number(trimmed) : undefined;
    void loadStatsAndLogs(parsedTarget);
  }, [targetIdInput, loadStatsAndLogs]);

  // --- US1.2: Update User Status or Role & Refresh Metrics/Audit Trail ---
  async function update(user: User, changes: { is_active?: boolean; role?: string }) {
    setError(null);
    setPending(user.id);
    try {
      const updated = await api.adminUpdateUser(user.id, changes);
      setUsers((current) => current.map((item) => item.id === updated.id ? updated : item));
      const trimmed = targetIdInput.trim();
      const parsedTarget = /^\d+$/.test(trimmed) ? Number(trimmed) : undefined;
      await loadStatsAndLogs(parsedTarget);
    } catch (e) { setError(errorText(e)); }
    finally { setPending(null); }
  }

  return (
    <div className="space-y-6">
      {/* Platform Metrics Summary Cards (US-1.2-T-2) */}
      {stats && (
        <section aria-label="Platform metrics" className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="card !p-4 !gap-1">
            <span className="text-xs font-semibold text-stone-500 inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-orange-600" aria-hidden="true" />
              Total Users
            </span>
            <strong className="text-2xl font-extrabold text-stone-900">{stats.total_users}</strong>
          </div>
          <div className="card !p-4 !gap-1">
            <span className="text-xs font-semibold text-stone-500 inline-flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              Active Users
            </span>
            <strong className="text-2xl font-extrabold text-emerald-700">{stats.active_users}</strong>
          </div>
          <div className="card !p-4 !gap-1">
            <span className="text-xs font-semibold text-stone-500 inline-flex items-center gap-1.5">
              <UserX className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
              Deactivated
            </span>
            <strong className="text-2xl font-extrabold text-stone-700">{stats.deactivated_users}</strong>
          </div>
          <div className="card !p-4 !gap-1">
            <span className="text-xs font-semibold text-stone-500 inline-flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
              Admins
            </span>
            <strong className="text-2xl font-extrabold text-amber-700">{stats.admin_users}</strong>
          </div>
          <div className="card !p-4 !gap-1">
            <span className="text-xs font-semibold text-stone-500 inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-orange-600" aria-hidden="true" />
              Total Recipes
            </span>
            <strong className="text-2xl font-extrabold text-stone-900">{stats.total_recipes}</strong>
          </div>
        </section>
      )}

      {/* User Account Management Table */}
      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="!mb-0">Admin: users</h1>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="!w-auto text-sm"
            >
              <option value="">All roles</option>
              <option value="user">Users only</option>
              <option value="admin">Admins only</option>
            </select>
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="!w-auto text-sm"
            >
              <option value="">All statuses</option>
              <option value="active">Active only</option>
              <option value="deactivated">Deactivated only</option>
            </select>
          </div>
        </div>

        <ErrorMessage error={error} />

        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Username</th><th>Email</th><th>Role</th><th>Status</th><th>Manage</th></tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.username}</td>
                  <td>{user.email}</td>
                  <td>
                    {user.id === me?.id ? user.role : (
                      <select
                        aria-label={"Role for " + user.username}
                        value={user.role}
                        disabled={pending !== null}
                        onChange={(e) => update(user, { role: e.target.value })}
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                    )}
                  </td>
                  <td>{user.is_active ? "Active" : "Deactivated"}</td>
                  <td>
                    {user.id !== me?.id && (
                      <button
                        className={user.is_active ? "danger small" : "secondary small"}
                        disabled={pending !== null}
                        onClick={() => update(user, { is_active: !user.is_active })}
                      >
                        {user.is_active ? "Deactivate" : "Reactivate"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Moderation Audit Log Trail (US-1.2-T-1) */}
      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="!m-0">Moderation Audit Logs</h2>
          <input
            type="text"
            aria-label="Filter audit logs by target ID"
            placeholder="Filter by Target User ID…"
            value={targetIdInput}
            onChange={(e) => setTargetIdInput(e.target.value)}
            className="!w-48 text-sm"
          />
        </div>

        {auditLogs.length === 0 ? (
          <p className="muted text-sm">No audit log entries recorded yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Admin ID</th>
                  <th>Target ID</th>
                  <th>Before</th>
                  <th>After</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((entry) => (
                  <tr key={entry.id}>
                    <td className="text-xs text-stone-500 whitespace-nowrap">
                      {new Date(entry.created_at).toLocaleString()}
                    </td>
                    <td className="font-mono text-xs">#{entry.admin_id}</td>
                    <td className="font-mono text-xs">#{entry.target_id}</td>
                    <td className="text-xs text-stone-600">{JSON.stringify(entry.before)}</td>
                    <td className="text-xs font-semibold text-stone-900">{JSON.stringify(entry.after)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
