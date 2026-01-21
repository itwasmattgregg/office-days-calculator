<script>
  import { createEventDispatcher } from 'svelte';
  
  const dispatch = createEventDispatcher();
  
  export let policy = null;
  
  let policyName = '';
  let policyType = 'simple';
  let frequency = 2;
  let period = 'quarter';
  let minFrequency = 2;
  let maxFrequency = 5;
  let option1Freq = 2;
  let option1Period = 'quarter';
  let option2Freq = 2;
  let option2Period = 'year';
  
  $: {
    if (policy) {
      policyName = policy.name || '';
      policyType = policy.type || 'simple';
      if (policy.type === 'or') {
        option1Freq = policy.option1?.frequency || 2;
        option1Period = policy.option1?.period || 'quarter';
        option2Freq = policy.option2?.frequency || 2;
        option2Period = policy.option2?.period || 'year';
      } else if (policy.type === 'range') {
        minFrequency = policy.minFrequency || 2;
        maxFrequency = policy.maxFrequency || 5;
        period = policy.period || 'quarter';
      } else {
        frequency = policy.frequency || 2;
        period = policy.period || 'quarter';
      }
    } else {
      // Reset to defaults when creating new policy
      policyName = '';
      policyType = 'simple';
      frequency = 2;
      period = 'quarter';
      minFrequency = 2;
      maxFrequency = 5;
      option1Freq = 2;
      option1Period = 'quarter';
      option2Freq = 2;
      option2Period = 'year';
    }
  }
  
  function handleSubmit() {
    if (!policyName.trim()) {
      alert('Please enter a policy name');
      return;
    }
    
    let newPolicy = {
      name: policyName.trim(),
      type: policyType
    };
    
    if (policyType === 'or') {
      newPolicy.option1 = { 
        frequency: parseInt(option1Freq) || 2, 
        period: option1Period 
      };
      newPolicy.option2 = { 
        frequency: parseInt(option2Freq) || 2, 
        period: option2Period 
      };
    } else if (policyType === 'range') {
      newPolicy.minFrequency = parseInt(minFrequency) || 2;
      newPolicy.maxFrequency = parseInt(maxFrequency) || 5;
      newPolicy.period = period;
    } else {
      newPolicy.frequency = parseInt(frequency) || 2;
      newPolicy.period = period;
    }
    
    console.log('Saving policy:', newPolicy);
    dispatch('save', newPolicy);
  }
</script>

<div class="modal" on:click|self={() => dispatch('close')}>
  <div class="modal-content">
    <button class="close-modal" on:click={() => dispatch('close')}>&times;</button>
    <h3>{policy ? 'Edit Policy' : 'Add New Policy'}</h3>
    
    <form on:submit|preventDefault={handleSubmit}>
      <label>Policy Name:</label>
      <input type="text" bind:value={policyName} required placeholder="e.g., Minimum Office Days" />
      
      <label>Policy Type:</label>
      <select bind:value={policyType}>
        <option value="simple">Simple: X times per period</option>
        <option value="min">Minimum: At least X times per period</option>
        <option value="max">Maximum: No more than X times per period</option>
        <option value="range">Range: Between X and Y times per period</option>
        <option value="or">OR Policy: X per period A OR Y per period B</option>
      </select>

      {#if policyType === 'or'}
        <label>Option 1 - Frequency:</label>
        <input type="number" bind:value={option1Freq} min="1" />
        
        <label>Option 1 - Period:</label>
        <select bind:value={option1Period}>
          <option value="week">per Week</option>
          <option value="month">per Month</option>
          <option value="quarter">per Quarter</option>
          <option value="year">per Year</option>
        </select>
        
        <label>OR</label>
        
        <label>Option 2 - Frequency:</label>
        <input type="number" bind:value={option2Freq} min="1" />
        
        <label>Option 2 - Period:</label>
        <select bind:value={option2Period}>
          <option value="week">per Week</option>
          <option value="month">per Month</option>
          <option value="quarter">per Quarter</option>
          <option value="year">per Year</option>
        </select>
      {:else if policyType === 'range'}
        <label>Minimum Frequency:</label>
        <input type="number" bind:value={minFrequency} min="1" />
        
        <label>Maximum Frequency:</label>
        <input type="number" bind:value={maxFrequency} min="1" />
        
        <label>Time Period:</label>
        <select bind:value={period}>
          <option value="week">per Week</option>
          <option value="month">per Month</option>
          <option value="quarter">per Quarter</option>
          <option value="year">per Year</option>
        </select>
      {:else}
        <label>Frequency:</label>
        <input type="number" bind:value={frequency} min="1" />
        
        <label>Time Period:</label>
        <select bind:value={period}>
          <option value="week">per Week</option>
          <option value="month">per Month</option>
          <option value="quarter">per Quarter</option>
          <option value="year">per Year</option>
        </select>
      {/if}

      <button type="submit" class="btn-primary">Save Policy</button>
    </form>
  </div>
</div>

<style>
  form {
    display: flex;
    flex-direction: column;
    gap: 15px;
    margin-top: 20px;
  }
</style>
