'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { LoaderCircle, MapPin, RotateCw, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { POPULAR_CITIES, type UserRole } from '@/lib/auth';
import { deleteUser, listUsers, updateUser, type AdminUser } from '@/lib/users';
import { useOptionalAuth } from '@/components/auth-provider';

interface UserEditForm {
  name: string;
  city: string;
  role: UserRole;
}

function formatJoined(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

export default function AdminUsers() {
  const auth = useOptionalAuth();
  const currentUserId = auth?.user?.id ?? null;

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [form, setForm] = useState<UserEditForm>({ name: '', city: '', role: 'user' });
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [noticeTone, setNoticeTone] = useState<'success' | 'error'>('success');
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listUsers()
      .then((items) => {
        if (active) setUsers(items);
      })
      .catch((cause: unknown) => {
        if (active) {
          setLoadError(cause instanceof ApiError ? cause.message : 'Could not load users.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const adminCount = useMemo(
    () => users.filter((item) => item.role === 'admin').length,
    [users],
  );
  const cityCount = useMemo(
    () => new Set(users.map((item) => item.city.trim().toLowerCase()).filter(Boolean)).size,
    [users],
  );

  const visibleUsers = users.filter((member) => {
    const search = query.trim().toLowerCase();
    const matchesSearch =
      !search || `${member.name} ${member.email} ${member.city}`.toLowerCase().includes(search);
    const matchesRole = roleFilter === 'all' || member.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  function beginEdit(member: AdminUser) {
    setEditing(member);
    setForm({
      name: member.name,
      city: member.city,
      role: member.role,
    });
    setFormError('');
    setNotice('');
  }

  async function saveUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;

    setFormError('');
    setNotice('');
    const name = form.name.trim();
    const city = form.city.trim();
    if (!name || !city) {
      setFormError('Enter both a name and a city.');
      return;
    }

    setIsSaving(true);
    try {
      const updated = await updateUser(editing.id, {
        name,
        city,
        role: form.role,
      });
      setUsers((current) =>
        current.map((item) =>
          item.id === updated.id
            ? {
                ...item,
                name: updated.name,
                city: updated.city,
                role: updated.role,
              }
            : item,
        ),
      );
      if (auth?.user && updated.id === auth.user.id) {
        auth.setUser(updated);
      }
      setNoticeTone('success');
      setNotice(`Updated ${updated.name}.`);
      setEditing(null);
    } catch (cause) {
      setFormError(cause instanceof ApiError ? cause.message : 'Could not update user.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(member: AdminUser) {
    if (!window.confirm(`Delete account for “${member.name}” (${member.email})?`)) return;

    setPendingAction(`delete-${member.id}`);
    setNotice('');
    try {
      await deleteUser(member.id);
      setUsers((current) => current.filter((item) => item.id !== member.id));
      if (editing?.id === member.id) {
        setEditing(null);
      }
      setNoticeTone('success');
      setNotice(`Removed ${member.name}.`);
    } catch (cause) {
      setNoticeTone('error');
      setNotice(cause instanceof ApiError ? cause.message : 'Could not delete user.');
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <div className="admin-screen admin-users-manager">
      <div className="admin-title-row">
        <div>
          <h1>Users</h1>
          <p>View registered Event++ members, update profiles or roles, and remove inactive accounts.</p>
        </div>
      </div>

      <section className="admin-metrics admin-metrics-3" aria-label="User statistics" aria-busy={isLoading}>
        <div>
          <span>Total accounts</span>
          <strong>{isLoading ? '—' : users.length}</strong>
        </div>
        <div>
          <span>Admins</span>
          <strong>{isLoading ? '—' : adminCount}</strong>
        </div>
        <div>
          <span>Cities represented</span>
          <strong>{isLoading ? '—' : cityCount}</strong>
        </div>
      </section>

      {notice && (
        <p
          className={`admin-notice${noticeTone === 'error' ? ' is-error' : ''}`}
          role={noticeTone === 'error' ? 'alert' : 'status'}
        >
          {notice}
        </p>
      )}

      {editing && (
        <section className="admin-form-section" aria-labelledby="user-edit-title">
          <div className="admin-section-heading">
            <div>
              <h2 id="user-edit-title">Edit user</h2>
              <p>{editing.email}</p>
            </div>
            <button className="admin-text-button" type="button" onClick={() => setEditing(null)}>
              Close
            </button>
          </div>
          <form className="admin-event-form" onSubmit={(event) => void saveUser(event)}>
            <label>
              Full name
              <input
                required
                maxLength={120}
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </label>
            <label>
              City
              <input
                required
                maxLength={100}
                list="admin-user-cities"
                value={form.city}
                onChange={(event) => setForm({ ...form, city: event.target.value })}
              />
              <datalist id="admin-user-cities">
                {POPULAR_CITIES.map((city) => (
                  <option key={city} value={city} />
                ))}
              </datalist>
            </label>
            <label>
              Role
              <select
                value={form.role}
                disabled={editing.id === currentUserId}
                onChange={(event) => setForm({ ...form, role: event.target.value as UserRole })}
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            {formError && (
              <p className="admin-form-error" role="alert">
                {formError}
              </p>
            )}
            <div className="admin-form-actions">
              <button className="admin-primary-action" type="submit" disabled={isSaving}>
                {isSaving ? (
                  <>
                    <LoaderCircle className="animate-spin" size={15} aria-hidden="true" /> Saving…
                  </>
                ) : (
                  'Save changes'
                )}
              </button>
              <button className="admin-text-button" type="button" onClick={() => setEditing(null)}>
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="admin-panel-card admin-table-section" aria-labelledby="user-list-title">
        <div className="admin-section-heading">
          <div>
            <h2 id="user-list-title">Member directory</h2>
            <p>
              {isLoading ? 'Loading users…' : `${visibleUsers.length} of ${users.length} accounts`}
            </p>
          </div>
        </div>

        <div className="admin-toolbar">
          <label className="admin-search">
            <span className="sr-only">Search users</span>
            <Search size={15} className="admin-search-icon" aria-hidden="true" />
            <input
              type="search"
              placeholder="Search name, email, or city"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <label className="admin-category-filter">
            <span className="sr-only">Filter by role</span>
            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value as 'all' | UserRole)}
            >
              <option value="all">All roles</option>
              <option value="user">Members</option>
              <option value="admin">Admins</option>
            </select>
          </label>
        </div>

        {loadError ? (
          <div className="admin-message" role="alert">
            <p>Users could not be loaded.</p>
            <span>{loadError}</span>
            <button
              className="admin-text-button"
              type="button"
              onClick={() => window.location.reload()}
            >
              <RotateCw size={15} aria-hidden="true" /> Try again
            </button>
          </div>
        ) : isLoading ? (
          <p className="admin-inline-state" role="status">
            Loading users…
          </p>
        ) : visibleUsers.length === 0 ? (
          <div className="admin-inline-state">
            <p>{users.length ? 'No users match this filter.' : 'No accounts found.'}</p>
            <span>
              {users.length
                ? 'Try clearing the search query or switching roles.'
                : 'Accounts appear here once attendees register.'}
            </span>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table admin-users-table">
              <thead>
                <tr>
                  <th scope="col">Member</th>
                  <th scope="col">City</th>
                  <th scope="col">Role</th>
                  <th scope="col" className="numeric">
                    Bookings
                  </th>
                  <th scope="col">Joined</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleUsers.map((member) => {
                  const isSelf = member.id === currentUserId;
                  const isDeleting = pendingAction === `delete-${member.id}`;
                  return (
                    <tr key={member.id}>
                      <th scope="row">
                        <div className="admin-user-cell">
                          <span className="member-avatar" aria-hidden="true">
                            {member.name.slice(0, 1).toUpperCase()}
                          </span>
                          <div>
                            <span className="admin-event-name">
                              {member.name}
                              {isSelf && <span className="admin-self-tag">You</span>}
                            </span>
                            <span className="admin-row-meta">{member.email}</span>
                          </div>
                        </div>
                      </th>
                      <td>
                        <span className="admin-city-cell">
                          <MapPin size={13} aria-hidden="true" />
                          {member.city}
                        </span>
                      </td>
                      <td>
                        <span className="admin-role-pill" data-role={member.role}>
                          {member.role === 'admin' && <ShieldCheck size={12} aria-hidden="true" />}
                          {member.role}
                        </span>
                      </td>
                      <td className="numeric">{member.bookingCount}</td>
                      <td>{formatJoined(member.createdAt)}</td>
                      <td className="admin-row-actions">
                        <button
                          className="admin-text-button"
                          type="button"
                          onClick={() => beginEdit(member)}
                        >
                          Edit
                        </button>
                        <button
                          className="admin-text-button admin-delete-button"
                          type="button"
                          disabled={isSelf || isDeleting}
                          title={
                            isSelf
                              ? 'You cannot delete your own account'
                              : member.bookingCount > 0
                                ? 'Users with bookings cannot be deleted'
                                : undefined
                          }
                          onClick={() => void handleDelete(member)}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          {isDeleting ? 'Deleting…' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
