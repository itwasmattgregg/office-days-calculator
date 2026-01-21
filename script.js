// ==================== DATA MANAGEMENT ====================
const Storage = {
    save: function(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (e) {
            console.error('Error saving to localStorage:', e);
            return false;
        }
    },
    
    load: function(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (e) {
            console.error('Error loading from localStorage:', e);
            return defaultValue;
        }
    },
    
    clear: function(key) {
        localStorage.removeItem(key);
    }
};

// ==================== STATE MANAGEMENT ====================
const AppState = {
    policies: Storage.load('officeDays_policies', []),
    calendar: Storage.load('officeDays_calendar', {}), // { '2024-01-15': 'office', '2024-01-20': 'vacation', ... }
    settings: Storage.load('officeDays_settings', {
        excludeWeekends: true,
        excludeHolidays: true,
        periodType: 'calendar',
        rollingDays: 90
    }),
    suggestedSchedule: [], // Store suggested dates for export
    
    savePolicies: function() {
        Storage.save('officeDays_policies', this.policies);
    },
    
    saveCalendar: function() {
        Storage.save('officeDays_calendar', this.calendar);
    },
    
    saveSettings: function() {
        Storage.save('officeDays_settings', this.settings);
    }
};

// ==================== DATE UTILITIES ====================
const DateUtils = {
    formatDate: function(date) {
        return date.toISOString().split('T')[0];
    },
    
    parseDate: function(dateStr) {
        return new Date(dateStr + 'T00:00:00');
    },
    
    isWeekend: function(date) {
        const day = date.getDay();
        return day === 0 || day === 6;
    },
    
    getWorkingDays: function(startDate, endDate, excludeWeekends = true, excludeHolidays = true) {
        let count = 0;
        const current = new Date(startDate);
        const end = new Date(endDate);
        
        while (current <= end) {
            let skip = false;
            
            if (excludeWeekends && this.isWeekend(current)) {
                skip = true;
            }
            
            if (excludeHolidays) {
                const dateStr = this.formatDate(current);
                if (AppState.calendar[dateStr] === 'holiday') {
                    skip = true;
                }
            }
            
            if (!skip) count++;
            current.setDate(current.getDate() + 1);
        }
        
        return count;
    },
    
    getDaysInPeriod: function(period) {
        const now = new Date();
        switch(period) {
            case 'week': return 7;
            case 'month': return 30;
            case 'quarter': return 91;
            case 'year': return 365;
            default: return 30;
        }
    },
    
    getPeriodDates: function(period, date = new Date()) {
        const start = new Date(date);
        const end = new Date(date);
        
        switch(period) {
            case 'week':
                start.setDate(date.getDate() - date.getDay());
                end.setDate(start.getDate() + 6);
                break;
            case 'month':
                start.setDate(1);
                end.setMonth(date.getMonth() + 1);
                end.setDate(0);
                break;
            case 'quarter':
                const quarter = Math.floor(date.getMonth() / 3);
                start.setMonth(quarter * 3);
                start.setDate(1);
                end.setMonth((quarter + 1) * 3);
                end.setDate(0);
                break;
            case 'year':
                start.setMonth(0);
                start.setDate(1);
                end.setMonth(11);
                end.setDate(31);
                break;
        }
        
        return { start, end };
    }
};

// ==================== POLICY CALCULATIONS ====================
const PolicyCalculator = {
    calculateRequired: function(policy, period = null) {
        const type = policy.type || 'simple';
        
        switch(type) {
            case 'simple':
            case 'min':
                return this.calculateSimple(policy, period);
            case 'max':
                return this.calculateMax(policy, period);
            case 'range':
                return this.calculateRange(policy, period);
            case 'or':
                return this.calculateOr(policy, period);
            default:
                return 0;
        }
    },
    
    calculateSimple: function(policy, period = null) {
        const freq = policy.frequency || 2;
        const policyPeriod = policy.period || 'quarter';
        const targetPeriod = period || policyPeriod;
        
        if (targetPeriod === policyPeriod) {
            return freq;
        }
        
        const conversions = {
            week: { month: 4.33, quarter: 13, year: 52 },
            month: { week: 0.23, quarter: 3, year: 12 },
            quarter: { week: 0.077, month: 0.33, year: 4 },
            year: { week: 0.019, month: 0.083, quarter: 0.25 }
        };
        
        if (conversions[policyPeriod] && conversions[policyPeriod][targetPeriod]) {
            return Math.ceil(freq * conversions[policyPeriod][targetPeriod]);
        }
        
        return freq;
    },
    
    calculateMax: function(policy, period = null) {
        return this.calculateSimple(policy, period);
    },
    
    calculateRange: function(policy, period = null) {
        const min = policy.minFrequency || policy.frequency || 2;
        const max = policy.maxFrequency || policy.frequency || 2;
        const avg = (min + max) / 2;
        const policyPeriod = policy.period || 'quarter';
        const targetPeriod = period || policyPeriod;
        
        if (targetPeriod === policyPeriod) {
            return Math.ceil(avg);
        }
        
        // Use simple calculation for average
        const tempPolicy = { ...policy, frequency: avg };
        return this.calculateSimple(tempPolicy, targetPeriod);
    },
    
    calculateOr: function(policy, period = null) {
        // For OR policies, take the minimum requirement
        const option1 = policy.option1 || {};
        const option2 = policy.option2 || {};
        
        const req1 = this.calculateSimple({ frequency: option1.frequency || 2, period: option1.period || 'quarter' }, period);
        const req2 = this.calculateSimple({ frequency: option2.frequency || 2, period: option2.period || 'quarter' }, period);
        
        return Math.min(req1, req2);
    }
};

// ==================== PROGRESS TRACKING ====================
const ProgressTracker = {
    getOfficeDaysInPeriod: function(startDate, endDate) {
        let count = 0;
        const start = DateUtils.parseDate(DateUtils.formatDate(startDate));
        const end = DateUtils.parseDate(DateUtils.formatDate(endDate));
        const current = new Date(start);
        
        while (current <= end) {
            const dateStr = DateUtils.formatDate(current);
            if (AppState.calendar[dateStr] === 'office') {
                count++;
            }
            current.setDate(current.getDate() + 1);
        }
        
        return count;
    },
    
    getProgressForPolicy: function(policy, period = null) {
        const policyPeriod = period || policy.period || 'quarter';
        const { start, end } = DateUtils.getPeriodDates(policyPeriod);
        
        const required = PolicyCalculator.calculateRequired(policy, policyPeriod);
        const completed = this.getOfficeDaysInPeriod(start, end);
        const remaining = Math.max(0, required - completed);
        const percentage = required > 0 ? Math.min(100, (completed / required) * 100) : 100;
        
        return {
            required,
            completed,
            remaining,
            percentage,
            period: policyPeriod
        };
    }
};

// ==================== UI INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', function() {
    initializeTabs();
    initializeDashboard();
    initializePolicies();
    initializeCalendar();
    initializePlanning();
    initializeSettings();
});

function initializeTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.dataset.tab;
            
            tabButtons.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(tabId).classList.add('active');
            
            if (tabId === 'calendar') {
                renderCalendar();
            } else if (tabId === 'dashboard') {
                updateDashboard();
            }
        });
    });
}

function initializeDashboard() {
    updateDashboard();
}

function updateDashboard() {
    const overview = document.getElementById('progressOverview');
    const catchUpAlert = document.getElementById('catchUpAlert');
    const quickStats = document.getElementById('quickStats');
    
    if (AppState.policies.length === 0) {
        overview.innerHTML = '<p>No policies configured. Go to the Policies tab to add one.</p>';
        return;
    }
    
    let html = '';
    let totalRequired = 0;
    let totalCompleted = 0;
    let anyBehind = false;
    
    AppState.policies.forEach((policy, index) => {
        const progress = ProgressTracker.getProgressForPolicy(policy);
        totalRequired += progress.required;
        totalCompleted += progress.completed;
        
        if (progress.remaining > 0) {
            anyBehind = true;
        }
        
        html += `
            <div class="progress-card">
                <h3>${policy.name || 'Policy ' + (index + 1)}</h3>
                <div class="progress-info">Required: ${progress.required} | Completed: ${progress.completed} | Remaining: ${progress.remaining}</div>
                <div class="progress-bar-container">
                    <div class="progress-bar" style="width: ${progress.percentage}%">${Math.round(progress.percentage)}%</div>
                </div>
            </div>
        `;
    });
    
    overview.innerHTML = html;
    
    // Catch-up alert
    if (anyBehind) {
        const totalRemaining = totalRequired - totalCompleted;
        catchUpAlert.style.display = 'block';
        catchUpAlert.innerHTML = `
            <strong>⚠️ You're behind schedule!</strong><br>
            You need to work ${totalRemaining} more day(s) in the office to meet all policy requirements.
            <br><button class="btn-primary" onclick="document.querySelector('[data-tab=planning]').click(); calculateCatchUp();" style="margin-top: 10px;">Calculate Catch-Up Plan</button>
        `;
    } else {
        catchUpAlert.style.display = 'none';
    }
    
    // Quick stats
    const totalRemaining = Math.max(0, totalRequired - totalCompleted);
    quickStats.innerHTML = `
        <div class="stat-card">
            <div class="stat-value">${totalRequired}</div>
            <div class="stat-label">Total Required</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${totalCompleted}</div>
            <div class="stat-label">Days Completed</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${totalRemaining}</div>
            <div class="stat-label">Days Remaining</div>
        </div>
    `;
}

// ==================== POLICIES MANAGEMENT ====================
let editingPolicyIndex = null;

function initializePolicies() {
    renderPolicies();
    
    document.getElementById('addPolicyBtn').addEventListener('click', () => {
        editingPolicyIndex = null;
        document.getElementById('modalTitle').textContent = 'Add New Policy';
        document.getElementById('policyForm').reset();
        document.getElementById('policyModal').style.display = 'block';
        updatePolicyConfig();
    });
    
    document.getElementById('policyType').addEventListener('change', updatePolicyConfig);
    
    document.getElementById('policyForm').addEventListener('submit', (e) => {
        e.preventDefault();
        savePolicy();
    });
    
    document.querySelector('.close-modal').addEventListener('click', () => {
        document.getElementById('policyModal').style.display = 'none';
    });
    
    window.addEventListener('click', (e) => {
        const modal = document.getElementById('policyModal');
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
}

function updatePolicyConfig() {
    const type = document.getElementById('policyType').value;
    const config = document.getElementById('policyConfig');
    
    if (type === 'or') {
        config.innerHTML = `
            <label>Option 1 - Frequency:</label>
            <input type="number" id="option1Freq" min="1" value="2">
            <label>Option 1 - Period:</label>
            <select id="option1Period">
                <option value="week">per Week</option>
                <option value="month">per Month</option>
                <option value="quarter" selected>per Quarter</option>
                <option value="year">per Year</option>
            </select>
            <label>OR</label>
            <label>Option 2 - Frequency:</label>
            <input type="number" id="option2Freq" min="1" value="2">
            <label>Option 2 - Period:</label>
            <select id="option2Period">
                <option value="week">per Week</option>
                <option value="month">per Month</option>
                <option value="quarter">per Quarter</option>
                <option value="year" selected>per Year</option>
            </select>
        `;
    } else if (type === 'range') {
        config.innerHTML = `
            <label>Minimum Frequency:</label>
            <input type="number" id="minFrequency" min="1" value="2">
            <label>Maximum Frequency:</label>
            <input type="number" id="maxFrequency" min="1" value="5">
            <label>Time Period:</label>
            <select id="policyPeriod">
                <option value="week">per Week</option>
                <option value="month">per Month</option>
                <option value="quarter" selected>per Quarter</option>
                <option value="year">per Year</option>
            </select>
        `;
    } else {
        config.innerHTML = `
            <label>Frequency:</label>
            <input type="number" id="policyFrequency" min="1" value="2">
            <label>Time Period:</label>
            <select id="policyPeriod">
                <option value="week">per Week</option>
                <option value="month">per Month</option>
                <option value="quarter" selected>per Quarter</option>
                <option value="year">per Year</option>
            </select>
        `;
    }
}

function savePolicy() {
    const name = document.getElementById('policyName').value;
    const type = document.getElementById('policyType').value;
    
    let policy = { name, type };
    
    if (type === 'or') {
        policy.option1 = {
            frequency: parseInt(document.getElementById('option1Freq').value),
            period: document.getElementById('option1Period').value
        };
        policy.option2 = {
            frequency: parseInt(document.getElementById('option2Freq').value),
            period: document.getElementById('option2Period').value
        };
    } else if (type === 'range') {
        policy.minFrequency = parseInt(document.getElementById('minFrequency').value);
        policy.maxFrequency = parseInt(document.getElementById('maxFrequency').value);
        policy.period = document.getElementById('policyPeriod').value;
    } else {
        policy.frequency = parseInt(document.getElementById('policyFrequency').value);
        policy.period = document.getElementById('policyPeriod').value;
    }
    
    if (editingPolicyIndex !== null) {
        AppState.policies[editingPolicyIndex] = policy;
    } else {
        AppState.policies.push(policy);
    }
    
    AppState.savePolicies();
    renderPolicies();
    document.getElementById('policyModal').style.display = 'none';
    updateDashboard();
}

function renderPolicies() {
    const list = document.getElementById('policiesList');
    
    if (AppState.policies.length === 0) {
        list.innerHTML = '<p>No policies configured. Click "Add Policy" to create one.</p>';
        return;
    }
    
    list.innerHTML = AppState.policies.map((policy, index) => {
        let description = '';
        if (policy.type === 'or') {
            description = `${policy.option1.frequency} per ${policy.option1.period} OR ${policy.option2.frequency} per ${policy.option2.period}`;
        } else if (policy.type === 'range') {
            description = `${policy.minFrequency}-${policy.maxFrequency} per ${policy.period}`;
        } else {
            description = `${policy.frequency} per ${policy.period}`;
        }
        
        return `
            <div class="policy-item">
                <div class="policy-info">
                    <h4>${policy.name}</h4>
                    <p>${description}</p>
                </div>
                <div class="policy-actions">
                    <button class="btn-secondary" onclick="editPolicy(${index})">Edit</button>
                    <button class="btn-danger" onclick="deletePolicy(${index})">Delete</button>
                </div>
            </div>
        `;
    }).join('');
}

function editPolicy(index) {
    editingPolicyIndex = index;
    const policy = AppState.policies[index];
    
    document.getElementById('modalTitle').textContent = 'Edit Policy';
    document.getElementById('policyName').value = policy.name;
    document.getElementById('policyType').value = policy.type;
    updatePolicyConfig();
    
    // Set values based on policy type
    setTimeout(() => {
        if (policy.type === 'or') {
            document.getElementById('option1Freq').value = policy.option1.frequency;
            document.getElementById('option1Period').value = policy.option1.period;
            document.getElementById('option2Freq').value = policy.option2.frequency;
            document.getElementById('option2Period').value = policy.option2.period;
        } else if (policy.type === 'range') {
            document.getElementById('minFrequency').value = policy.minFrequency;
            document.getElementById('maxFrequency').value = policy.maxFrequency;
            document.getElementById('policyPeriod').value = policy.period;
        } else {
            document.getElementById('policyFrequency').value = policy.frequency;
            document.getElementById('policyPeriod').value = policy.period;
        }
    }, 10);
    
    document.getElementById('policyModal').style.display = 'block';
}

function deletePolicy(index) {
    if (confirm('Are you sure you want to delete this policy?')) {
        AppState.policies.splice(index, 1);
        AppState.savePolicies();
        renderPolicies();
        updateDashboard();
    }
}

// ==================== CALENDAR ====================
let currentCalendarDate = new Date();

function initializeCalendar() {
    document.getElementById('prevMonth').addEventListener('click', () => {
        currentCalendarDate.setMonth(currentCalendarDate.getMonth() - 1);
        renderCalendar();
    });
    
    document.getElementById('nextMonth').addEventListener('click', () => {
        currentCalendarDate.setMonth(currentCalendarDate.getMonth() + 1);
        renderCalendar();
    });
}

function renderCalendar() {
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    
    document.getElementById('currentMonthYear').textContent = 
        new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - startDate.getDay());
    
    const grid = document.getElementById('calendarGrid');
    grid.innerHTML = '';
    
    // Day headers
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    dayNames.forEach(day => {
        const header = document.createElement('div');
        header.style.fontWeight = 'bold';
        header.style.textAlign = 'center';
        header.style.padding = '10px';
        header.textContent = day;
        grid.appendChild(header);
    });
    
    // Calendar days
    const current = new Date(startDate);
    for (let i = 0; i < 42; i++) {
        const day = document.createElement('div');
        day.className = 'calendar-day';
        
        const dateStr = DateUtils.formatDate(current);
        const dayNum = current.getDate();
        const isOtherMonth = current.getMonth() !== month;
        
        if (isOtherMonth) {
            day.classList.add('other-month');
        }
        
        const status = AppState.calendar[dateStr];
        if (status) {
            day.classList.add(status);
        }
        
        day.innerHTML = `
            <div class="calendar-day-number">${dayNum}</div>
            <div class="calendar-day-name">${status || ''}</div>
        `;
        
        day.addEventListener('click', () => {
            toggleDayStatus(dateStr, day);
        });
        
        grid.appendChild(day);
        current.setDate(current.getDate() + 1);
    }
}

function toggleDayStatus(dateStr, dayElement) {
    const statuses = [null, 'office', 'vacation', 'holiday'];
    const currentStatus = AppState.calendar[dateStr];
    const currentIndex = statuses.indexOf(currentStatus);
    const nextIndex = (currentIndex + 1) % statuses.length;
    const nextStatus = statuses[nextIndex];
    
    if (nextStatus) {
        AppState.calendar[dateStr] = nextStatus;
        dayElement.classList.add(nextStatus);
        dayElement.classList.remove('office', 'vacation', 'holiday');
    } else {
        delete AppState.calendar[dateStr];
        dayElement.classList.remove('office', 'vacation', 'holiday');
    }
    
    dayElement.querySelector('.calendar-day-name').textContent = nextStatus || '';
    AppState.saveCalendar();
    updateDashboard();
}

// ==================== PLANNING ====================
function initializePlanning() {
    document.getElementById('calculateCatchUpBtn').addEventListener('click', calculateCatchUp);
    document.getElementById('generateScheduleBtn').addEventListener('click', generateSuggestedSchedule);
    document.getElementById('schedulePeriod').addEventListener('change', (e) => {
        document.getElementById('customDateRange').style.display = 
            e.target.value === 'custom' ? 'block' : 'none';
    });
}

function calculateCatchUp() {
    if (AppState.policies.length === 0) {
        document.getElementById('catchUpResults').innerHTML = 
            '<p>Please add policies first.</p>';
        return;
    }
    
    let totalNeeded = 0;
    let details = '<h4>Catch-Up Analysis:</h4><ul>';
    
    AppState.policies.forEach((policy, index) => {
        const progress = ProgressTracker.getProgressForPolicy(policy);
        if (progress.remaining > 0) {
            totalNeeded += progress.remaining;
            details += `<li><strong>${policy.name}</strong>: Need ${progress.remaining} more day(s) for this ${progress.period}</li>`;
        }
    });
    
    details += '</ul>';
    
    if (totalNeeded === 0) {
        details += '<p><strong>✅ You're on track! No catch-up needed.</strong></p>';
    } else {
        details += `<p><strong>Total catch-up needed: ${totalNeeded} day(s)</strong></p>`;
        details += `<p>Suggested: Spread these days across the remaining weeks in the current period.</p>`;
    }
    
    document.getElementById('catchUpResults').innerHTML = details;
}

function generateSuggestedSchedule() {
    if (AppState.policies.length === 0) {
        document.getElementById('suggestedSchedule').innerHTML = 
            '<p>Please add policies first.</p>';
        return;
    }
    
    const period = document.getElementById('schedulePeriod').value;
    let startDate, endDate;
    
    if (period === 'custom') {
        const startStr = document.getElementById('scheduleStartDate').value;
        const endStr = document.getElementById('scheduleEndDate').value;
        if (!startStr || !endStr) {
            alert('Please select start and end dates');
            return;
        }
        startDate = new Date(startStr + 'T00:00:00');
        endDate = new Date(endStr + 'T00:00:00');
    } else {
        const dates = DateUtils.getPeriodDates(period);
        startDate = dates.start;
        endDate = dates.end;
    }
    
    // Calculate total required days across all policies
    let totalRequired = 0;
    AppState.policies.forEach(policy => {
        const required = PolicyCalculator.calculateRequired(policy, period);
        totalRequired += required;
    });
    
    // Get already scheduled days
    let alreadyScheduled = 0;
    const current = new Date(startDate);
    while (current <= endDate) {
        const dateStr = DateUtils.formatDate(current);
        if (AppState.calendar[dateStr] === 'office') {
            alreadyScheduled++;
        }
        current.setDate(current.getDate() + 1);
    }
    
    const remaining = Math.max(0, totalRequired - alreadyScheduled);
    const workingDays = DateUtils.getWorkingDays(startDate, endDate, 
        AppState.settings.excludeWeekends, AppState.settings.excludeHolidays);
    
    // Generate suggested schedule
    let html = `<h4>Suggested Schedule</h4>`;
    html += `<p>Total required: ${totalRequired} days | Already scheduled: ${alreadyScheduled} | Remaining: ${remaining}</p>`;
    
    if (remaining === 0) {
        html += '<p>✅ You have enough days scheduled!</p>';
    } else {
        html += `<p>Suggested: Schedule ${remaining} more office day(s) over the next ${workingDays} working days.</p>`;
        
        // Suggest specific days (prefer weekdays, spread evenly)
        const suggestions = [];
        const current = new Date(startDate);
        let scheduled = 0;
        
        while (current <= endDate && scheduled < remaining) {
            const dateStr = DateUtils.formatDate(current);
            const isWeekend = DateUtils.isWeekend(current);
            const isHoliday = AppState.calendar[dateStr] === 'holiday';
            const isVacation = AppState.calendar[dateStr] === 'vacation';
            const isAlreadyOffice = AppState.calendar[dateStr] === 'office';
            
            if (!isAlreadyOffice && !isVacation && 
                (!isWeekend || !AppState.settings.excludeWeekends) &&
                (!isHoliday || !AppState.settings.excludeHolidays)) {
                
                // Spread evenly - calculate if we should suggest this day
                const daysFromStart = Math.floor((current - startDate) / (1000 * 60 * 60 * 24));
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
        
        if (suggestions.length > 0) {
            // Store suggestions for export
            AppState.suggestedSchedule = suggestions;
            
            html += '<h5>Recommended Dates:</h5><ul>';
            suggestions.forEach(sug => {
                const dateFormatted = sug.date.toLocaleDateString('en-US', { 
                    weekday: 'short', month: 'short', day: 'numeric' 
                });
                html += `<li class="schedule-item">${dateFormatted} - Suggested office day</li>`;
            });
            html += '</ul>';
            
            // Add export button
            html += `<button class="btn-primary" id="exportToCalendarBtn" style="margin-top: 15px;">
                📅 Export to Google Calendar
            </button>`;
        } else {
            AppState.suggestedSchedule = [];
        }
    }
    
    document.getElementById('suggestedSchedule').innerHTML = html;
    
    // Add event listener for export button if it exists
    const exportBtn = document.getElementById('exportToCalendarBtn');
    if (exportBtn) {
        exportBtn.addEventListener('click', exportToGoogleCalendar);
    }
}

// ==================== GOOGLE CALENDAR EXPORT ====================
function exportToGoogleCalendar() {
    if (AppState.suggestedSchedule.length === 0) {
        alert('No suggested schedule to export. Please generate a schedule first.');
        return;
    }
    
    // Generate ICS file content
    const icsContent = generateICSFile(AppState.suggestedSchedule);
    
    // Create download link
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `office-schedule-${DateUtils.formatDate(new Date())}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    // Show instructions
    setTimeout(() => {
        const instructions = `
📅 Calendar file downloaded!

To add to Google Calendar:
1. Open Google Calendar (calendar.google.com)
2. Click the gear icon ⚙️ → Settings
3. In the left sidebar, click "Import & export"
4. Click "Select file from your computer"
5. Choose the downloaded .ics file
6. Select which calendar to import to
7. Click "Import"

Or you can simply double-click the .ics file and it should open in your default calendar app!
        `;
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
        // Use all-day event format (DATE value type, no time)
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
        ics += `TRIGGER:-P1D\r\n`; // Reminder 1 day before
        ics += `ACTION:DISPLAY\r\n`;
        ics += `DESCRIPTION:Reminder: Office day tomorrow\r\n`;
        ics += `END:VALARM\r\n`;
        ics += `END:VEVENT\r\n`;
    });
    
    ics += `END:VCALENDAR\r\n`;
    
    return ics;
}

function formatICSDate(date) {
    // Format date as YYYYMMDD for all-day events
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    return `${year}${month}${day}`;
}

function formatICSDateTime(date) {
    // Format date-time as YYYYMMDDTHHMMSSZ in UTC for timestamps
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    const hours = String(date.getUTCHours()).padStart(2, '0');
    const minutes = String(date.getUTCMinutes()).padStart(2, '0');
    const seconds = String(date.getUTCSeconds()).padStart(2, '0');
    
    return `${year}${month}${day}T${hours}${minutes}${seconds}Z`;
}

// ==================== SETTINGS ====================
function initializeSettings() {
    // Period type
    document.getElementById('rollingPeriod').checked = AppState.settings.periodType === 'rolling';
    document.getElementById('calendarPeriod').checked = AppState.settings.periodType === 'calendar';
    document.getElementById('rollingDays').value = AppState.settings.rollingDays || 90;
    
    document.querySelectorAll('input[name="periodType"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            AppState.settings.periodType = e.target.value;
            document.getElementById('rollingConfig').style.display = 
                e.target.value === 'rolling' ? 'block' : 'none';
            AppState.saveSettings();
        });
    });
    
    document.getElementById('rollingDays').addEventListener('change', (e) => {
        AppState.settings.rollingDays = parseInt(e.target.value);
        AppState.saveSettings();
    });
    
    // Working days
    document.getElementById('excludeWeekends').checked = AppState.settings.excludeWeekends;
    document.getElementById('excludeHolidays').checked = AppState.settings.excludeHolidays;
    
    document.getElementById('excludeWeekends').addEventListener('change', (e) => {
        AppState.settings.excludeWeekends = e.target.checked;
        AppState.saveSettings();
        updateDashboard();
    });
    
    document.getElementById('excludeHolidays').addEventListener('change', (e) => {
        AppState.settings.excludeHolidays = e.target.checked;
        AppState.saveSettings();
        updateDashboard();
    });
    
    // Data management
    document.getElementById('exportDataBtn').addEventListener('click', exportData);
    document.getElementById('importDataBtn').addEventListener('click', () => {
        document.getElementById('importFile').click();
    });
    document.getElementById('importFile').addEventListener('change', importData);
    document.getElementById('clearDataBtn').addEventListener('click', clearAllData);
}

function exportData() {
    const data = {
        policies: AppState.policies,
        calendar: AppState.calendar,
        settings: AppState.settings,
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

function importData(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(event) {
        try {
            const data = JSON.parse(event.target.result);
            if (confirm('This will replace all your current data. Continue?')) {
                AppState.policies = data.policies || [];
                AppState.calendar = data.calendar || {};
                AppState.settings = { ...AppState.settings, ...(data.settings || {}) };
                
                AppState.savePolicies();
                AppState.saveCalendar();
                AppState.saveSettings();
                
                renderPolicies();
                renderCalendar();
                updateDashboard();
                initializeSettings();
                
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
        AppState.policies = [];
        AppState.calendar = {};
        AppState.settings = {
            excludeWeekends: true,
            excludeHolidays: true,
            periodType: 'calendar',
            rollingDays: 90
        };
        
        renderPolicies();
        renderCalendar();
        updateDashboard();
        initializeSettings();
        
        alert('All data cleared!');
    }
}
