import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bell, Heart, Lock, MapPin, Plus, Trash2, User } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';

export default function ProfilePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'profile';
  const { user, setUser } = useAuth();
  const { notifications, markAllNotificationsRead, showToast } = useStore();

  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [addresses, setAddresses] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    recipient_name: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    postal_code: '',
  });

  useEffect(() => {
    apiRequest('/addresses').then((res) => setAddresses(res.addresses)).catch(() => {});
    apiRequest('/wishlist').then((res) => setWishlist(res.items)).catch(() => {});
  }, []);

  async function saveProfile(e) {
    e.preventDefault();
    try {
      const res = await apiRequest('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(profile),
      });
      setUser(res.user);
      showToast('Profile updated');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    try {
      await apiRequest('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(pwForm),
      });
      setPwForm({ currentPassword: '', newPassword: '' });
      showToast('Password changed successfully');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function addAddress(e) {
    e.preventDefault();
    try {
      const res = await apiRequest('/addresses', {
        method: 'POST',
        body: JSON.stringify(newAddr),
      });
      setAddresses((prev) => [res.address, ...prev]);
      setNewAddr({
        label: 'Home',
        recipient_name: '',
        phone: '',
        street: '',
        city: '',
        state: '',
        postal_code: '',
      });
      showToast('Address added');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function deleteAddress(id) {
    await apiRequest(`/addresses/${id}`, { method: 'DELETE' });
    setAddresses((prev) => prev.filter((a) => a.id !== id));
  }

  const tabs = [
    { id: 'profile', label: 'Profile & Security', icon: User },
    { id: 'addresses', label: 'Addresses', icon: MapPin },
    { id: 'wishlist', label: 'Wishlist', icon: Heart },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ];

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">My Account</h1>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSearchParams({ tab: t.id })}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
              activeTab === t.id
                ? 'text-white shadow'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
            }`}
            style={activeTab === t.id ? { backgroundColor: 'var(--brand-primary)' } : {}}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'profile' && (
        <div className="grid md:grid-cols-2 gap-6">
          <form
            onSubmit={saveProfile}
            className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <h2 className="font-bold text-lg">Personal Details</h2>
            <div>
              <label className="text-xs font-semibold text-slate-500">Email</label>
              <input
                disabled
                value={user?.email || ''}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl text-sm bg-slate-100 dark:bg-slate-800 opacity-70"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Full Name</label>
              <input
                required
                value={profile.name}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Phone</label>
              <input
                value={profile.phone}
                onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                className="w-full mt-1 px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-bold text-white"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              Save Changes
            </button>
          </form>

          <form
            onSubmit={changePassword}
            className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <h2 className="font-bold text-lg flex items-center gap-2">
              <Lock className="w-5 h-5 text-brand" /> Change Password
            </h2>
            <input
              type="password"
              required
              placeholder="Current Password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm((f) => ({ ...f, currentPassword: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="New Password (6+ characters)"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-bold text-white"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              Update Password
            </button>
          </form>
        </div>
      )}

      {activeTab === 'addresses' && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-3">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-start"
              >
                <div>
                  <span className="text-xs font-bold uppercase text-brand">{addr.label}</span>
                  <p className="font-bold text-sm">{addr.recipient_name}</p>
                  <p className="text-xs text-slate-500">
                    {addr.street}, {addr.city}, {addr.state} - {addr.postal_code}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{addr.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteAddress(addr.id)}
                  className="text-slate-400 hover:text-rose-500 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={addAddress}
            className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
          >
            <h3 className="font-bold flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-brand" /> Add New Address
            </h3>
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2.5">
              <input
                required
                placeholder="Label (Home/Work)"
                value={newAddr.label}
                onChange={(e) => setNewAddr((a) => ({ ...a, label: e.target.value }))}
                className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <input
                required
                placeholder="Recipient Name"
                value={newAddr.recipient_name}
                onChange={(e) => setNewAddr((a) => ({ ...a, recipient_name: e.target.value }))}
                className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <input
                required
                placeholder="Phone"
                value={newAddr.phone}
                onChange={(e) => setNewAddr((a) => ({ ...a, phone: e.target.value }))}
                className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <input
                required
                placeholder="Postal Code"
                value={newAddr.postal_code}
                onChange={(e) => setNewAddr((a) => ({ ...a, postal_code: e.target.value }))}
                className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <input
                required
                placeholder="Street Address"
                value={newAddr.street}
                onChange={(e) => setNewAddr((a) => ({ ...a, street: e.target.value }))}
                className="col-span-2 px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <input
                required
                placeholder="City"
                value={newAddr.city}
                onChange={(e) => setNewAddr((a) => ({ ...a, city: e.target.value }))}
                className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
              <input
                required
                placeholder="State"
                value={newAddr.state}
                onChange={(e) => setNewAddr((a) => ({ ...a, state: e.target.value }))}
                className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl text-sm font-bold text-white"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              Save Address
            </button>
          </form>
        </div>
      )}

      {activeTab === 'wishlist' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {wishlist.length === 0 ? (
            <p className="text-sm text-slate-500 col-span-full">Your wishlist is empty.</p>
          ) : (
            wishlist.map((p) => <ProductCard key={p.id} product={p} />)
          )}
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-lg">Notifications</h2>
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="text-xs font-semibold text-brand hover:underline"
            >
              Mark all as read
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-slate-500">No notifications yet.</p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-3.5 rounded-2xl text-sm ${
                  n.is_read ? 'bg-slate-50 dark:bg-slate-800/40' : 'bg-brand-soft font-medium'
                }`}
              >
                <p className="font-bold">{n.title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{n.message}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
