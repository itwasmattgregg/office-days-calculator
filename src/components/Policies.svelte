<script>
  import { policies } from '../stores.js';
  import PolicyModal from './PolicyModal.svelte';
  
  let showModal = false;
  let editingIndex = null;
  
  function openModal(index = null) {
    editingIndex = index;
    showModal = true;
  }
  
  function closeModal() {
    showModal = false;
    editingIndex = null;
  }
  
  function handleSave(event) {
    // Svelte custom events pass data as event.detail
    const policy = event.detail;
    
    console.log('handleSave received event:', event);
    console.log('Policy from event.detail:', policy);
    
    if (!policy) {
      console.error('Policy is null or undefined');
      alert('Error: Policy data is missing. Please try again.');
      return;
    }
    
    if (!policy.name || typeof policy.name !== 'string' || policy.name.trim() === '') {
      console.error('Invalid policy name:', policy.name, 'Full policy:', policy);
      alert('Error: Policy name is required and cannot be empty.');
      return;
    }
    
    if (!policy.type) {
      console.error('Policy type is missing. Full policy:', policy);
      alert('Error: Policy type is required.');
      return;
    }
    
    // Validate based on policy type
    if (policy.type === 'or') {
      if (!policy.option1 || !policy.option2) {
        console.error('OR policy missing options. Full policy:', JSON.stringify(policy, null, 2));
        alert('Error: OR policy must have both options defined.');
        return;
      }
    } else if (policy.type === 'range') {
      if (policy.minFrequency === undefined || policy.maxFrequency === undefined) {
        console.error('Range policy missing frequencies. Full policy:', JSON.stringify(policy, null, 2));
        alert('Error: Range policy must have both minimum and maximum frequencies.');
        return;
      }
    } else {
      if (policy.frequency === undefined || policy.frequency === null) {
        console.error('Policy missing frequency. Full policy:', JSON.stringify(policy, null, 2));
        alert('Error: Policy must have a frequency value.');
        return;
      }
    }
    
    console.log('Saving valid policy:', JSON.stringify(policy, null, 2));
    try {
      if (editingIndex !== null) {
        policies.update(editingIndex, policy);
      } else {
        policies.add(policy);
      }
      closeModal();
    } catch (error) {
      console.error('Error saving policy:', error);
      alert('Error saving policy: ' + error.message);
    }
  }
  
  function deletePolicy(index) {
    if (confirm('Are you sure you want to delete this policy?')) {
      policies.delete(index);
    }
  }
  
  function getPolicyDescription(policy) {
    if (!policy) return 'Invalid policy';
    
    if (policy.type === 'or') {
      const opt1 = policy.option1 || {};
      const opt2 = policy.option2 || {};
      return `${opt1.frequency || 0} per ${opt1.period || 'quarter'} OR ${opt2.frequency || 0} per ${opt2.period || 'year'}`;
    } else if (policy.type === 'range') {
      return `${policy.minFrequency || 0}-${policy.maxFrequency || 0} per ${policy.period || 'quarter'}`;
    } else {
      return `${policy.frequency || 0} per ${policy.period || 'quarter'}`;
    }
  }
</script>

<h2>Manage Policies</h2>

<div class="policies-list">
  {#if $policies.length === 0}
    <p>No policies configured. Click "Add Policy" to create one.</p>
  {:else}
    {#each $policies as policy, index}
      <div class="policy-item">
        <div class="policy-info">
          <h4>{policy.name}</h4>
          <p>{getPolicyDescription(policy)}</p>
        </div>
        <div class="policy-actions">
          <button class="btn-secondary" on:click={() => openModal(index)}>Edit</button>
          <button class="btn-danger" on:click={() => deletePolicy(index)}>Delete</button>
        </div>
      </div>
    {/each}
  {/if}
</div>

<button class="btn-primary" on:click={() => openModal()}>+ Add Policy</button>

{#if showModal}
  <PolicyModal
    policy={editingIndex !== null ? $policies[editingIndex] : null}
    on:close={closeModal}
    on:save={handleSave}
  />
{/if}

<style>
  h2 {
    color: #333;
    margin-bottom: 20px;
  }

  .policies-list {
    margin-bottom: 20px;
  }

  .policy-item {
    background: #f8f9fa;
    padding: 15px;
    border-radius: 8px;
    margin-bottom: 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .policy-info h4 {
    color: #333;
    margin-bottom: 5px;
  }

  .policy-info p {
    color: #666;
    font-size: 0.9em;
  }

  .policy-actions {
    display: flex;
    gap: 10px;
  }
</style>
