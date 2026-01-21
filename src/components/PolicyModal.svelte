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
      const freq1 = Number(option1Freq);
      const freq2 = Number(option2Freq);
      
      if (isNaN(freq1) || freq1 < 1 || !Number.isInteger(freq1)) {
        alert('Option 1 frequency must be a valid whole number greater than 0');
        return;
      }
      if (isNaN(freq2) || freq2 < 1 || !Number.isInteger(freq2)) {
        alert('Option 2 frequency must be a valid whole number greater than 0');
        return;
      }
      
      newPolicy.option1 = { 
        frequency: freq1, 
        period: option1Period 
      };
      newPolicy.option2 = { 
        frequency: freq2, 
        period: option2Period 
      };
    } else if (policyType === 'range') {
      const minFreq = Number(minFrequency);
      const maxFreq = Number(maxFrequency);
      
      if (isNaN(minFreq) || minFreq < 1 || !Number.isInteger(minFreq)) {
        alert('Minimum frequency must be a valid whole number greater than 0');
        return;
      }
      if (isNaN(maxFreq) || maxFreq < 1 || !Number.isInteger(maxFreq)) {
        alert('Maximum frequency must be a valid whole number greater than 0');
        return;
      }
      if (minFreq > maxFreq) {
        alert('Minimum frequency cannot be greater than maximum frequency');
        return;
      }
      
      newPolicy.minFrequency = minFreq;
      newPolicy.maxFrequency = maxFreq;
      newPolicy.period = period;
    } else {
      const freq = Number(frequency);
      
      if (isNaN(freq) || freq < 1 || !Number.isInteger(freq)) {
        alert('Frequency must be a valid whole number greater than 0');
        return;
      }
      
      newPolicy.frequency = freq;
      newPolicy.period = period;
    }
    
    // Final validation before dispatching
    if (!newPolicy.name || newPolicy.name.trim() === '') {
      alert('Policy name cannot be empty');
      return;
    }
    
    // Validate that required fields are present based on type
    if (newPolicy.type === 'or') {
      if (!newPolicy.option1 || !newPolicy.option2) {
        alert('Both options must be specified for OR policy');
        return;
      }
    } else if (newPolicy.type === 'range') {
      if (newPolicy.minFrequency === undefined || newPolicy.maxFrequency === undefined) {
        alert('Both minimum and maximum frequencies must be specified');
        return;
      }
    } else {
      if (newPolicy.frequency === undefined) {
        alert('Frequency must be specified');
        return;
      }
    }
    
    console.log('Dispatching policy save event:', JSON.stringify(newPolicy, null, 2));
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
        <input type="number" bind:value={option1Freq} min="1" required />
        
        <label>Option 1 - Period:</label>
        <select bind:value={option1Period}>
          <option value="week">per Week</option>
          <option value="month">per Month</option>
          <option value="quarter">per Quarter</option>
          <option value="year">per Year</option>
        </select>
        
        <label>OR</label>
        
        <label>Option 2 - Frequency:</label>
        <input type="number" bind:value={option2Freq} min="1" required />
        
        <label>Option 2 - Period:</label>
        <select bind:value={option2Period}>
          <option value="week">per Week</option>
          <option value="month">per Month</option>
          <option value="quarter">per Quarter</option>
          <option value="year">per Year</option>
        </select>
      {:else if policyType === 'range'}
        <label>Minimum Frequency:</label>
        <input type="number" bind:value={minFrequency} min="1" required />
        
        <label>Maximum Frequency:</label>
        <input type="number" bind:value={maxFrequency} min="1" required />
        
        <label>Time Period:</label>
        <select bind:value={period}>
          <option value="week">per Week</option>
          <option value="month">per Month</option>
          <option value="quarter">per Quarter</option>
          <option value="year">per Year</option>
        </select>
      {:else}
        <label>Frequency:</label>
        <input type="number" bind:value={frequency} min="1" required />
        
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
