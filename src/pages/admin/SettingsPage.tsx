import { useEffect, useState, useCallback, type FormEvent } from 'react';
import { Loader2, Shield, UserPlus } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatDateMY } from '../../lib/format';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../components/common/Toast';
import type { ActivityLog, Profile, UserRole } from '../../types/database';

export function SettingsPage() {
  const { isSuperAdmin } = useAuth();
  const { showToast } = useToast();

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('staff');
  const [tempPassword, setTempPassword] = useState('');
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [pRes, lRes] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: true }),
      supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(50),
    ]);
    setProfiles((pRes.data ?? []) as Profile[]);
    setLogs((lRes.data ?? []) as ActivityLog[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateStaff = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const { data, error } = await supabase.functions.invoke('admin-create-staff', {
        body: {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          role,
          tempPassword: tempPassword || undefined,
        },
      });
      if (error || data?.error) {
        throw new Error(data?.error || error?.message || 'Failed to create staff account.');
      }
      showToast(`Created ${role} account for ${fullName}.`, 'success');
      setFullName('');
      setEmail('');
      setPhone('');
      setTempPassword('');
      void loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to create account.', 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black text-white">Team, Permissions &amp; Activity Logs</h1>
        <p className="text-sm text-slate-400">Role-based access control powered by Supabase Auth and Row Level Security.</p>
      </div>

      {/* Team List */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-white/10 bg-[#0d1220] p-6 lg:col-span-7">
          <div className="mb-4 flex items-center gap-2 text-base font-bold text-white">
            <Shield className="h-5 w-5 text-blue-400" />
            Authorised Accounts
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-8 text-slate-400">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading...
            </div>
          ) : (
            <div className="space-y-3">
              {profiles.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/25 p-4">
                  <div>
                    <div className="font-semibold text-white">{p.full_name}</div>
                    <div className="text-xs text-slate-400">{p.email}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={p.role} />
                    <span className={`text-[11px] font-semibold ${p.is_active ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {p.is_active ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Create Staff (Super Admin only) */}
        <div className="rounded-2xl border border-white/10 bg-[#0d1220] p-6 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2 text-base font-bold text-white">
            <UserPlus className="h-5 w-5 text-rose-400" />
            Add Staff / Admin
          </div>
          {!isSuperAdmin ? (
            <p className="text-xs text-slate-400">
              Only a <strong className="text-rose-300">Super Admin</strong> can create or invite additional admin accounts.
            </p>
          ) : (
            <form onSubmit={handleCreateStaff} className="space-y-3">
              <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name *" className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address *" className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (optional)" className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
              <select value={role} onChange={(e) => setRole(e.target.value as UserRole)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white">
                <option value="staff">Staff</option>
                <option value="super_admin">Super Admin</option>
              </select>
              <input type="password" value={tempPassword} onChange={(e) => setTempPassword(e.target.value)} placeholder="Temp Password (8+ chars, or blank to invite)" className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-xs text-white" />
              <button type="submit" disabled={creating} className="btn-primary-gradient w-full rounded-xl px-4 py-2.5 text-xs font-bold text-white">
                {creating ? 'Creating...' : 'Create Authorised Account'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Activity Logs */}
      <div className="rounded-2xl border border-white/10 bg-[#0d1220] p-6">
        <h2 className="mb-4 text-base font-bold text-white">Recent Activity Logs</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-white/10 uppercase text-slate-400">
              <tr>
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 pr-4">Actor</th>
                <th className="py-2.5 pr-4">Action</th>
                <th className="py-2.5">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400">No activity recorded yet.</td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-4 text-slate-400 whitespace-nowrap">{formatDateMY(log.created_at)}</td>
                    <td className="py-2.5 pr-4 text-blue-300">{log.user_email || 'Public Customer'}</td>
                    <td className="py-2.5 pr-4 font-semibold text-rose-300">{log.action}</td>
                    <td className="py-2.5 text-slate-200">{log.description}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
