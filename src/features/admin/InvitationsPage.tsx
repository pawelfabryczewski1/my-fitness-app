// Administration → Invitations: open, accepted, cancelled and expired invitations; resend and cancel.
import { useEffect, useState } from 'react';
import { getClient } from '../../access/client';
import { useCan } from '../../access/session';
import { t } from '../../i18n/en';
import { AdminLayout } from './AdminLayout';
import { adminActions, useRoles } from './adminApi';
import { InviteSheet } from './UsersPage';
import { Button, ConfirmAction, Notice, Select, when } from './ui';

const ta = t.access;
interface Invitation { id: string; email: string; role_id: string; status: string; send_count: number; last_sent_at: string; expires_at: string; created_at: string; accepted_at: string | null }

export function InvitationsPage() {
  const { roles } = useRoles();
  const canCreate = useCan('users.create');
  const [status, setStatus] = useState('pending');
  const [list, setList] = useState<Invitation[]>([]);
  const [msg, setMsg] = useState<{ text: string; error?: boolean }>();
  const [inviting, setInviting] = useState(false);
  const [confirm, setConfirm] = useState<{ inv: Invitation; kind: 'resend' | 'revoke' }>();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    void (async () => {
      const c = await getClient();
      let q = c.from('invitations').select('*').order('created_at', { ascending: false }).limit(200);
      if (status) q = q.eq('status', status);
      const { data } = await q;
      setList((data as Invitation[]) ?? []);
    })();
  }, [status, tick]);

  return (
    <AdminLayout need={['users.view']} title={ta.sections.invitations}
      actions={canCreate && <Button onClick={() => setInviting(true)}>+ {ta.invite}</Button>}>
      <div className="max-w-xs">
        <Select label={ta.status} value={status} onChange={setStatus} options={[['', ta.allStatuses], ...(Object.entries(ta.invitationStatus) as [string, string][])]} />
      </div>
      <div className="mt-2"><Notice msg={msg?.text} kind={msg?.error ? 'error' : 'info'} /></div>
      <ul className="mt-2">
        {list.map((i) => {
          const expired = i.status === 'pending' && Date.parse(i.expires_at) < Date.now();
          return (
            <li key={i.id} className="flex flex-wrap items-center gap-3 border-b border-line py-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{i.email}</span>
                <span className="block text-sm text-muted">
                  {roles.find((r) => r.id === i.role_id)?.name ?? i.role_id} · {expired ? ta.invitationStatus.expired : ta.invitationStatus[i.status]} · {ta.sent(i.send_count, when(i.last_sent_at))}
                  {i.status === 'pending' && !expired ? ` · ${ta.expires(when(i.expires_at))}` : ''}
                </span>
              </span>
              {canCreate && ['pending', 'expired', 'failed'].includes(i.status) && <Button kind="secondary" onClick={() => setConfirm({ inv: i, kind: 'resend' })}>{ta.act.resend}</Button>}
              {canCreate && ['pending', 'failed'].includes(i.status) && <Button kind="secondary" onClick={() => setConfirm({ inv: i, kind: 'revoke' })}>{ta.act.revokeInvite}</Button>}
            </li>
          );
        })}
      </ul>
      {list.length === 0 && <p className="py-6 text-center text-muted">{ta.noInvitations}</p>}

      {inviting && <InviteSheet roles={roles} onClose={() => setInviting(false)} onSent={(m) => { setInviting(false); setMsg({ text: m }); setTick((n) => n + 1); }} />}
      {confirm && (
        <ConfirmAction title={confirm.kind === 'resend' ? ta.act.resend : ta.act.revokeInvite}
          body={confirm.kind === 'resend' ? ta.invited(confirm.inv.email) : ta.confirm.revokeInvite(confirm.inv.email)}
          confirmLabel={ta.confirmAction} danger={confirm.kind === 'revoke'}
          onCancel={() => setConfirm(undefined)}
          onConfirm={async () => {
            const r = confirm.kind === 'resend' ? await adminActions.resend(confirm.inv.id) : await adminActions.revokeInvite(confirm.inv.id);
            setConfirm(undefined);
            setMsg(r.ok ? { text: ta.saved } : { text: r.error ?? ta.error, error: true });
            setTick((n) => n + 1);
          }} />
      )}
    </AdminLayout>
  );
}
