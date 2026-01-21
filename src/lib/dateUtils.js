export function formatDate(date) {
  return date.toISOString().split('T')[0];
}

export function parseDate(dateStr) {
  return new Date(dateStr + 'T00:00:00');
}

export function isWeekend(date) {
  const day = date.getDay();
  return day === 0 || day === 6;
}

export function getWorkingDays(startDate, endDate, excludeWeekends = true, excludeHolidays = true, calendarData = {}) {
  let count = 0;
  const current = new Date(startDate);
  const end = new Date(endDate);
  
  while (current <= end) {
    let skip = false;
    
    if (excludeWeekends && isWeekend(current)) {
      skip = true;
    }
    
    if (excludeHolidays) {
      const dateStr = formatDate(current);
      if (calendarData[dateStr] === 'holiday') {
        skip = true;
      }
    }
    
    if (!skip) count++;
    current.setDate(current.getDate() + 1);
  }
  
  return count;
}

export function getPeriodDates(period, date = new Date()) {
  const start = new Date(date);
  const end = new Date(date);
  
  switch(period) {
    case 'week':
      start.setDate(date.getDate() - date.getDay());
      end.setDate(start.getDate() + 6);
      break;
    case 'month':
      start.setDate(1);
      end.setMonth(date.getMonth() + 1);
      end.setDate(0);
      break;
    case 'quarter':
      const quarter = Math.floor(date.getMonth() / 3);
      start.setMonth(quarter * 3);
      start.setDate(1);
      end.setMonth((quarter + 1) * 3);
      end.setDate(0);
      break;
    case 'year':
      start.setMonth(0);
      start.setDate(1);
      end.setMonth(11);
      end.setDate(31);
      break;
  }
  
  return { start, end };
}
