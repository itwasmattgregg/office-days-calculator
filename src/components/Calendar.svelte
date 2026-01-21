<script>
  import { calendar } from '../stores.js';
  import { formatDate } from '../lib/dateUtils.js';
  
  let currentDate = new Date();
  
  function getMonthYear() {
    return currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }
  
  function prevMonth() {
    currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
  }
  
  function nextMonth() {
    currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
  }
  
  function toggleDay(dateStr) {
    if (!dateStr) return;
    const statuses = [null, 'office', 'vacation', 'holiday'];
    const currentStatus = $calendar[dateStr] || null;
    const currentIndex = statuses.indexOf(currentStatus);
    const nextIndex = (currentIndex + 1) % statuses.length;
    const nextStatus = statuses[nextIndex];
    
    calendar.setDay(dateStr, nextStatus);
  }
  
  function getCalendarDays() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - startDate.getDay());
    
    const days = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    // Add day headers
    dayNames.forEach(name => {
      days.push({ isHeader: true, name });
    });
    
    // Add calendar days
    const current = new Date(startDate);
    // Access $calendar to ensure reactivity
    const calendarData = $calendar;
    for (let i = 0; i < 42; i++) {
      const dateStr = formatDate(current);
      const dayNum = current.getDate();
      const isOtherMonth = current.getMonth() !== month;
      const status = calendarData[dateStr];
      
      days.push({
        date: new Date(current),
        dateStr,
        dayNum,
        isOtherMonth,
        status
      });
      
      current.setDate(current.getDate() + 1);
    }
    
    return days;
  }
  
  let calendarDays = [];
  
  $: {
    // Ensure reactivity to both currentDate and calendar store
    const _ = $calendar; // Access calendar store to track changes
    calendarDays = getCalendarDays();
  }
</script>

<h2>Office Days Calendar</h2>

<div class="calendar-controls">
  <button class="btn-secondary" on:click={prevMonth}>← Previous</button>
  <h3>{getMonthYear()}</h3>
  <button class="btn-secondary" on:click={nextMonth}>Next →</button>
</div>

<div class="calendar-legend">
  <span><span class="legend-box office"></span> Office Day</span>
  <span><span class="legend-box vacation"></span> Vacation</span>
  <span><span class="legend-box holiday"></span> Holiday</span>
</div>

<div class="calendar-grid">
  {#each calendarDays as day}
    {#if day.isHeader}
      <div class="calendar-day-header">{day.name}</div>
    {:else}
      <div
        class="calendar-day"
        class:other-month={day.isOtherMonth}
        class:office={day.status === 'office'}
        class:vacation={day.status === 'vacation'}
        class:holiday={day.status === 'holiday'}
        on:click={() => toggleDay(day.dateStr)}
      >
        <div class="calendar-day-number">{day.dayNum}</div>
        <div class="calendar-day-name">{day.status || ''}</div>
      </div>
    {/if}
  {/each}
</div>

<style>
  h2 {
    color: #333;
    margin-bottom: 20px;
  }

  .calendar-controls {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
  }

  .calendar-controls h3 {
    color: #333;
  }

  .calendar-legend {
    display: flex;
    gap: 20px;
    margin-bottom: 15px;
    font-size: 0.9em;
  }

  .legend-box {
    display: inline-block;
    width: 20px;
    height: 20px;
    border-radius: 4px;
    margin-right: 5px;
    vertical-align: middle;
  }

  .legend-box.office {
    background: #667eea;
  }

  .legend-box.vacation {
    background: #e74c3c;
  }

  .legend-box.holiday {
    background: #f39c12;
  }

  .calendar-grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 5px;
  }

  .calendar-day-header {
    font-weight: bold;
    text-align: center;
    padding: 10px;
    color: #333;
  }

  .calendar-day {
    aspect-ratio: 1;
    background: #f8f9fa;
    border: 2px solid #e0e0e0;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s;
    padding: 5px;
    color: #333;
  }

  .calendar-day:hover {
    border-color: #667eea;
    transform: scale(1.05);
  }

  .calendar-day.other-month {
    opacity: 0.3;
    color: #333;
  }

  .calendar-day.office {
    background: #667eea;
    color: white;
    border-color: #667eea;
  }

  .calendar-day.vacation {
    background: #e74c3c;
    color: white;
    border-color: #e74c3c;
  }

  .calendar-day.holiday {
    background: #f39c12;
    color: white;
    border-color: #f39c12;
  }

  .calendar-day-number {
    font-weight: 600;
    font-size: 0.9em;
    color: inherit;
  }

  .calendar-day-name {
    font-size: 0.7em;
    font-weight: normal;
    margin-top: 2px;
    color: inherit;
  }
</style>
