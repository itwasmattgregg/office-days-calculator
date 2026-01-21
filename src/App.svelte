<script>
  import { onMount } from 'svelte';
  import Dashboard from './components/Dashboard.svelte';
  import Policies from './components/Policies.svelte';
  import Calendar from './components/Calendar.svelte';
  import Planning from './components/Planning.svelte';
  import Settings from './components/Settings.svelte';
  
  let activeTab = 'dashboard';
  
  const tabs = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'policies', label: 'Policies' },
    { id: 'calendar', label: 'Calendar' },
    { id: 'planning', label: 'Planning' },
    { id: 'settings', label: 'Settings' }
  ];
  
  function switchTab(tabId) {
    activeTab = tabId;
    window.location.hash = tabId;
  }
  
  // Handle hash changes for navigation
  function handleHashChange() {
    const hash = window.location.hash.slice(1);
    if (hash && tabs.find(t => t.id === hash)) {
      activeTab = hash;
    }
  }
  
  // Set initial tab from hash
  if (typeof window !== 'undefined') {
    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
  }
</script>

<div class="container">
  <header>
    <h1>🏢 Office Days Calculator</h1>
    <p class="subtitle">Track and plan your hybrid work schedule</p>
  </header>

  <div class="tabs">
    {#each tabs as tab}
      <button
        class="tab-btn"
        class:active={activeTab === tab.id}
        on:click={() => switchTab(tab.id)}
      >
        {tab.label}
      </button>
    {/each}
  </div>

  <div class="tab-content">
    {#if activeTab === 'dashboard'}
      <Dashboard />
    {:else if activeTab === 'policies'}
      <Policies />
    {:else if activeTab === 'calendar'}
      <Calendar />
    {:else if activeTab === 'planning'}
      <Planning />
    {:else if activeTab === 'settings'}
      <Settings />
    {/if}
  </div>
</div>

<style>
  .container {
    background: white;
    border-radius: 20px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    max-width: 1200px;
    width: 100%;
    margin: 20px auto;
    padding: 30px;
  }

  header {
    text-align: center;
    margin-bottom: 30px;
  }

  header h1 {
    color: #333;
    font-size: 2.5em;
    margin-bottom: 10px;
  }

  .subtitle {
    color: #666;
    font-size: 1em;
  }

  .tabs {
    display: flex;
    gap: 5px;
    margin-bottom: 30px;
    border-bottom: 2px solid #e0e0e0;
  }

  .tab-btn {
    padding: 12px 24px;
    background: transparent;
    border: none;
    border-bottom: 3px solid transparent;
    cursor: pointer;
    font-size: 1em;
    color: #666;
    transition: all 0.3s;
  }

  .tab-btn:hover {
    color: #667eea;
    background: #f5f7fa;
  }

  .tab-btn.active {
    color: #667eea;
    border-bottom-color: #667eea;
    font-weight: 600;
  }

  .tab-content {
    min-height: 400px;
  }
</style>
