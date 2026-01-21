<script>
  import { settings, policies, calendar } from '../stores.js';
  
  let localSettings = {
    excludeWeekends: true,
    excludeHolidays: true,
    periodType: 'calendar',
    rollingDays: 90
  };
  
  $: {
    localSettings = { ...$settings };
  }
  
  function updateSetting(key, value) {
    const newSettings = { ...localSettings, [key]: value };
    settings.update(newSettings);
  }
  
  function exportData() {
    const data = {
      policies: $policies,
      calendar: $calendar,
      settings: $settings,
      exportDate: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `office-days-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
  
  function importData(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
      try {
        const data = JSON.parse(e.target.result);
        if (confirm('This will replace all your current data. Continue?')) {
          // Import policies
          if (data.policies) {
            policies.clear();
            data.policies.forEach(p => policies.add(p));
          }
          
          // Import calendar
          if (data.calendar) {
            Object.keys($calendar).forEach(key => calendar.setDay(key, null));
            Object.entries(data.calendar).forEach(([key, value]) => {
              calendar.setDay(key, value);
            });
          }
          
          // Import settings
          if (data.settings) {
            settings.update({ ...$settings, ...data.settings });
          }
          
          alert('Data imported successfully!');
        }
      } catch (error) {
        alert('Error importing data: ' + error.message);
      }
    };
    reader.readAsText(file);
  }
  
  function clearAllData() {
    if (confirm('Are you sure you want to clear ALL data? This cannot be undone.')) {
      localStorage.clear();
      policies.clear();
      calendar.clear();
      settings.clear();
      alert('All data cleared!');
    }
  }
</script>

<h2>Settings & Preferences</h2>

<div class="settings-section">
  <h3>Date Range Configuration</h3>
  
  <label>
    <input type="radio" name="periodType" value="rolling" bind:group={localSettings.periodType} 
           on:change={() => updateSetting('periodType', 'rolling')} />
    Rolling Period (last N days)
  </label>
  
  <label>
    <input type="radio" name="periodType" value="calendar" bind:group={localSettings.periodType}
           on:change={() => updateSetting('periodType', 'calendar')} />
    Calendar Period (Jan-Dec, Q1-Q4, etc.)
  </label>
  
  {#if localSettings.periodType === 'rolling'}
    <div id="rollingConfig">
      <label>Rolling Period (days):</label>
      <input type="number" bind:value={localSettings.rollingDays} min="1" 
             on:change={() => updateSetting('rollingDays', localSettings.rollingDays)} />
    </div>
  {/if}

  <div id="calendarConfig">
    <label>Custom Date Range (if needed):</label>
    <p style="color: #666; font-size: 0.9em;">Use the calendar tab to select specific date ranges when generating schedules.</p>
  </div>
</div>

<div class="settings-section">
  <h3>Working Days</h3>
  
  <label>
    <input type="checkbox" bind:checked={localSettings.excludeWeekends}
           on:change={() => updateSetting('excludeWeekends', localSettings.excludeWeekends)} />
    Exclude weekends from calculations
  </label>
  
  <label>
    <input type="checkbox" bind:checked={localSettings.excludeHolidays}
           on:change={() => updateSetting('excludeHolidays', localSettings.excludeHolidays)} />
    Exclude holidays from calculations
  </label>
</div>

<div class="settings-section">
  <h3>Data Management</h3>
  
  <button class="btn-secondary" on:click={exportData}>Export Data</button>
  <button class="btn-secondary" on:click={() => document.getElementById('importFile').click()}>Import Data</button>
  <input type="file" id="importFile" accept=".json" style="display: none;" on:change={importData} />
  <button class="btn-danger" on:click={clearAllData}>Clear All Data</button>
</div>

<style>
  h2 {
    color: #333;
    margin-bottom: 20px;
  }

  .settings-section {
    background: #f8f9fa;
    padding: 20px;
    border-radius: 12px;
    margin-bottom: 20px;
  }

  .settings-section h3 {
    color: #333;
    margin-bottom: 15px;
  }

  .settings-section label {
    display: block;
    margin-bottom: 10px;
    color: #444;
    font-weight: normal;
  }

  .settings-section input[type="radio"],
  .settings-section input[type="checkbox"] {
    margin-right: 8px;
    width: auto;
  }

  .settings-section input[type="number"] {
    margin: 5px 0;
    width: 150px;
  }

  .settings-section button {
    margin-right: 10px;
    margin-top: 10px;
  }
</style>
