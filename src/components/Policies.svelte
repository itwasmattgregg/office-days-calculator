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
  
  function handleSave(policy) {
    if (editingIndex !== null) {
      policies.update(editingIndex, policy);
    } else {
      policies.add(policy);
    }
    closeModal();
  }
  
  function deletePolicy(index) {
    if (confirm('Are you sure you want to delete this policy?')) {
      policies.delete(index);
    }
  }
  
  function getPolicyDescription(policy) {
    if (policy.type === 'or') {
      return `${policy.option1.frequency} per ${policy.option1.period} OR ${policy.option2.frequency} per ${policy.option2.period}`;
    } else if (policy.type === 'range') {
      return `${policy.minFrequency}-${policy.maxFrequency} per ${policy.period}`;
    } else {
      return `${policy.frequency} per ${policy.period}`;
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
