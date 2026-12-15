import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, IndianRupee, Layers, Plus, TrendingUp } from 'lucide-react';
import apiClient from '../api/client';
import Spinner from '../components/Spinner';
import ErrorBanner from '../components/ErrorBanner';
import EmptyState from '../components/EmptyState';
import { formatDate, formatINR, getErrorMessage } from '../utils/format';

const HORIZONS = [3, 6, 12];

export default function ForecastPage() {
  const [months, setMonths] = useState(6);
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadForecast = useCallback(async (horizon) => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get(`/forecast/predict/${horizon}`);
      setForecast(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to generate cost forecast.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadForecast(months);
  }, [months, loadForecast]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Cost Forecast</h1>
          <p className="page-subtitle">
            Real renewal-cycle projections powered by the Java forecasting engine
          </p>
        </div>

        <div className="tabs" role="tablist" aria-label="Forecast horizon">
          {HORIZONS.map((h) => (
            <button
              key={h}
              type="button"
              role="tab"
              aria-selected={months === h}
              className={`tab-btn ${months === h ? 'active' : ''}`}
              onClick={() => setMonths(h)}
            >
              {h} Months
            </button>
          ))}
        </div>
      </div>

      <ErrorBanner message={error} onRetry={() => loadForecast(months)} />

      {loading ? (
        <Spinner label={`Calculating ${months}-month forecast...`} />
      ) : !forecast ? null : forecast.activeCount === 0 ? (
        <div className="card">
          <EmptyState
            icon={TrendingUp}
            title="No active subscriptions to forecast"
            description="Only active subscriptions are included in future cost forecasts. Add or activate a subscription to view projections."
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
                <div className="kpi-label">{months}-Month Projected Cashflow</div>
                <div className="kpi-value">{formatINR(forecast.totalProjectedCost)}</div>
                <div className="kpi-hint">Actual renewal charges in window</div>
              </div>
              <div className="kpi-icon indigo">
                <TrendingUp size={20} />
              </div>
            </div>

            <div className="kpi-card">
              <div>
                <div className="kpi-label">{months}-Month Amortized Cost</div>
                <div className="kpi-value">{formatINR(forecast.amortizedCost)}</div>
                <div className="kpi-hint">Smoothed monthly equivalent</div>
              </div>
              <div className="kpi-icon emerald">
                <IndianRupee size={20} />
              </div>
            </div>

            <div className="kpi-card">
              <div>
                <div className="kpi-label">Monthly Run-Rate</div>
                <div className="kpi-value">{formatINR(forecast.monthlyCost)}</div>
                <div className="kpi-hint">Yearly: {formatINR(forecast.yearlyCost)}</div>
              </div>
              <div className="kpi-icon amber">
                <Calendar size={20} />
              </div>
            </div>

            <div className="kpi-card">
              <div>
                <div className="kpi-label">Active Subscriptions</div>
                <div className="kpi-value">{forecast.activeCount}</div>
                <div className="kpi-hint">As of {formatDate(forecast.referenceDate)}</div>
              </div>
              <div className="kpi-icon rose">
                <Layers size={20} />
              </div>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Projected vs Amortized Monthly Spend</h2>
              </div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={forecast.breakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val) => formatINR(val)} />
                    <Legend />
                    <Bar
                      dataKey="projectedCost"
                      name="Actual Renewal Charges"
                      fill="#4f46e5"
                      radius={[6, 6, 0, 0]}
                    />
                    <Line
                      type="monotone"
                      dataKey="amortizedCost"
                      name="Amortized Monthly Rate"
                      stroke="#059669"
                      strokeWidth={2}
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Category Forecast ({months} Months)</h2>
              </div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={forecast.categoryBreakdown} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="category" type="category" width={115} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val) => formatINR(val)} />
                    <Bar
                      dataKey="projectedCost"
                      name={`${months}-Month Projected`}
                      fill="#0284c7"
                      radius={[0, 6, 6, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 20, padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '18px 20px 12px' }}>
              <h2 className="card-title">Category Breakdown Table</h2>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Active Plans</th>
                    <th>Monthly Cost</th>
                    <th>Yearly Cost</th>
                    <th>{months}-Month Projected</th>
                    <th>Share</th>
                  </tr>
                </thead>
                <tbody>
                  {forecast.categoryBreakdown.map((cat) => (
                    <tr key={cat.category}>
                      <td style={{ fontWeight: 600 }}>{cat.category}</td>
                      <td>{cat.count}</td>
                      <td>{formatINR(cat.monthlyCost)}</td>
                      <td>{formatINR(cat.yearlyCost)}</td>
                      <td style={{ fontWeight: 600 }}>{formatINR(cat.projectedCost)}</td>
                      <td>{cat.percentage}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '18px 20px 12px' }}>
              <h2 className="card-title">Month-by-Month Renewal Schedule</h2>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Period</th>
                    <th>Window</th>
                    <th>Renewals</th>
                    <th>Subscriptions Renewing</th>
                    <th style={{ textAlign: 'right' }}>Projected Total</th>
                  </tr>
                </thead>
                <tbody>
                  {forecast.breakdown.map((row) => (
                    <tr key={row.monthIndex}>
                      <td style={{ fontWeight: 600 }}>{row.label}</td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {formatDate(row.periodStart)} – {formatDate(row.periodEnd)}
                      </td>
                      <td>{row.renewalsCount}</td>
                      <td>
                        {row.renewingSubscriptions.length === 0 ? (
                          <span style={{ color: 'var(--text-muted)' }}>No renewals</span>
                        ) : (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {row.renewingSubscriptions.map((sub, idx) => (
                              <span
                                key={`${sub.id || sub.name}-${idx}`}
                                className="badge badge-cycle"
                              >
                                {sub.name}: {formatINR(sub.price)}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>
                        {formatINR(row.projectedCost)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
