import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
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
import { BarChart3, Plus } from 'lucide-react';
import apiClient from '../api/client';
import Spinner from '../components/Spinner';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';
import { CHART_COLORS, formatDate, formatINR, getErrorMessage } from '../utils/format';

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/analytics/overview');
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load analytics overview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) return <Spinner label="Loading analytics..." />;
  if (error) return <ErrorBanner message={error} onRetry={loadAnalytics} />;
  if (!data) return null;

  const { summary, twelveMonthHistory, categoryBreakdown, billingCycleComparison, topPlans } = data;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">
            12-month spend history, category distribution, and top plans
          </p>
        </div>
      </div>

      {summary.total === 0 ? (
        <div className="card">
          <EmptyState
            icon={BarChart3}
            title="No analytics data available"
            description="Add subscriptions to analyze your 12-month history, category split, and highest-cost plans."
            action={
              <Link to="/subscriptions/new" className="btn btn-primary">
                <Plus size={16} />
                Add Subscription
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div>
                <div className="kpi-label">Total Plans</div>
                <div className="kpi-value">{summary.total}</div>
                <div className="kpi-hint">{summary.active} currently active</div>
              </div>
            </div>
            <div className="kpi-card">
              <div>
                <div className="kpi-label">Monthly Spend</div>
                <div className="kpi-value">{formatINR(summary.monthlyExpenditure)}</div>
                <div className="kpi-hint">Normalized active spend</div>
              </div>
            </div>
            <div className="kpi-card">
              <div>
                <div className="kpi-label">Yearly Spend</div>
                <div className="kpi-value">{formatINR(summary.yearlyExpenditure)}</div>
                <div className="kpi-hint">Annualized total</div>
              </div>
            </div>
            <div className="kpi-card">
              <div>
                <div className="kpi-label">Avg per Active Plan</div>
                <div className="kpi-value">{formatINR(summary.averageMonthlyPerActive)}</div>
                <div className="kpi-hint">Monthly average</div>
              </div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header">
              <h2 className="card-title">12-Month Spend History</h2>
            </div>
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={twelveMonthHistory}>
                  <defs>
                    <linearGradient id="analyticsGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatINR(val)} />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="totalSpent"
                    name="Total Spend"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    fill="url(#analyticsGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Category Breakdown (Monthly Spend)</h2>
              </div>
              {categoryBreakdown.length === 0 ? (
                <EmptyState
                  title="No active categories"
                  description="Activate at least one subscription to view category share."
                />
              ) : (
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryBreakdown}
                        dataKey="monthlySpend"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        outerRadius={95}
                        label={({ category, percentage }) => `${category} (${percentage}%)`}
                      >
                        {categoryBreakdown.map((entry, idx) => (
                          <Cell key={entry.category} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val) => `${formatINR(val)} / mo`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Monthly vs Yearly Plans</h2>
              </div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={billingCycleComparison}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val) => formatINR(val)} />
                    <Legend />
                    <Bar dataKey="monthlyCost" name="Monthly Equivalent" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="yearlyCost" name="Yearly Total" fill="#059669" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '18px 20px 12px' }}>
              <h2 className="card-title">Top Active Plans</h2>
            </div>
            {topPlans.length === 0 ? (
              <EmptyState
                title="No active plans"
                description="Activate a subscription to view your highest-spending plans."
              />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Plan</th>
                      <th>Category</th>
                      <th>Billed Price</th>
                      <th>Monthly Equivalent</th>
                      <th>Yearly Equivalent</th>
                      <th>Next Renewal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topPlans.map((plan) => (
                      <tr key={plan._id}>
                        <td style={{ fontWeight: 600 }}>{plan.name}</td>
                        <td>{plan.category}</td>
                        <td>
                          {formatINR(plan.price)}{' '}
                          <span className="badge badge-cycle">{plan.billingCycle}</span>
                        </td>
                        <td style={{ fontWeight: 600 }}>{formatINR(plan.monthlyEquivalent)}</td>
                        <td>{formatINR(plan.yearlyEquivalent)}</td>
                        <td>{formatDate(plan.nextRenewalDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
