import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarClock, CreditCard, IndianRupee, Plus, TrendingUp } from 'lucide-react';
import apiClient from '../api/client';
import Spinner from '../components/Spinner';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';
import { CHART_COLORS, formatDate, formatINR, getErrorMessage } from '../utils/format';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/analytics/dashboard');
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <Spinner label="Loading dashboard..." />;
  if (error) return <ErrorBanner message={error} onRetry={loadDashboard} />;
  if (!data) return null;

  const {
    counts,
    monthlyExpenditure,
    yearlyExpenditure,
    upcomingRenewals,
    categorySpending,
    monthlyExpenseGraph,
    distribution,
  } = data;

  const cyclePieData = (distribution?.byBillingCycle || []).filter((item) => item.count > 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of your recurring subscriptions and spend</p>
        </div>
        <Link to="/subscriptions/new" className="btn btn-primary">
          <Plus size={18} />
          Add Subscription
        </Link>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Active Subscriptions</div>
            <div className="kpi-value">{counts.active}</div>
            <div className="kpi-hint">
              {counts.paused} paused • {counts.cancelled} cancelled
            </div>
          </div>
          <div className="kpi-icon indigo">
            <CreditCard size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Monthly Expenditure</div>
            <div className="kpi-value">{formatINR(monthlyExpenditure)}</div>
            <div className="kpi-hint">Normalized monthly rate</div>
          </div>
          <div className="kpi-icon emerald">
            <IndianRupee size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Estimated Yearly</div>
            <div className="kpi-value">{formatINR(yearlyExpenditure)}</div>
            <div className="kpi-hint">Projected annual total</div>
          </div>
          <div className="kpi-icon amber">
            <TrendingUp size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Upcoming Renewals</div>
            <div className="kpi-value">{upcomingRenewals.length}</div>
            <div className="kpi-hint">Due in the next 30 days</div>
          </div>
          <div className="kpi-icon rose">
            <CalendarClock size={20} />
          </div>
        </div>
      </div>

      {counts.total === 0 ? (
        <div className="card">
          <EmptyState
            title="No subscriptions tracked yet"
            description="Add your first recurring subscription to unlock spend charts, renewal reminders, and AI insights."
            action={
              <Link to="/subscriptions/new" className="btn btn-primary">
                <Plus size={16} />
                Add Your First Subscription
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Monthly Expense Graph (Last 12 Months)</h2>
              </div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyExpenseGraph}>
                    <defs>
                      <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val) => formatINR(val)} />
                    <Area
                      type="monotone"
                      dataKey="totalSpent"
                      name="Total Spent"
                      stroke="#4f46e5"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#spendGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Subscription Distribution</h2>
              </div>
              {cyclePieData.length === 0 ? (
                <EmptyState
                  title="No active plans"
                  description="Activate a subscription to view monthly vs yearly distribution."
                />
              ) : (
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={cyclePieData}
                        dataKey="monthlyCost"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={95}
                        paddingAngle={4}
                        label={({ name, count }) => `${name} (${count})`}
                      >
                        {cyclePieData.map((entry, idx) => (
                          <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val) => `${formatINR(val)} / mo`} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Upcoming Renewals (Next 30 Days)</h2>
                <Link to="/subscriptions" style={{ color: 'var(--primary)', fontSize: '0.85rem', fontWeight: 600 }}>
                  View all
                </Link>
              </div>
              {upcomingRenewals.length === 0 ? (
                <EmptyState
                  icon={CalendarClock}
                  title="No renewals due soon"
                  description="None of your active subscriptions renew within the next 30 days."
                />
              ) : (
                <div className="list-stack">
                  {upcomingRenewals.slice(0, 6).map((item) => (
                    <div key={item._id} className="renewal-row">
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>{item.name}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {item.category} • {formatDate(item.nextRenewalDate)} (
                          {item.daysUntilRenewal === 0
                            ? 'Today'
                            : `in ${item.daysUntilRenewal} day${item.daysUntilRenewal === 1 ? '' : 's'}`}
                          )
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 700 }}>{formatINR(item.price)}</div>
                        <span className="badge badge-cycle">{item.billingCycle}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Category-wise Spending</h2>
                <Link to="/analytics" style={{ color: 'var(--primary)', fontSize: '0.85rem', fontWeight: 600 }}>
                  Full breakdown
                </Link>
              </div>
              {categorySpending.length === 0 ? (
                <EmptyState
                  title="No active category spend"
                  description="Active subscriptions will appear grouped by category here."
                />
              ) : (
                <div className="list-stack" style={{ gap: 14 }}>
                  {categorySpending.slice(0, 6).map((cat, idx) => (
                    <div key={cat.category}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                        <span style={{ fontWeight: 600 }}>
                          {cat.category}{' '}
                          <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                            ({cat.count})
                          </span>
                        </span>
                        <span style={{ fontWeight: 600 }}>
                          {formatINR(cat.monthlySpend)}/mo ({cat.percentage}%)
                        </span>
                      </div>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${Math.min(100, cat.percentage)}%`,
                            backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
