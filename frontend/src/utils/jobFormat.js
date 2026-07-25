export const formatCompensation = (salary) => {
  if (!salary || (!salary.min && !salary.max)) return 'Not disclosed';

  // Prefer the exact wording captured from the original posting.
  if (salary.raw) return salary.raw;

  const currency = salary.currency === 'INR' || !salary.currency ? '₹' : `${salary.currency} `;
  const amount = (value) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(value);
  const range = salary.min && salary.max && salary.min !== salary.max
    ? `${amount(salary.min)}–${amount(salary.max)}`
    : amount(salary.min || salary.max);

  if (salary.period === 'monthly' || salary.period === 'stipend') {
    return `${currency}${range}/month${salary.period === 'stipend' ? ' stipend' : ''}`;
  }

  // Keep annual pay in LPA only for INR values that can be represented clearly.
  if ((salary.currency === 'INR' || !salary.currency) && (salary.min || salary.max) >= 100000) {
    const lakh = (value) => (value / 100000).toLocaleString('en-IN', { maximumFractionDigits: 2 });
    const lpaRange = salary.min && salary.max && salary.min !== salary.max
      ? `${lakh(salary.min)}–${lakh(salary.max)}`
      : lakh(salary.min || salary.max);
    return `₹${lpaRange} LPA`;
  }

  return `${currency}${range}/year`;
};

export const hasCompensation = (salary) => Boolean(salary && (salary.min || salary.max));
