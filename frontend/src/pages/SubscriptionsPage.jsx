import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Edit2, Plus, Search, Trash2 } from 'lucide-react';
import apiClient from '../api/client';
import Spinner from '../components/Spinner';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import { CATEGORIES, formatDate, formatINR, getErrorMessage } from '../utils/format';

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [cycleFilter, setCycleFilter] = useState('all');
  const [sortBy, setSortBy] = useState('renewalDate_asc');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingId, setUpdatingId] = useState('');

  const fetchSubscriptions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/subscriptions', {
        params: {
          search: search.trim() || undefined,
          status: statusFilter,
          category: categoryFilter,
          billingCycle: cycleFilter,
          sort: sortBy,
        },
      });
      setSubscriptions(res.data.subscriptions || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load subscriptions.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, categoryFilter, cycleFilter, sortBy]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSubscriptions();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchSubscriptions]);

  const handleStatusChange = async (id, nextStatus) => {
    setUpdatingId(id);
    setError('');
    try {
      const res = await apiClient.patch(`/subscriptions/${id}/status`, { status: nextStatus });
      setSubscriptions((prev) =>
        prev.map((item) => (item._id === id ? res.data.subscription : item))
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update subscription status.'));
    } finally {
      setUpdatingId('');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await apiClient.delete(`/subscriptions/${deleteTarget._id}`);
      setSubscriptions((prev) => prev.filter((item) => item._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete subscription.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Subscriptions</h1>
          <p className="page-subtitle">Manage plans, billing cycles, and renewal dates</p>
        </div>
        <Link to="/subscriptions/new" className="btn btn-primary">
          <Plus size={18} />
          Add Subscription
        </Link>
      </div>

      <ErrorBanner message={error} onRetry={fetchSubscriptions} />

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="toolbar" style={{ marginBottom: 14 }}>
          <div className="tabs" role="tablist" aria-label="Status filter">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.value}
                className={`tab-btn ${statusFilter === tab.value ? 'active' : ''}`}
                onClick={() => setStatusFilter(tab.value)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="toolbar" style={{ marginBottom: 0 }}>
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              className="form-control"
              placeholder="Search by name or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="form-control"
            style={{ width: 'auto', minWidth: 165 }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            className="form-control"
            style={{ width: 'auto', minWidth: 145 }}
            value={cycleFilter}
            onChange={(e) => setCycleFilter(e.target.value)}
            aria-label="Filter by billing cycle"
          >
            <option value="all">All Cycles</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>

          <select
            className="form-control"
            style={{ width: 'auto', minWidth: 185 }}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort subscriptions"
          >
            <option value="renewalDate_asc">Renewal Date (Soonest)</option>
            <option value="renewalDate_desc">Renewal Date (Latest)</option>
            <option value="price_desc">Price (High to Low)</option>
            <option value="price_asc">Price (Low to High)</option>
            <option value="name_asc">Name (A-Z)</option>
            <option value="createdAt_desc">Recently Added</option>
          </select>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <Spinner label="Loading subscriptions..." />
        ) : subscriptions.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="No subscriptions found"
            description="No subscriptions match your current filters, or you haven't added one yet."
            action={
              <Link to="/subscriptions/new" className="btn btn-primary">
                <Plus size={16} />
                Add Subscription
              </Link>
            }
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Subscription</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Cycle</th>
                  <th>Renewal Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {subscriptions.map((sub) => (
                  <tr key={sub._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{sub.name}</div>
                      {sub.description && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {sub.description}
                        </div>
                      )}
                    </td>
                    <td>{sub.category}</td>
                    <td style={{ fontWeight: 600 }}>{formatINR(sub.price)}</td>
                    <td>
                      <span className="badge badge-cycle">{sub.billingCycle}</span>
                    </td>
                    <td>{formatDate(sub.renewalDate)}</td>
                    <td>
                      <select
                        className="form-control"
                        style={{
                          padding: '4px 8px',
                          fontSize: '0.82rem',
                          width: 'auto',
                          minWidth: 105,
                        }}
                        value={sub.status}
                        disabled={updatingId === sub._id}
                        onChange={(e) => handleStatusChange(sub._id, e.target.value)}
                        aria-label={`Change status for ${sub.name}`}
                      >
                        <option value="active">Active</option>
                        <option value="paused">Paused</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <Link
                        to={`/subscriptions/${sub._id}/edit`}
                        className="btn btn-ghost btn-sm"
                        title="Edit subscription"
                      >
                        <Edit2 size={15} />
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ color: 'var(--danger)' }}
                        onClick={() => setDeleteTarget(sub)}
                        title="Delete subscription"
                      >
                        <Trash2 size={15} />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Subscription"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? This action cannot be undone.`
            : ''
        }
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
