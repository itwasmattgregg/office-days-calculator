<script>
  import { policies, calendar, settings } from '../stores.js';
  import { getProgressForPolicy, getOfficeDaysInPeriod } from '../lib/policyCalculator.js';
  import { getPeriodDates } from '../lib/dateUtils.js';
  
  let totalRequired = 0;
  let totalCompleted = 0;
  let totalRemaining = 0;
  let progressData = [];
  let anyBehind = false;
  
  $: {
    if ($policies.length === 0) {
      progressData = [];
      totalRequired = 0;
      totalCompleted = 0;
      totalRemaining = 0;
      anyBehind = false;
    } else {
      progressData = $policies.map((policy, index) => {
        const getOfficeDays = (start, end) => getOfficeDaysInPeriod(start, end, $calendar);
        const getDates = (period) => getPeriodDates(period);
        
        const progress = getProgressForPolicy(policy, null, $calendar, getDates, getOfficeDays);
        return {
          ...progress,
          name: policy.name || `Policy ${index + 1}`,
          policy
        };
      });
      
      totalRequired = progressData.reduce((sum, p) => sum + p.required, 0);
      totalCompleted = progressData.reduce((sum, p) => sum + p.completed, 0);
      totalRemaining = Math.max(0, totalRequired - totalCompleted);
      anyBehind = progressData.some(p => p.remaining > 0);
    }
  }
</script>

<h2>Your Progress</h2>

{#if $policies.length === 0}
  <p>No policies configured. Go to the Policies tab to add one.</p>
{:else}
  <div class="progress-overview">
    {#each progressData as progress}
      <div class="progress-card">
        <h3>{progress.name}</h3>
        <div class="progress-info">
          Required: {progress.required} | Completed: {progress.completed} | Remaining: {progress.remaining}
        </div>
        <div class="progress-bar-container">
          <div class="progress-bar" style="width: {progress.percentage}%">
            {Math.round(progress.percentage)}%
          </div>
        </div>
      </div>
    {/each}
  </div>

  {#if anyBehind}
    <div class="catch-up-alert">
      <strong>⚠️ You're behind schedule!</strong><br>
      You need to work {totalRemaining} more day(s) in the office to meet all policy requirements.
      <br>
      <button class="btn-primary" on:click={() => window.location.hash = '#planning'}>
        Calculate Catch-Up Plan
      </button>
    </div>
  {/if}

  <div class="quick-stats">
    <div class="stat-card">
      <div class="stat-value">{totalRequired}</div>
      <div class="stat-label">Total Required</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">{totalCompleted}</div>
      <div class="stat-label">Days Completed</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">{totalRemaining}</div>
      <div class="stat-label">Days Remaining</div>
    </div>
  </div>
{/if}

<style>
  h2 {
    color: #333;
    margin-bottom: 20px;
  }

  .progress-overview {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: 20px;
    margin-bottom: 30px;
  }

  .progress-card {
    background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
    padding: 20px;
    border-radius: 12px;
  }

  .progress-card h3 {
    color: #333;
    font-size: 1.1em;
    margin-bottom: 10px;
  }

  .progress-bar-container {
    background: #e0e0e0;
    height: 25px;
    border-radius: 12px;
    overflow: hidden;
    margin: 10px 0;
  }

  .progress-bar {
    height: 100%;
    background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
    transition: width 0.3s;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: 0.85em;
    font-weight: 600;
  }

  .progress-info {
    font-size: 0.9em;
    color: #666;
  }

  .catch-up-alert {
    background: #fff3cd;
    border: 2px solid #ffc107;
    border-radius: 8px;
    padding: 15px;
    margin-bottom: 20px;
    color: #856404;
  }

  .quick-stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 15px;
  }

  .stat-card {
    background: #f8f9fa;
    padding: 15px;
    border-radius: 8px;
    text-align: center;
  }

  .stat-value {
    font-size: 2em;
    font-weight: bold;
    color: #667eea;
  }

  .stat-label {
    color: #666;
    font-size: 0.9em;
  }
</style>
