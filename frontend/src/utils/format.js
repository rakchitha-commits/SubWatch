export const CATEGORIES = [
  'Entertainment',
  'Music',
  'Productivity',
  'Cloud & Storage',
  'Education',
  'Health & Fitness',
  'News & Media',
  'Gaming',
  'Software',
  'Utilities',
  'Other',
];

export const CHART_COLORS = [
  '#4f46e5',
  '#059669',
  '#d97706',
  '#0284c7',
  '#db2777',
  '#7c3aed',
  '#0d9488',
  '#ea580c',
  '#2563eb',
  '#65a30d',
  '#64748b',
];

export const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

export const formatDate = (value) => {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const toInputDate = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
};
