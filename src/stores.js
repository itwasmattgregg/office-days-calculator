import { writable, derived } from 'svelte/store';

// Storage utilities
const storage = {
  save: (key, data) => {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
      } catch (e) {
        console.error('Error saving to localStorage:', e);
        return false;
      }
    }
    return false;
  },
  
  load: (key, defaultValue = null) => {
    if (typeof localStorage !== 'undefined') {
      try {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : defaultValue;
      } catch (e) {
        console.error('Error loading from localStorage:', e);
        return defaultValue;
      }
    }
    return defaultValue;
  }
};

// Policies store
function createPoliciesStore() {
  const { subscribe, set, update } = writable(storage.load('officeDays_policies', []));
  
  return {
    subscribe,
    add: (policy) => update(policies => {
      const newPolicies = [...policies, policy];
      storage.save('officeDays_policies', newPolicies);
      return newPolicies;
    }),
    update: (index, policy) => update(policies => {
      const newPolicies = [...policies];
      newPolicies[index] = policy;
      storage.save('officeDays_policies', newPolicies);
      return newPolicies;
    }),
    delete: (index) => update(policies => {
      const newPolicies = policies.filter((_, i) => i !== index);
      storage.save('officeDays_policies', newPolicies);
      return newPolicies;
    }),
    clear: () => {
      set([]);
      storage.save('officeDays_policies', []);
    }
  };
}

// Calendar store
function createCalendarStore() {
  const { subscribe, set, update } = writable(storage.load('officeDays_calendar', {}));
  
  return {
    subscribe,
    setDay: (dateStr, status) => update(calendar => {
      const newCalendar = { ...calendar };
      if (status) {
        newCalendar[dateStr] = status;
      } else {
        delete newCalendar[dateStr];
      }
      storage.save('officeDays_calendar', newCalendar);
      return newCalendar;
    }),
    clear: () => {
      set({});
      storage.save('officeDays_calendar', {});
    }
  };
}

// Settings store
function createSettingsStore() {
  const defaultSettings = {
    excludeWeekends: true,
    excludeHolidays: true,
    periodType: 'calendar',
    rollingDays: 90
  };
  
  const { subscribe, set, update } = writable(storage.load('officeDays_settings', defaultSettings));
  
  return {
    subscribe,
    update: (settings) => {
      const newSettings = { ...settings };
      set(newSettings);
      storage.save('officeDays_settings', newSettings);
    },
    clear: () => {
      set(defaultSettings);
      storage.save('officeDays_settings', defaultSettings);
    }
  };
}

// Suggested schedule store
function createSuggestedScheduleStore() {
  const { subscribe, set } = writable([]);
  
  return {
    subscribe,
    set: (schedule) => set(schedule)
  };
}

export const policies = createPoliciesStore();
export const calendar = createCalendarStore();
export const settings = createSettingsStore();
export const suggestedSchedule = createSuggestedScheduleStore();
