import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import apiClient from '../api/client';
import Spinner from '../components/Spinner';
import ErrorBanner from '../components/ErrorBanner';
import { CATEGORIES, getErrorMessage, toInputDate } from '../utils/format';

const todayInput = () => new Date().toISOString().slice(0, 10);

export default function SubscriptionFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    category: CATEGORIES[0],
    price: '',
    billingCycle: 'monthly',
    startDate: todayInput(),
    renewalDate: todayInput(),
    status: 'active',
    description: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    const loadSubscription = async () => {
      setLoading(true);
      setServerError('');
      try {
        const res = await apiClient.get(`/subscriptions/${id}`);
        const sub = res.data.subscription;
        setForm({
          name: sub.name || '',
          category: sub.category || CATEGORIES[0],
          price: String(sub.price ?? ''),
          billingCycle: sub.billingCycle || 'monthly',
          startDate: toInputDate(sub.startDate),
          renewalDate: toInputDate(sub.renewalDate),
          status: sub.status || 'active',
          description: sub.description || '',
        });
      } catch (err) {
        setServerError(getErrorMessage(err, 'Failed to load subscription details.'));
      } finally {
        setLoading(false);
      }
    };
    loadSubscription();
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateClient = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Subscription name is required.';
    if (form.price === '' || Number.isNaN(Number(form.price)) || Number(form.price) < 0) {
      errs.price = 'Price must be 0 or greater.';
    }
    if (!form.startDate) errs.startDate = 'Start date is required.';
    if (!form.renewalDate) errs.renewalDate = 'Renewal date is required.';
    if (form.description.length > 500) {
      errs.description = 'Description cannot exceed 500 characters.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validateClient()) return;

    setSaving(true);
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        price: Number(form.price),
        description: form.description.trim(),
      };

      if (isEdit) {
        await apiClient.put(`/subscriptions/${id}`, payload);
      } else {
        await apiClient.post('/subscriptions', payload);
      }
      navigate('/subscriptions');
    } catch (err) {
      const serverErrList = err?.response?.data?.errors;
      if (Array.isArray(serverErrList) && serverErrList.length > 0) {
        const mapped = {};
        serverErrList.forEach((item) => {
          if (item.field) mapped[item.field] = item.message;
        });
        setFieldErrors((prev) => ({ ...prev, ...mapped }));
      }
      setServerError(getErrorMessage(err, 'Could not save subscription.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading subscription..." />;

  return (
    <div style={{ maxWidth: 760, margin: '0 auto' }}>
      <div className="page-header">
        <div>
          <Link
            to="/subscriptions"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: 'var(--text-muted)',
              fontSize: '0.88rem',
              marginBottom: 8,
            }}
          >
            <ArrowLeft size={15} />
            Back to Subscriptions
          </Link>
          <h1 className="page-title">{isEdit ? 'Edit Subscription' : 'Add Subscription'}</h1>
        </div>
      </div>

      <div className="card">
        <ErrorBanner message={serverError} />

        <form onSubmit={handleSubmit} className="form-grid" noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="sub-name">
              Subscription Name
            </label>
            <input
              id="sub-name"
              name="name"
              type="text"
              className="form-control"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g. Netflix, Spotify, AWS"
              required
            />
            {fieldErrors.name && <span className="form-error">{fieldErrors.name}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="sub-category">
              Category
            </label>
            <select
              id="sub-category"
              name="category"
              className="form-control"
              value={form.category}
              onChange={handleChange}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {fieldErrors.category && <span className="form-error">{fieldErrors.category}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="sub-price">
              Price (INR)
            </label>
            <input
              id="sub-price"
              name="price"
              type="number"
              step="0.01"
              min="0"
              className="form-control"
              value={form.price}
              onChange={handleChange}
              placeholder="499.00"
              required
            />
            {fieldErrors.price && <span className="form-error">{fieldErrors.price}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="sub-cycle">
              Billing Cycle
            </label>
            <select
              id="sub-cycle"
              name="billingCycle"
              className="form-control"
              value={form.billingCycle}
              onChange={handleChange}
            >
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
            {fieldErrors.billingCycle && (
              <span className="form-error">{fieldErrors.billingCycle}</span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="sub-start">
              Start Date
            </label>
            <input
              id="sub-start"
              name="startDate"
              type="date"
              className="form-control"
              value={form.startDate}
              onChange={handleChange}
              required
            />
            {fieldErrors.startDate && <span className="form-error">{fieldErrors.startDate}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="sub-renewal">
              Renewal Date
            </label>
            <input
              id="sub-renewal"
              name="renewalDate"
              type="date"
              className="form-control"
              value={form.renewalDate}
              onChange={handleChange}
              required
            />
            {fieldErrors.renewalDate && (
              <span className="form-error">{fieldErrors.renewalDate}</span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="sub-status">
              Status
            </label>
            <select
              id="sub-status"
              name="status"
              className="form-control"
              value={form.status}
              onChange={handleChange}
            >
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="cancelled">Cancelled</option>
            </select>
            {fieldErrors.status && <span className="form-error">{fieldErrors.status}</span>}
          </div>

          <div className="form-group full">
            <label className="form-label" htmlFor="sub-description">
              Description (Optional)
            </label>
            <textarea
              id="sub-description"
              name="description"
              rows={3}
              className="form-control"
              value={form.description}
              onChange={handleChange}
              placeholder="Plan tier, shared members, payment card notes..."
              maxLength={500}
            />
            {fieldErrors.description && (
              <span className="form-error">{fieldErrors.description}</span>
            )}
          </div>

          <div className="form-group full" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
            <Link to="/subscriptions" className="btn btn-secondary">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} />
              {saving ? 'Saving...' : isEdit ? 'Update Subscription' : 'Create Subscription'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
