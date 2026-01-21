<script>
  import { policies, calendar, settings, suggestedSchedule } from '../stores.js';
  import { calculateRequired } from '../lib/policyCalculator.js';
  import { getPeriodDates, formatDate, isWeekend } from '../lib/dateUtils.js';
  import { getOfficeDaysInPeriod, getProgressForPolicy } from '../lib/policyCalculator.js';
  
  let catchUpResults = null;
  let schedulePeriod = 'quarter';
  let customStartDate = '';
  let customEndDate = '';
  let suggestedScheduleData = [];
  let showCustomRange = false;
  
  $: showCustomRange = schedulePeriod === 'custom';
  
  function calculateCatchUp() {
    if ($policies.length === 0) {
      catchUpResults = { error: 'Please add policies first.' };
      return;
    }
    
    const results = {
      totalNeeded: 0,
      details: []
    };
    
    $policies.forEach((policy) => {
      const getOfficeDays = (start, end) => getOfficeDaysInPeriod(start, end, $calendar);
      const getDates = (period) => getPeriodDates(period);
      const progress = getProgressForPolicy(policy, null, $calendar, getDates, getOfficeDays);
      
      if (progress.remaining > 0) {
        results.totalNeeded += progress.remaining;
        results.details.push({
          name: policy.name,
          remaining: progress.remaining,
          period: progress.period
        });
      }
    });
    
    catchUpResults = results;
  }
  
  function generateSuggestedSchedule() {
    if ($policies.length === 0) {
      suggestedScheduleData = [];
      return;
    }
    
    let startDate, endDate;
    
    if (schedulePeriod === 'custom') {
      if (!customStartDate || !customEndDate) {
        alert('Please select start and end dates');
        return;
      }
      startDate = new Date(customStartDate + 'T00:00:00');
      endDate = new Date(customEndDate + 'T00:00:00');
    } else {
      const dates = getPeriodDates(schedulePeriod);
      startDate = dates.start;
      endDate = dates.end;
    }
    
    // Calculate total required days
    let totalRequired = 0;
    $policies.forEach(policy => {
      totalRequired += calculateRequired(policy, schedulePeriod);
    });
    
    // Get already scheduled days
    let alreadyScheduled = getOfficeDaysInPeriod(startDate, endDate, $calendar);
    
    const remaining = Math.max(0, totalRequired - alreadyScheduled);
    
    // Generate suggested schedule
    const suggestions = [];
    const current = new Date(startDate);
    let scheduled = 0;
    
    while (current <= endDate && scheduled < remaining) {
      const dateStr = formatDate(current);
      const isWeekendDay = isWeekend(current);
      const isHoliday = $calendar[dateStr] === 'holiday';
      const isVacation = $calendar[dateStr] === 'vacation';
      const isAlreadyOffice = $calendar[dateStr] === 'office';
      
      if (!isAlreadyOffice && !isVacation && 
          (!isWeekendDay || !$settings.excludeWeekends) &&
          (!isHoliday || !$settings.excludeHolidays)) {
        
        const daysFromStart = Math.floor((current - startDate) / (1000 * 60 * 60 * 24));
        const workingDays = Math.floor((endDate - startDate) / (1000 * 60 * 60 * 24));
        const suggestedDay = Math.floor(daysFromStart * remaining / workingDays);
        
        if (suggestedDay === scheduled && scheduled < remaining) {
          suggestions.push({
            date: new Date(current),
            dateStr: dateStr
          });
          scheduled++;
        }
      }
      
      current.setDate(current.getDate() + 1);
    }
    
    suggestedScheduleData = {
      totalRequired,
      alreadyScheduled,
      remaining,
      suggestions
    };
    
    suggestedSchedule.set(suggestions);
  }
  
  function exportToGoogleCalendar() {
    if (suggestedScheduleData.suggestions?.length === 0) {
      alert('No suggested schedule to export. Please generate a schedule first.');
      return;
    }
    
    const icsContent = generateICSFile(suggestedScheduleData.suggestions);
    
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `office-schedule-${formatDate(new Date())}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    setTimeout(() => {
      const instructions = `📅 Calendar file downloaded!\n\nTo add to Google Calendar:\n1. Open Google Calendar (calendar.google.com)\n2. Click the gear icon ⚙️ → Settings\n3. In the left sidebar, click "Import & export"\n4. Click "Select file from your computer"\n5. Choose the downloaded .ics file\n6. Select which calendar to import to\n7. Click "Import"\n\nOr you can simply double-click the .ics file and it should open in your default calendar app!`;
      alert(instructions);
    }, 500);
  }
  
  function generateICSFile(suggestions) {
    const now = new Date();
    const timestamp = formatICSDateTime(now);
    const uidDomain = 'office-days-calculator.local';
    
    let ics = `BEGIN:VCALENDAR\r\n`;
    ics += `VERSION:2.0\r\n`;
    ics += `PRODID:-//Office Days Calculator//EN\r\n`;
    ics += `CALSCALE:GREGORIAN\r\n`;
    ics += `METHOD:PUBLISH\r\n`;
    
    suggestions.forEach((sug, index) => {
      const eventDate = new Date(sug.date);
      const dateStr = formatICSDate(eventDate);
      const nextDayStr = formatICSDate(new Date(eventDate.getTime() + 24 * 60 * 60 * 1000));
      const uid = `${Date.now()}-${index}-${Math.random().toString(36).substr(2, 9)}@${uidDomain}`;
      
      ics += `BEGIN:VEVENT\r\n`;
      ics += `UID:${uid}\r\n`;
      ics += `DTSTAMP:${timestamp}\r\n`;
      ics += `DTSTART;VALUE=DATE:${dateStr}\r\n`;
      ics += `DTEND;VALUE=DATE:${nextDayStr}\r\n`;
      ics += `SUMMARY:Office Day (Required)\r\n`;
      ics += `DESCRIPTION:Suggested office day based on company policy requirements.\\n\\n`;
      ics += `Generated by Office Days Calculator on ${now.toLocaleDateString()}\r\n`;
      ics += `LOCATION:Office\r\n`;
      ics += `STATUS:CONFIRMED\r\n`;
      ics += `SEQUENCE:0\r\n`;
      ics += `BEGIN:VALARM\r\n`;
      ics += `TRIGGER:-P1D\r\n`;
      ics += `ACTION:DISPLAY\r\n`;
      ics += `DESCRIPTION:Reminder: Office day tomorrow\r\n`;
      ics += `END:VALARM\r\n`;
      ics += `END:VEVENT\r\n`;
    });
    
    ics += `END:VCALENDAR\r\n`;
    
    return ics;
  }
  
  function formatICSDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}${month}${day}`;
  }
  
  function formatICSDateTime(date) {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    const hours = String(date.getUTCHours()).padStart(2, '0');
    const minutes = String(date.getUTCMinutes()).padStart(2, '0');
    const seconds = String(date.getUTCSeconds()).padStart(2, '0');
    return `${year}${month}${day}T${hours}${minutes}${seconds}Z`;
  }
</script>

<h2>Planning & Scheduling</h2>

<div class="planning-section">
  <h3>Catch-Up Calculator</h3>
  <p>Check if you're behind schedule and see how many days you need to work in office.</p>
  <button class="btn-primary" on:click={calculateCatchUp}>Calculate Catch-Up Days</button>
  
  {#if catchUpResults}
    {#if catchUpResults.error}
      <p>{catchUpResults.error}</p>
    {:else if catchUpResults.totalNeeded === 0}
      <div class="results">
        <p><strong>✅ You're on track! No catch-up needed.</strong></p>
      </div>
    {:else}
      <div class="results">
        <h4>Catch-Up Analysis:</h4>
        <ul>
          {#each catchUpResults.details as detail}
            <li><strong>{detail.name}</strong>: Need {detail.remaining} more day(s) for this {detail.period}</li>
          {/each}
        </ul>
        <p><strong>Total catch-up needed: {catchUpResults.totalNeeded} day(s)</strong></p>
        <p>Suggested: Spread these days across the remaining weeks in the current period.</p>
      </div>
    {/if}
  {/if}
</div>

<div class="planning-section">
  <h3>Suggested Schedule Generator</h3>
  
  <label>Generate schedule for:</label>
  <select bind:value={schedulePeriod}>
    <option value="month">Next Month</option>
    <option value="quarter">Next Quarter</option>
    <option value="year">Next Year</option>
    <option value="custom">Custom Range</option>
  </select>
  
  {#if showCustomRange}
    <label>Start Date:</label>
    <input type="date" bind:value={customStartDate} />
    <label>End Date:</label>
    <input type="date" bind:value={customEndDate} />
  {/if}
  
  <button class="btn-primary" on:click={generateSuggestedSchedule}>Generate Suggested Schedule</button>
  
  {#if suggestedScheduleData.suggestions}
    <div class="suggested-schedule">
      <h4>Suggested Schedule</h4>
      <p>Total required: {suggestedScheduleData.totalRequired} days | Already scheduled: {suggestedScheduleData.alreadyScheduled} | Remaining: {suggestedScheduleData.remaining}</p>
      
      {#if suggestedScheduleData.remaining === 0}
        <p>✅ You have enough days scheduled!</p>
      {:else if suggestedScheduleData.suggestions.length > 0}
        <p>Suggested: Schedule {suggestedScheduleData.remaining} more office day(s) over the next {Math.floor((new Date(customEndDate || Date.now()) - new Date(customStartDate || Date.now())) / (1000 * 60 * 60 * 24))} working days.</p>
        
        <h5>Recommended Dates:</h5>
        <ul>
          {#each suggestedScheduleData.suggestions as sug}
            <li class="schedule-item">
              {sug.date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} - Suggested office day
            </li>
          {/each}
        </ul>
        
        <button class="btn-primary" on:click={exportToGoogleCalendar}>📅 Export to Google Calendar</button>
      {:else}
        <p>No suggestions available. Please check your settings and policies.</p>
      {/if}
    </div>
  {/if}
</div>

<style>
  h2 {
    color: #333;
    margin-bottom: 20px;
  }

  .planning-section {
    background: #f8f9fa;
    padding: 20px;
    border-radius: 12px;
    margin-bottom: 20px;
    color: #333;
  }

  .planning-section h3 {
    color: #333;
    margin-bottom: 15px;
  }

  .planning-section p {
    color: #333;
  }

  .planning-section label {
    display: block;
    margin-bottom: 5px;
    margin-top: 10px;
    color: #333;
  }

  .planning-section select,
  .planning-section input[type="date"] {
    margin-bottom: 15px;
    width: 100%;
    max-width: 300px;
  }

  .results {
    margin-top: 20px;
    padding: 15px;
    background: white;
    border-radius: 8px;
    color: #333;
  }

  .results ul {
    margin: 10px 0;
    padding-left: 20px;
  }

  .results li {
    margin: 5px 0;
    color: #333;
  }

  .results p {
    color: #333;
  }

  .results h4 {
    color: #333;
  }

  .suggested-schedule {
    margin-top: 20px;
    color: #333;
  }

  .suggested-schedule h4,
  .suggested-schedule h5 {
    color: #333;
  }

  .suggested-schedule p {
    color: #333;
  }

  .suggested-schedule ul {
    color: #333;
  }

  .schedule-item {
    background: white;
    padding: 15px;
    border-radius: 8px;
    margin-bottom: 10px;
    border-left: 4px solid #667eea;
    list-style: none;
    color: #333;
  }
</style>
