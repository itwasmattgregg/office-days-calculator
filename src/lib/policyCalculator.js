export function calculateRequired(policy, period = null) {
  const type = policy.type || 'simple';
  
  switch(type) {
    case 'simple':
    case 'min':
      return calculateSimple(policy, period);
    case 'max':
      return calculateSimple(policy, period);
    case 'range':
      return calculateRange(policy, period);
    case 'or':
      return calculateOr(policy, period);
    default:
      return 0;
  }
}

function calculateSimple(policy, period = null) {
  const freq = policy.frequency || 2;
  const policyPeriod = policy.period || 'quarter';
  const targetPeriod = period || policyPeriod;
  
  if (targetPeriod === policyPeriod) {
    return freq;
  }
  
  const conversions = {
    week: { month: 4.33, quarter: 13, year: 52 },
    month: { week: 0.23, quarter: 3, year: 12 },
    quarter: { week: 0.077, month: 0.33, year: 4 },
    year: { week: 0.019, month: 0.083, quarter: 0.25 }
  };
  
  if (conversions[policyPeriod] && conversions[policyPeriod][targetPeriod]) {
    return Math.ceil(freq * conversions[policyPeriod][targetPeriod]);
  }
  
  return freq;
}

function calculateRange(policy, period = null) {
  const min = policy.minFrequency || policy.frequency || 2;
  const max = policy.maxFrequency || policy.frequency || 2;
  const avg = (min + max) / 2;
  const policyPeriod = policy.period || 'quarter';
  const targetPeriod = period || policyPeriod;
  
  if (targetPeriod === policyPeriod) {
    return Math.ceil(avg);
  }
  
  const tempPolicy = { ...policy, frequency: avg };
  return calculateSimple(tempPolicy, targetPeriod);
}

function calculateOr(policy, period = null) {
  const option1 = policy.option1 || {};
  const option2 = policy.option2 || {};
  
  const req1 = calculateSimple({ frequency: option1.frequency || 2, period: option1.period || 'quarter' }, period);
  const req2 = calculateSimple({ frequency: option2.frequency || 2, period: option2.period || 'quarter' }, period);
  
  return Math.min(req1, req2);
}

export function getProgressForPolicy(policy, period, calendarData, getPeriodDates, getOfficeDaysInPeriod) {
  const policyPeriod = period || policy.period || 'quarter';
  const { start, end } = getPeriodDates(policyPeriod);
  
  const required = calculateRequired(policy, policyPeriod);
  const completed = getOfficeDaysInPeriod(start, end, calendarData);
  const remaining = Math.max(0, required - completed);
  const percentage = required > 0 ? Math.min(100, (completed / required) * 100) : 100;
  
  return {
    required,
    completed,
    remaining,
    percentage,
    period: policyPeriod
  };
}

export function getOfficeDaysInPeriod(startDate, endDate, calendarData) {
  let count = 0;
  const start = new Date(startDate);
  const end = new Date(endDate);
  const current = new Date(start);
  
  while (current <= end) {
    const dateStr = current.toISOString().split('T')[0];
    if (calendarData[dateStr] === 'office') {
      count++;
    }
    current.setDate(current.getDate() + 1);
  }
  
  return count;
}
