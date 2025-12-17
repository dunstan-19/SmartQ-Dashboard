        // State Management
        let currentDeptKey = null;
        let currentDeptDisplay = null;
        let adminSession = null;
        let currentQueue = [];
        let allQueueUsers = [];
        let peakHoursData = [];
        let queueStatus = true;
        let queueListeners = [];
        let departmentStats = { servedToday: 0, removedToday: 0 };
        let peakHoursChart = null;

        // DOM Elements
        const loginScreen = document.getElementById('loginScreen');
        const dashboard = document.getElementById('dashboard');
        const loginBtn = document.getElementById('loginBtn');
        const deptInput = document.getElementById('deptInput');
        const pwdInput = document.getElementById('pwdInput');
        const queueTableBody = document.getElementById('queueTableBody');
        const deptTitle = document.getElementById('deptTitle');
        const deptSubtitle = document.getElementById('deptSubtitle');
        const kpiCount = document.getElementById('kpiCount');
        const kpiPriority = document.getElementById('kpiPriority');
        const kpiSteppedAway = document.getElementById('kpiSteppedAway');
        const nextUser = document.getElementById('nextUser');
        const refreshBtn = document.getElementById('refreshBtn');
        const downloadPdf = document.getElementById('downloadPdf');
        const clearStatsBtn = document.getElementById('clearStatsBtn');
        const clearAllBtn = document.getElementById('clearAllBtn');
        const closeQueueBtn = document.getElementById('closeQueueBtn');
        const openQueueBtn = document.getElementById('openQueueBtn');
        const queueStatusBadge = document.getElementById('queueStatusBadge');
        const navAvatar = document.getElementById('navAvatar');
        const navAdminName = document.getElementById('navAdminName');
        const searchInput = document.getElementById('searchInput');
        const queueCountBadge = document.getElementById('queueCountBadge');
        const queueSubtitle = document.getElementById('queueSubtitle');
        const emergencyCount = document.getElementById('emergencyCount');
        const normalCount = document.getElementById('normalCount');
        const priorityRate = document.getElementById('priorityRate');
        const priorityCountBadge = document.getElementById('priorityCountBadge');
        const steppedAwayCountBadge = document.getElementById('steppedAwayCountBadge');
        const statsServedToday = document.getElementById('statsServedToday');
        const statsRemovedToday = document.getElementById('statsRemovedToday');
        const currentHourJoins = document.getElementById('currentHourJoins');
        const peakHourToday = document.getElementById('peakHourToday');
        const peakHourCount = document.getElementById('peakHourCount');
        const totalTodayJoins = document.getElementById('totalTodayJoins');
        const hourlyJoinRate = document.getElementById('hourlyJoinRate');
        const joinRateTimeframe = document.getElementById('joinRateTimeframe');

        // Profile Elements
        const profileAvatar = document.getElementById('profileAvatar');
        const profileName = document.getElementById('profileName');
        const profileRole = document.getElementById('profileRole');
        const profileAdminId = document.getElementById('profileAdminId');
        const profileLastLogin = document.getElementById('profileLastLogin');
        const profileFullName = document.getElementById('profileFullName');
        const profileEmail = document.getElementById('profileEmail');
        const profileDepartment = document.getElementById('profileDepartment');
        const profilePhone = document.getElementById('profilePhone');
        const profileBio = document.getElementById('profileBio');

        // Peak Hours Elements
        const peakHoursQuickView = document.getElementById('peakHoursQuickView');
        const dateRangeSelect = document.getElementById('dateRangeSelect');
        const customDateRange = document.getElementById('customDateRange');
        const fromDate = document.getElementById('fromDate');
        const toDate = document.getElementById('toDate');
        const topPeakHoursList = document.getElementById('topPeakHoursList');
        const weeklyPattern = document.getElementById('weeklyPattern');
        const joinTypeDistribution = document.getElementById('joinTypeDistribution');
        const peakHoursTableBody = document.getElementById('peakHoursTableBody');

        // Set default dates
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        fromDate.value = yesterday.toISOString().split('T')[0];
        toDate.value = today.toISOString().split('T')[0];

        // Event Listeners
        loginBtn.addEventListener('click', loginAsAdmin);
        refreshBtn.addEventListener('click', refreshQueue);
        downloadPdf.addEventListener('click', () => generatePDFReport());
        clearStatsBtn.addEventListener('click', clearStats);
        clearAllBtn.addEventListener('click', clearAllQueue);
        closeQueueBtn.addEventListener('click', closeQueue);
        openQueueBtn.addEventListener('click', openQueue);
        searchInput.addEventListener('input', searchUsers);
        dateRangeSelect.addEventListener('change', handleDateRangeChange);

        // Handle Enter key in login form
        deptInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                pwdInput.focus();
            }
        });

        pwdInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                loginAsAdmin();
            }
        });

        // Date Range Selector Handler
        function handleDateRangeChange() {
            const value = dateRangeSelect.value;
            if (value === 'custom') {
                customDateRange.style.display = 'block';
            } else {
                customDateRange.style.display = 'none';
                loadPeakHoursData(value);
            }
        }

        function applyCustomDateRange() {
            const from = fromDate.value;
            const to = toDate.value;

            if (!from || !to) {
                showAlert('Please select both from and to dates', 'warning');
                return;
            }

            if (new Date(from) > new Date(to)) {
                showAlert('From date cannot be after to date', 'warning');
                return;
            }

            loadPeakHoursData('custom', from, to);
        }

        // Login Function
        async function loginAsAdmin() {
            const deptName = deptInput.value.trim();
            const pwd = pwdInput.value.trim();

            if (!deptName || !pwd) {
                showAlert('Please enter department name and password', 'warning');
                return;
            }

            // Show loading state
            loginBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Logging in...';
            loginBtn.disabled = true;

            try {
                // Check DepartmentAdmins for matching credentials
                const snapshot = await db.ref('DepartmentAdmins').once('value');
                let foundAdmin = null;

                snapshot.forEach((child) => {
                    const adminData = child.val();
                    const adminKey = child.key;

                    // Check if department matches (exact name match without underscores)
                    if (adminData.department && adminData.department === deptName) {
                        // Verify password
                        if (adminData.password === pwd) {
                            foundAdmin = {
                                id: child.key,
                                ...adminData
                            };
                        }
                    }
                });

                if (foundAdmin) {
                    // Login successful
                    adminSession = foundAdmin;
                    currentDeptKey = foundAdmin.department; // Store exact department name
                    currentDeptDisplay = deptName;

                    // Hide login screen and show dashboard
                    loginScreen.style.display = 'none';
                    dashboard.style.display = 'block';

                    // Update UI immediately
                    updateAdminProfile();
                    updateDepartmentInfo();

                    // Setup all real-time listeners
                    setupRealtimeListeners();

                    // Initial load
                    loadQueue();
                    loadPeakHoursData('today');
                    loadQueueStatus();
                    loadDepartmentStats();

                    showAlert('Login successful!', 'success');
                } else {
                    showAlert('Invalid department name or password', 'danger');
                }
            } catch (error) {
                console.error('Login error:', error);
                showAlert('Error during login. Please try again.', 'danger');
            } finally {
                // Reset login button
                loginBtn.innerHTML = '<i class="bi bi-box-arrow-in-right me-2"></i>Login';
                loginBtn.disabled = false;
            }
        }

        // Setup all real-time listeners
        function setupRealtimeListeners() {
            if (!currentDeptKey) return;

            // Clear any existing listeners
            queueListeners.forEach(listener => listener());
            queueListeners = [];

            // Listener for queue changes - UPDATED TO USE Queue NODE (Queue -> Department -> Users)
            const queueListener = db.ref('Queue').child(currentDeptKey).on('value', () => {
                loadQueue();
            });
            queueListeners.push(() => db.ref('Queue').child(currentDeptKey).off('value', queueListener));

            // Listener for peak hours - UPDATED TO USE PeakHours NODE WITH DEPARTMENT -> PUSHID STRUCTURE
            const peakHoursListener = db.ref('PeakHours').child(currentDeptKey).on('value', (snapshot) => {
                const data = snapshot.val();
                if (data) {
                    // Convert object to array and filter out summary entries
                    const peakHoursArray = [];
                    for (const key in data) {
                        if (key !== 'summary' && data[key]) {
                            peakHoursArray.push({
                                id: key,
                                ...data[key]
                            });
                        }
                    }
                    peakHoursData = peakHoursArray;
                    updatePeakHoursDisplay();
                }
            });
            queueListeners.push(() => db.ref('PeakHours').child(currentDeptKey).off('value', peakHoursListener));

            // Listener for queue status
            const statusListener = db.ref('QueueStatus').child(currentDeptKey).on('value', (snapshot) => {
                queueStatus = snapshot.val();
                updateQueueStatusUI();
            });
            queueListeners.push(() => db.ref('QueueStatus').child(currentDeptKey).off('value', statusListener));

            // Listener for department stats
            const statsListener = db.ref('Queue').child(currentDeptKey).child('stats').on('value', (snapshot) => {
                departmentStats = snapshot.val() || { servedToday: 0, removedToday: 0 };
                updateStatsDisplay();
            });
            queueListeners.push(() => db.ref('Queue').child(currentDeptKey).child('stats').off('value', statsListener));
        }

        // Update department info in sidebar
        function updateDepartmentInfo() {
            if (!currentDeptKey) {
                deptTitle.textContent = 'Not Logged In';
                deptSubtitle.textContent = 'Please login to manage queue';
                return;
            }

            deptTitle.textContent = currentDeptDisplay;
            deptSubtitle.textContent = `Managing: ${currentDeptKey}`;
            queueSubtitle.textContent = `Managing ${currentDeptDisplay} queue`;

            // Update nav
            const initial = (adminSession?.name || 'A').charAt(0).toUpperCase();
            navAvatar.textContent = initial;
            navAdminName.textContent = adminSession?.name || 'Admin';
        }

        // Update Peak Hours Display in real-time
        function updatePeakHoursDisplay() {
            if (!peakHoursData || peakHoursData.length === 0) {
                updatePeakHoursQuickView([]);
                return;
            }

            // Get today's data
            const today = new Date().toISOString().split('T')[0];
            const todayData = peakHoursData.filter(item => item.date === today);

            // Update quick view
            updatePeakHoursQuickView(todayData);

            // Update dashboard stats
            updatePeakHoursStatistics(todayData);

            // If on peak hours dashboard, update the chart
            if (document.getElementById('peakHoursDashboard').style.display === 'block') {
                updatePeakHoursChart();
            }
        }

        // Update Peak Hours Quick View in sidebar
        function updatePeakHoursQuickView(todayData) {
            if (!todayData || todayData.length === 0) {
                peakHoursQuickView.innerHTML = `
                    <div class="text-center py-3">
                        <i class="bi bi-clock text-muted-bright display-6 mb-2"></i>
                        <p class="text-muted-bright mb-0">No data for today</p>
                        <small class="text-muted-bright">Joins will appear here</small>
                    </div>
                `;
                return;
            }

            // Group by hour
            const hourlyData = {};
            todayData.forEach(item => {
                const hour = item.hour || '00:00';
                if (!hourlyData[hour]) {
                    hourlyData[hour] = {
                        count: 0,
                        normal: 0,
                        priority: 0
                    };
                }
                hourlyData[hour].count++;
                if (item.joinType === 'normal') {
                    hourlyData[hour].normal++;
                } else {
                    hourlyData[hour].priority++;
                }
            });

            // Get current hour
            const now = new Date();
            const currentHour = `${now.getHours()}:00`;

            // Sort hours
            const sortedHours = Object.keys(hourlyData).sort((a, b) => {
                const hourA = parseInt(a.split(':')[0]);
                const hourB = parseInt(b.split(':')[0]);
                return hourB - hourA; // Most recent first
            }).slice(0, 3); // Show only top 3

            let html = '';
            sortedHours.forEach(hour => {
                const data = hourlyData[hour];
                const isCurrent = hour === currentHour;
                html += `
                    <div class="mb-3">
                        <div class="d-flex justify-content-between align-items-center mb-1">
                            <span class="${isCurrent ? 'text-warning fw-bold' : 'text-bright'}">
                                ${isCurrent ? '<i class="bi bi-circle-fill me-1"></i>' : ''}
                                ${hour}
                            </span>
                            <span class="badge bg-dark text-bright">${data.count}</span>
                        </div>
                        <div class="d-flex justify-content-between small text-muted-bright">
                            <span>Normal: ${data.normal}</span>
                            <span>Priority: ${data.priority}</span>
                        </div>
                    </div>
                `;
            });

            peakHoursQuickView.innerHTML = html;
        }

        // Update Peak Hours Statistics on Dashboard
        function updatePeakHoursStatistics(todayData) {
            if (!todayData || todayData.length === 0) {
                currentHourJoins.textContent = '0';
                peakHourToday.textContent = '-';
                peakHourCount.textContent = 'No data';
                totalTodayJoins.textContent = '0';
                hourlyJoinRate.textContent = '0/hr';
                joinRateTimeframe.textContent = 'Today';
                return;
            }

            // Current hour joins
            const now = new Date();
            const currentHour = `${now.getHours()}:00`;
            const currentHourJoinsCount = todayData.filter(item => item.hour === currentHour).length;
            currentHourJoins.textContent = currentHourJoinsCount;

            // Total today joins
            totalTodayJoins.textContent = todayData.length;

            // Find peak hour
            const hourlyCounts = {};
            todayData.forEach(item => {
                const hour = item.hour || '00:00';
                hourlyCounts[hour] = (hourlyCounts[hour] || 0) + 1;
            });

            let peakHour = '';
            let peakCount = 0;
            for (const [hour, count] of Object.entries(hourlyCounts)) {
                if (count > peakCount) {
                    peakCount = count;
                    peakHour = hour;
                }
            }

            if (peakHour) {
                peakHourToday.textContent = peakHour;
                peakHourCount.textContent = `${peakCount} joins`;
            } else {
                peakHourToday.textContent = '-';
                peakHourCount.textContent = 'No peak hour';
            }

            // Calculate hourly join rate (last 3 hours average)
            const threeHoursAgo = new Date(now);
            threeHoursAgo.setHours(threeHoursAgo.getHours() - 3);

            const recentData = todayData.filter(item => {
                const itemTime = new Date(item.timestamp || 0);
                return itemTime >= threeHoursAgo;
            });

            const hourlyRate = recentData.length > 0 ? (recentData.length / 3).toFixed(1) : '0';
            hourlyJoinRate.textContent = `${hourlyRate}/hr`;
        }

        // Load Peak Hours Data for analytics dashboard
        async function loadPeakHoursData(range, customFrom = null, customTo = null) {
            if (!currentDeptKey) return;

            try {
                const snapshot = await db.ref('PeakHours').child(currentDeptKey).once('value');
                const rawData = snapshot.val();

                if (!rawData) {
                    peakHoursData = [];
                    updatePeakHoursDisplay();
                    return;
                }

                // Convert to array and filter out summary entries
                const allData = [];
                for (const key in rawData) {
                    if (key !== 'summary' && rawData[key]) {
                        allData.push({
                            id: key,
                            ...rawData[key]
                        });
                    }
                }

                // Filter by date range
                let filteredData = [...allData];
                const now = new Date();

                switch (range) {
                    case 'today':
                        const todayStr = now.toISOString().split('T')[0];
                        filteredData = allData.filter(item => item.date === todayStr);
                        break;

                    case 'yesterday':
                        const yesterday = new Date(now);
                        yesterday.setDate(yesterday.getDate() - 1);
                        const yesterdayStr = yesterday.toISOString().split('T')[0];
                        filteredData = allData.filter(item => item.date === yesterdayStr);
                        break;

                    case 'last7days':
                        const sevenDaysAgo = new Date(now);
                        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
                        filteredData = allData.filter(item => {
                            const itemDate = new Date(item.date + 'T00:00:00');
                            return itemDate >= sevenDaysAgo && itemDate <= now;
                        });
                        break;

                    case 'last30days':
                        const thirtyDaysAgo = new Date(now);
                        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
                        filteredData = allData.filter(item => {
                            const itemDate = new Date(item.date + 'T00:00:00');
                            return itemDate >= thirtyDaysAgo && itemDate <= now;
                        });
                        break;

                    case 'custom':
                        if (customFrom && customTo) {
                            const fromDate = new Date(customFrom + 'T00:00:00');
                            const toDate = new Date(customTo + 'T23:59:59');
                            filteredData = allData.filter(item => {
                                const itemDate = new Date(item.date + 'T00:00:00');
                                return itemDate >= fromDate && itemDate <= toDate;
                            });
                        }
                        break;
                }

                peakHoursData = filteredData;
                updatePeakHoursDisplay();
                updatePeakHoursChart();
                updatePeakHoursTable();
                updateTopPeakHoursList();
                updateWeeklyPattern();
                updateJoinTypeDistribution();

            } catch (error) {
                console.error('Error loading peak hours:', error);
                showAlert('Error loading peak hours data', 'danger');
            }
        }

        // Update Peak Hours Chart
        function updatePeakHoursChart() {
            if (!peakHoursData || peakHoursData.length === 0) {
                const ctx = document.getElementById('peakHoursChart').getContext('2d');
                if (peakHoursChart) {
                    peakHoursChart.destroy();
                }
                peakHoursChart = new Chart(ctx, {
                    type: 'bar',
                    data: {
                        labels: [],
                        datasets: []
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: {
                                labels: {
                                    color: '#b8c2d0'
                                }
                            }
                        },
                        scales: {
                            x: {
                                ticks: {
                                    color: '#b8c2d0'
                                },
                                grid: {
                                    color: 'rgba(255, 255, 255, 0.05)'
                                }
                            },
                            y: {
                                ticks: {
                                    color: '#b8c2d0'
                                },
                                grid: {
                                    color: 'rgba(255, 255, 255, 0.05)'
                                }
                            }
                        }
                    }
                });
                return;
            }

            // Group by hour
            const hourlyData = {};
            peakHoursData.forEach(item => {
                const hour = item.hour || '00:00';
                const hourNum = parseInt(hour.split(':')[0]);

                if (!hourlyData[hourNum]) {
                    hourlyData[hourNum] = {
                        total: 0,
                        normal: 0,
                        priority: 0
                    };
                }

                hourlyData[hourNum].total++;
                if (item.joinType === 'normal') {
                    hourlyData[hourNum].normal++;
                } else {
                    hourlyData[hourNum].priority++;
                }
            });

            // Prepare chart data
            const hours = Array.from({ length: 24 }, (_, i) => i);
            const labels = hours.map(h => `${h}:00`);
            const totalData = hours.map(h => hourlyData[h]?.total || 0);
            const normalData = hours.map(h => hourlyData[h]?.normal || 0);
            const priorityData = hours.map(h => hourlyData[h]?.priority || 0);

            const ctx = document.getElementById('peakHoursChart').getContext('2d');

            if (peakHoursChart) {
                peakHoursChart.destroy();
            }

            peakHoursChart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: 'Normal Joins',
                            data: normalData,
                            backgroundColor: 'rgba(30, 136, 229, 0.7)',
                            borderColor: 'rgba(30, 136, 229, 1)',
                            borderWidth: 1
                        },
                        {
                            label: 'Priority Joins',
                            data: priorityData,
                            backgroundColor: 'rgba(245, 158, 11, 0.7)',
                            borderColor: 'rgba(245, 158, 11, 1)',
                            borderWidth: 1
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            labels: {
                                color: '#b8c2d0'
                            }
                        },
                        tooltip: {
                            mode: 'index',
                            intersect: false
                        }
                    },
                    scales: {
                        x: {
                            ticks: {
                                color: '#b8c2d0'
                            },
                            grid: {
                                color: 'rgba(255, 255, 255, 0.05)'
                            }
                        },
                        y: {
                            beginAtZero: true,
                            ticks: {
                                color: '#b8c2d0'
                            },
                            grid: {
                                color: 'rgba(255, 255, 255, 0.05)'
                            }
                        }
                    }
                }
            });
        }

        // Update Top Peak Hours List
        function updateTopPeakHoursList() {
            if (!peakHoursData || peakHoursData.length === 0) {
                topPeakHoursList.innerHTML = `
                    <div class="text-center py-3">
                        <i class="bi bi-clock text-muted-bright mb-2"></i>
                        <p class="text-muted-bright mb-0">No data available</p>
                    </div>
                `;
                return;
            }

            // Group by hour and count
            const hourlyCounts = {};
            peakHoursData.forEach(item => {
                const hour = item.hour || '00:00';
                hourlyCounts[hour] = (hourlyCounts[hour] || 0) + 1;
            });

            // Convert to array and sort
            const sortedHours = Object.entries(hourlyCounts)
                .map(([hour, count]) => ({ hour, count }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 5);

            let html = '';
            sortedHours.forEach((item, index) => {
                html += `
                    <div class="mb-3">
                        <div class="d-flex justify-content-between align-items-center mb-1">
                            <span class="text-bright">
                                <span class="badge bg-dark me-2">${index + 1}</span>
                                ${item.hour}
                            </span>
                            <span class="badge bg-success">${item.count} joins</span>
                        </div>
                        <div class="peak-hours-indicator" 
                             style="width: ${(item.count / Math.max(...sortedHours.map(h => h.count))) * 100}%"></div>
                    </div>
                `;
            });

            topPeakHoursList.innerHTML = html;
        }

        // Update Weekly Pattern
        function updateWeeklyPattern() {
            if (!peakHoursData || peakHoursData.length === 0) {
                weeklyPattern.innerHTML = `
                    <div class="text-center py-3">
                        <i class="bi bi-calendar-week text-muted-bright mb-2"></i>
                        <p class="text-muted-bright mb-0">No weekly data available</p>
                    </div>
                `;
                return;
            }

            const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
            const dayCounts = [0, 0, 0, 0, 0, 0, 0];

            peakHoursData.forEach(item => {
                const date = new Date(item.date + 'T00:00:00');
                const day = date.getDay();
                dayCounts[day]++;
            });

            let html = '';
            daysOfWeek.forEach((day, index) => {
                const count = dayCounts[index];
                const maxCount = Math.max(...dayCounts);
                const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0;

                html += `
                    <div class="mb-3">
                        <div class="d-flex justify-content-between align-items-center mb-1">
                            <span class="text-bright">${day}</span>
                            <span class="badge bg-dark">${count}</span>
                        </div>
                        <div class="peak-hours-indicator" style="width: ${percentage}%"></div>
                    </div>
                `;
            });

            weeklyPattern.innerHTML = html;
        }

        // Update Join Type Distribution
        function updateJoinTypeDistribution() {
            if (!peakHoursData || peakHoursData.length === 0) {
                joinTypeDistribution.innerHTML = `
                    <div class="text-center py-3">
                        <i class="bi bi-pie-chart text-muted-bright mb-2"></i>
                        <p class="text-muted-bright mb-0">No join type data available</p>
                    </div>
                `;
                return;
            }

            let normalCount = 0;
            let priorityCount = 0;

            peakHoursData.forEach(item => {
                if (item.joinType === 'normal') {
                    normalCount++;
                } else {
                    priorityCount++;
                }
            });

            const total = normalCount + priorityCount;
            const normalPercentage = total > 0 ? Math.round((normalCount / total) * 100) : 0;
            const priorityPercentage = total > 0 ? Math.round((priorityCount / total) * 100) : 0;

            joinTypeDistribution.innerHTML = `
                <div class="text-center mb-4">
                    <div class="display-4 text-info mb-2">${total}</div>
                    <small class="text-muted-bright">Total Joins</small>
                </div>
                <div class="mb-3">
                    <div class="d-flex justify-content-between mb-1">
                        <span class="text-bright">
                            <i class="bi bi-person me-1"></i>Normal
                        </span>
                        <span class="text-bright">${normalCount} (${normalPercentage}%)</span>
                    </div>
                    <div class="peak-hours-indicator" style="width: ${normalPercentage}%"></div>
                </div>
                <div class="mb-3">
                    <div class="d-flex justify-content-between mb-1">
                        <span class="text-warning">
                            <i class="bi bi-star me-1"></i>Priority
                        </span>
                        <span class="text-warning">${priorityCount} (${priorityPercentage}%)</span>
                    </div>
                    <div class="peak-hours-indicator peak-hour-active" style="width: ${priorityPercentage}%"></div>
                </div>
            `;
        }

        // Update Peak Hours Table
        function updatePeakHoursTable() {
            if (!peakHoursData || peakHoursData.length === 0) {
                peakHoursTableBody.innerHTML = `
                    <tr>
                        <td colspan="6" class="text-center py-5 text-muted-bright">
                            <i class="bi bi-database display-4 mb-3"></i>
                            <p>No peak hours data available</p>
                        </td>
                    </tr>
                `;
                return;
            }

            // Group by date and hour
            const groupedData = {};
            peakHoursData.forEach(item => {
                const key = `${item.date}_${item.hour}`;
                if (!groupedData[key]) {
                    groupedData[key] = {
                        date: item.date,
                        hour: item.hour,
                        total: 0,
                        normal: 0,
                        priority: 0
                    };
                }

                groupedData[key].total++;
                if (item.joinType === 'normal') {
                    groupedData[key].normal++;
                } else {
                    groupedData[key].priority++;
                }
            });

            // Convert to array and sort
            const sortedData = Object.values(groupedData)
                .sort((a, b) => {
                    if (a.date !== b.date) {
                        return new Date(b.date) - new Date(a.date);
                    }
                    return parseInt(b.hour.split(':')[0]) - parseInt(a.hour.split(':')[0]);
                });

            peakHoursTableBody.innerHTML = '';
            sortedData.forEach(item => {
                const row = document.createElement('tr');
                const isPeak = item.total >= 5; // Simple peak detection

                row.innerHTML = `
                    <td>${item.date}</td>
                    <td>${item.hour}</td>
                    <td class="fw-bold">${item.total}</td>
                    <td>${item.normal}</td>
                    <td>${item.priority}</td>
                    <td>
                        ${isPeak ?
                        '<span class="badge bg-warning text-dark">Peak</span>' :
                        '<span class="badge bg-secondary">Normal</span>'
                    }
                    </td>
                `;
                peakHoursTableBody.appendChild(row);
            });
        }

        // Load Department Stats
        async function loadDepartmentStats() {
            if (!currentDeptKey) return;

            try {
                const snapshot = await db.ref('Queue').child(currentDeptKey).child('stats').once('value');
                departmentStats = snapshot.val() || { servedToday: 0, removedToday: 0 };
                updateStatsDisplay();
            } catch (error) {
                console.error('Error loading department stats:', error);
                departmentStats = { servedToday: 0, removedToday: 0 };
                updateStatsDisplay();
            }
        }

        // Update Stats Display
        function updateStatsDisplay() {
            statsServedToday.textContent = departmentStats.servedToday || 0;
            statsRemovedToday.textContent = departmentStats.removedToday || 0;
        }

        // Load Queue Status
        async function loadQueueStatus() {
            if (!currentDeptKey) return;

            try {
                const snapshot = await db.ref('QueueStatus').child(currentDeptKey).once('value');
                queueStatus = snapshot.val();
                if (queueStatus === null) {
                    // Set default to open if not exists
                    queueStatus = true;
                    await db.ref('QueueStatus').child(currentDeptKey).set(true);
                }
                updateQueueStatusUI();
            } catch (error) {
                console.error('Error loading queue status:', error);
                queueStatus = true;
                updateQueueStatusUI();
            }
        }

        // Update Queue Status UI
        function updateQueueStatusUI() {
            if (queueStatus) {
                // Queue is open
                queueStatusBadge.className = 'badge queue-status-open mb-3';
                queueStatusBadge.style.cssText = 'font-size: 0.9rem; padding: 0.5rem 1rem;';
                queueStatusBadge.innerHTML = '<i class="bi bi-check-circle me-1"></i>Queue OPEN';
                closeQueueBtn.style.display = 'block';
                openQueueBtn.style.display = 'none';
            } else {
                // Queue is closed
                queueStatusBadge.className = 'badge queue-status-closed mb-3';
                queueStatusBadge.style.cssText = 'font-size: 0.9rem; padding: 0.5rem 1rem;';
                queueStatusBadge.innerHTML = '<i class="bi bi-x-circle me-1"></i>Queue CLOSED';
                closeQueueBtn.style.display = 'none';
                openQueueBtn.style.display = 'block';
            }
        }

        // Close Queue
        async function closeQueue() {
            if (!currentDeptKey) return;

            if (!confirm('Are you sure you want to close the queue? Users will not be able to join.')) return;

            try {
                await db.ref('QueueStatus').child(currentDeptKey).set(false);
                showAlert('Queue has been closed successfully', 'success');
            } catch (error) {
                console.error('Error closing queue:', error);
                showAlert('Error closing queue', 'danger');
            }
        }

        // Open Queue
        async function openQueue() {
            if (!currentDeptKey) return;

            try {
                await db.ref('QueueStatus').child(currentDeptKey).set(true);
                showAlert('Queue has been opened successfully', 'success');
            } catch (error) {
                console.error('Error opening queue:', error);
                showAlert('Error opening queue', 'danger');
            }
        }

        // Update Admin Profile
        function updateAdminProfile() {
            if (!adminSession) return;

            const initial = (adminSession.name || 'A').charAt(0).toUpperCase();
            profileAvatar.textContent = initial;
            profileName.textContent = adminSession.name || 'Admin User';
            profileRole.textContent = adminSession.role || 'Department Admin';
            profileAdminId.textContent = adminSession.id || 'N/A';
            profileLastLogin.textContent = new Date().toLocaleString();

            // Profile form fields
            profileFullName.value = adminSession.name || '';
            profileEmail.value = adminSession.email || '';
            profileDepartment.value = currentDeptDisplay || '';
            profilePhone.value = adminSession.phone || '';
            profileBio.value = adminSession.bio || 'Department administrator with queue management privileges.';
        }

        // Format date and time
        function formatDateTime(timestamp) {
            if (!timestamp || timestamp === 0) return 'N/A';
            const date = new Date(timestamp);
            return date.toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        }

        // Format time only (for join time column)
        function formatTimeOnly(timestamp) {
            if (!timestamp || timestamp === 0) return 'N/A';
            const date = new Date(timestamp);
            return date.toLocaleString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            });
        }

        // Refresh Queue with loading state
        async function refreshQueue() {
            if (!currentDeptKey) {
                showAlert('Please login first', 'warning');
                return;
            }

            // Show loading state
            const originalText = refreshBtn.innerHTML;
            refreshBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Refreshing...';
            refreshBtn.disabled = true;

            try {
                // Force reload from database
                await loadQueue();
                showAlert('Queue refreshed successfully', 'success');
            } catch (error) {
                console.error('Error refreshing queue:', error);
                showAlert('Error refreshing queue', 'danger');
            } finally {
                // Reset button state
                refreshBtn.innerHTML = originalText;
                refreshBtn.disabled = false;
            }
        }

        // Load Queue - UPDATED to use Queue node with space-separated department names
        async function loadQueue() {
            if (!currentDeptKey) {
                showAlert('Please login first', 'warning');
                return;
            }

            try {
                const snap = await db.ref('Queue').child(currentDeptKey).once('value');
                const entries = [];

                // Get all users in the department queue
                snap.forEach((child) => {
                    const userId = child.key;
                    const data = child.val() || {};

                    // Skip stats node
                    if (userId === 'stats') return;

                    entries.push({
                        userId,
                        timestamp: Number(data.timestamp || data.joinTime || data.joinedAt || 0),
                        raw: data,
                    });
                });

                // Enrich with user data and peak hour data
                const enriched = await Promise.all(entries.map(async (e) => {
                    const userSnap = await db.ref('Users').child(e.userId).once('value');
                    const userData = userSnap.val() || {};

                    // Get join time from PeakHours
                    let peakHourData = null;
                    try {
                        // Search for user's join record in PeakHours for this department
                        const peakHoursSnap = await db.ref('PeakHours').child(currentDeptKey).orderByChild('userId').equalTo(e.userId).once('value');
                        if (peakHoursSnap.exists()) {
                            peakHoursSnap.forEach(child => {
                                peakHourData = child.val();
                            });
                        }
                    } catch (error) {
                        console.log('No peak hours data for user:', e.userId);
                    }

                    // Check for priority/emergency
                    const isEmergency = Boolean(e.raw.emergency || e.raw.isEmergency || false);
                    const joinTypePriority = e.raw.joinType && e.raw.joinType.toLowerCase() === 'priority';
                    const priorityVerified = Boolean(e.raw.priorityVerified || false);
                    const isPriority = isEmergency || joinTypePriority || priorityVerified;

                    // Check if user has stepped away
                    const isSteppedAway = Boolean(e.raw.isSteppedAway || false);

                    // Determine join type for display
                    let joinType = 'Normal';
                    if (isEmergency) joinType = 'Emergency';
                    else if (joinTypePriority) joinType = 'Priority';
                    else if (priorityVerified) joinType = 'Verified Priority';

                    const emergencyTime = Number(e.raw.emergencyJoinTime || e.raw.timestamp || e.timestamp);

                    // Get join time from peak hour data or fall back to timestamp
                    const joinTime = peakHourData ?
                        (peakHourData.joinTime || formatTimeOnly(peakHourData.timestamp || e.timestamp)) :
                        formatTimeOnly(e.timestamp);

                    return {
                        userId: e.userId,
                        username: userData.username || userData.name ||
                            (userData.email ? userData.email.split('@')[0] : 'User_' + e.userId.substring(0, 6)),
                        email: userData.email || '',
                        timestamp: e.timestamp,
                        isEmergency,
                        isPriority,
                        isSteppedAway,
                        emergencyTime,
                        joinType,
                        joinTime: joinTime,
                        ticketNumber: e.raw.ticketNumber || e.raw.ticket || '',
                        joinTypeRaw: e.raw.joinType || '',
                        priorityVerified: priorityVerified,
                        raw: e.raw,
                        userData: userData,
                        peakHourData: peakHourData
                    };
                }));

                // Sort: priority first, then by timestamp, stepped away users go to bottom
                enriched.sort((a, b) => {
                    // Both stepped away - sort by timestamp
                    if (a.isSteppedAway && b.isSteppedAway) {
                        return a.timestamp - b.timestamp;
                    }
                    // One stepped away - non-stepped away comes first
                    if (a.isSteppedAway && !b.isSteppedAway) return 1;
                    if (!a.isSteppedAway && b.isSteppedAway) return -1;

                    // Both not stepped away - check priority
                    if (a.isPriority && b.isPriority) {
                        // Both emergency - sort by emergency time
                        if (a.isEmergency && b.isEmergency) {
                            return (a.emergencyTime || a.timestamp) - (b.emergencyTime || b.timestamp);
                        }
                        // One emergency - emergency comes first
                        if (a.isEmergency && !b.isEmergency) return -1;
                        if (!a.isEmergency && b.isEmergency) return 1;
                        // Both priority but not emergency - sort by timestamp
                        return a.timestamp - b.timestamp;
                    }
                    // One priority
                    if (a.isPriority && !b.isPriority) return -1;
                    if (!a.isPriority && b.isPriority) return 1;
                    // Neither priority - sort by timestamp
                    return a.timestamp - b.timestamp;
                });

                currentQueue = enriched;
                allQueueUsers = [...enriched];
                renderQueueTable(enriched);
                updateKPIs(enriched);
                updatePriorityStatistics(enriched);

            } catch (error) {
                console.error('Error loading queue:', error);
                showAlert('Error loading queue data', 'danger');
            }
        }

        // Update Priority Statistics
        function updatePriorityStatistics(queue) {
            if (!queue.length) {
                emergencyCount.textContent = '0';
                normalCount.textContent = '0';
                priorityRate.textContent = '0%';
                priorityCountBadge.textContent = '0 priority';
                steppedAwayCountBadge.textContent = '0 stepped away';
                return;
            }

            const emergencyUsers = queue.filter(user => user.isEmergency).length;
            const priorityUsers = queue.filter(user => user.isPriority).length;
            const normalUsers = queue.filter(user => !user.isPriority).length;
            const steppedAwayUsers = queue.filter(user => user.isSteppedAway).length;

            const priorityPercentage = Math.round((priorityUsers / queue.length) * 100);

            emergencyCount.textContent = emergencyUsers;
            normalCount.textContent = normalUsers;
            priorityRate.textContent = `${priorityPercentage}%`;
            priorityCountBadge.textContent = `${priorityUsers} priority`;
            steppedAwayCountBadge.textContent = `${steppedAwayUsers} stepped away`;
        }

        // Update KPIs
        function updateKPIs(queue) {
            kpiCount.textContent = queue.length;

            const priorityCount = queue.filter(user => user.isPriority).length;
            kpiPriority.textContent = priorityCount;

            const steppedAwayCount = queue.filter(user => user.isSteppedAway).length;
            kpiSteppedAway.textContent = steppedAwayCount;

            // Find next user who is not stepped away
            const nextAvailableUser = queue.find(user => !user.isSteppedAway);
            if (nextAvailableUser) {
                nextUser.textContent = nextAvailableUser.username;
            } else {
                nextUser.textContent = 'None';
            }
        }

        // Render Queue Table with join time only
        function renderQueueTable(queue) {
            queueTableBody.innerHTML = '';

            if (!queue.length) {
                queueTableBody.innerHTML = `
                    <tr>
                        <td colspan="6" class="text-center py-5 text-muted-bright">
                            <i class="bi bi-inbox display-4 mb-3"></i>
                            <p>No users in queue</p>
                        </td>
                    </tr>
                `;
                return;
            }

            queue.forEach((user, index) => {
                const userInitial = (user.username || '?').charAt(0).toUpperCase();

                // Use joinTime from user data (already extracted from PeakHours)
                const displayJoinTime = user.joinTime || formatTimeOnly(user.timestamp);

                // Determine if serve button should be enabled
                const isFirstInQueue = index === 0;
                const isFirstAvailableUser = index === queue.findIndex(u => !u.isSteppedAway);
                const canServe = !user.isSteppedAway && (isFirstAvailableUser || user.isPriority);

                // Status display
                let statusBadge = '';
                if (user.isSteppedAway) {
                    statusBadge = '<span class="badge stepped-away-badge">Stepped Away</span>';
                } else {
                    statusBadge = '<span class="badge in-queue-badge">In Queue</span>';
                }

                // Join type display
                let joinTypeBadge = '';
                if (user.isEmergency) {
                    joinTypeBadge = '<span class="badge bg-danger">Emergency</span>';
                } else if (user.isPriority) {
                    joinTypeBadge = '<span class="badge priority-badge">Priority</span>';
                } else {
                    joinTypeBadge = '<span class="badge bg-secondary">Normal</span>';
                }

                const row = document.createElement('tr');
                row.className = `queue-item ${user.isPriority ? 'priority-item' : ''} ${user.isSteppedAway ? 'stepped-away-item' : ''}`;
                row.innerHTML = `
                    <td class="fw-bold">#${index + 1}</td>
                    <td>
                        <div class="d-flex align-items-center">
                            <div class="user-avatar ${user.isPriority ? 'priority' : ''} ${user.isSteppedAway ? 'stepped-away' : ''} me-3">
                                ${userInitial}
                                ${user.isEmergency ? '<i class="bi bi-lightning-fill position-absolute" style="bottom: -5px; right: -5px; font-size: 12px; color: #ff0000;"></i>' : ''}
                            </div>
                            <div>
                                <h6 class="mb-1 text-bright">${escapeHtml(user.username)}</h6>
                                <p class="mb-0 text-muted-bright small">
                                    <i class="bi bi-envelope me-1"></i>${escapeHtml(user.email)}
                                    ${user.ticketNumber ? `<br><i class="bi bi-ticket me-1"></i>Ticket: ${user.ticketNumber}` : ''}
                                </p>
                            </div>
                        </div>
                    </td>
                    <td>${joinTypeBadge}</td>
                    <td>
                        <div class="d-flex flex-column">
                            <span class="text-bright">${displayJoinTime}</span>
                        </div>
                    </td>
                    <td>${statusBadge}</td>
                    <td>
                        <div class="btn-group">
                            <button class="btn ${canServe ? 'btn-success' : 'btn-secondary btn-disabled'} btn-sm" 
                                    onclick="${canServe ? `serveUser('${user.userId}')` : 'return false'}"
                                    ${!canServe ? 'disabled' : ''}
                                    title="${!canServe ? (user.isSteppedAway ? 'User has stepped away' : 'Only first available user or priority users can be served') : 'Serve this user'}">
                                <i class="bi bi-check-circle"></i> Serve
                            </button>
                            <button class="btn btn-danger btn-sm" onclick="removeUser('${user.userId}')">
                                <i class="bi bi-x-circle"></i> Remove
                            </button>
                        </div>
                    </td>
                `;
                queueTableBody.appendChild(row);
            });

            queueCountBadge.textContent = `${queue.length} user${queue.length !== 1 ? 's' : ''}`;
        }

        // Search Users
        function searchUsers() {
            const searchTerm = searchInput.value.toLowerCase().trim();

            if (!searchTerm) {
                renderQueueTable(allQueueUsers);
                return;
            }

            const filtered = allQueueUsers.filter(user =>
                user.username.toLowerCase().includes(searchTerm) ||
                user.email.toLowerCase().includes(searchTerm) ||
                (user.ticketNumber && user.ticketNumber.toLowerCase().includes(searchTerm)) ||
                user.joinType.toLowerCase().includes(searchTerm)
            );

            renderQueueTable(filtered);
        }

        // Update stats counter
        async function updateStatsCounter(type) {
            if (!currentDeptKey) return;

            try {
                const statsRef = db.ref('Queue').child(currentDeptKey).child('stats');
                const snapshot = await statsRef.once('value');
                const currentStats = snapshot.val() || { servedToday: 0, removedToday: 0 };

                if (type === 'served') {
                    await statsRef.update({
                        servedToday: (currentStats.servedToday || 0) + 1
                    });
                } else if (type === 'removed') {
                    await statsRef.update({
                        removedToday: (currentStats.removedToday || 0) + 1
                    });
                }
            } catch (error) {
                console.error('Error updating stats:', error);
            }
        }

        // Serve User
        async function serveUser(userId) {
            const user = currentQueue.find(u => u.userId === userId);
            if (!user) return;

            // Check if user can be served
            const userIndex = currentQueue.findIndex(u => u.userId === userId);
            const isFirstAvailableUser = userIndex === currentQueue.findIndex(u => !u.isSteppedAway);
            const canServe = !user.isSteppedAway && (isFirstAvailableUser || user.isPriority);

            if (!canServe) {
                showAlert(`Cannot serve ${user.username}. User must be first available (not stepped away) or priority user.`, 'warning');
                return;
            }

            if (!confirm(`Mark ${user.username} as served?`)) return;

            try {
                const servedAt = Date.now();

                // Add to ServedHistory
                const historyRef = db.ref('ServedHistory').child(currentDeptKey).push();
                await historyRef.set({
                    userId: user.userId,
                    username: user.username,
                    email: user.email,
                    ticketNumber: user.ticketNumber || '',
                    servedAt,
                    service: currentDeptKey,
                    removed: false,
                    priority: user.isPriority,
                    emergency: user.isEmergency,
                    joinType: user.joinType
                });

                // Remove from queue
                await db.ref('Queue').child(currentDeptKey).child(user.userId).remove();

                // Clear user's QueueChoices for this department
                await db.ref('Users').child(user.userId).child('QueueChoices').child(currentDeptKey).remove();

                // Update stats
                await updateStatsCounter('served');

                // Send notification
                const noteRef = db.ref('Notifications').child(user.userId).push();
                await noteRef.set({
                    title: 'You have been served',
                    message: `You were served at ${new Date(servedAt).toLocaleString()} in ${currentDeptDisplay}`,
                    timestamp: servedAt,
                    read: false,
                    type: 'served'
                });

                showAlert(`${user.username} has been served successfully`, 'success');
            } catch (error) {
                console.error('Error serving user:', error);
                showAlert('Error serving user', 'danger');
            }
        }

        // Remove User
        async function removeUser(userId) {
            const user = currentQueue.find(u => u.userId === userId);
            if (!user) return;

            if (!confirm(`Remove ${user.username} from the queue?`)) return;

            try {
                const removedAt = Date.now();

                // Add to ServedHistory as removed
                const historyRef = db.ref('ServedHistory').child(currentDeptKey).push();
                await historyRef.set({
                    userId: user.userId,
                    username: user.username,
                    email: user.email,
                    ticketNumber: user.ticketNumber || '',
                    removedAt,
                    service: currentDeptKey,
                    removed: true,
                    priority: user.isPriority,
                    emergency: user.isEmergency,
                    reason: 'Removed by admin',
                    joinType: user.joinType
                });

                // Remove from queue
                await db.ref('Queue').child(currentDeptKey).child(user.userId).remove();

                // Clear user's QueueChoices for this department
                await db.ref('Users').child(user.userId).child('QueueChoices').child(currentDeptKey).remove();

                // Update stats
                await updateStatsCounter('removed');

                // Send notification
                const noteRef = db.ref('Notifications').child(user.userId).push();
                await noteRef.set({
                    title: 'Removed from queue',
                    message: `You were removed from ${currentDeptDisplay} queue by admin`,
                    timestamp: removedAt,
                    read: false,
                    type: 'removed_by_admin'
                });

                showAlert(`${user.username} has been removed from queue`, 'success');
            } catch (error) {
                console.error('Error removing user:', error);
                showAlert('Error removing user', 'danger');
            }
        }

        // Clear Stats
        async function clearStats() {
            if (!currentDeptKey) return;

            if (!confirm('Clear all statistics data? This will reset served/removed counters to zero.')) return;

            try {
                await db.ref('Queue').child(currentDeptKey).child('stats').set({
                    servedToday: 0,
                    removedToday: 0
                });
                showAlert('Statistics cleared successfully', 'success');
            } catch (error) {
                console.error('Error clearing stats:', error);
                showAlert('Error clearing statistics', 'danger');
            }
        }

        // Clear All Queue
        async function clearAllQueue() {
            if (!currentDeptKey) return;

            if (!confirm('Clear entire queue? This will remove ALL users and mark them as removed.')) return;

            try {
                const snap = await db.ref('Queue').child(currentDeptKey).once('value');
                const now = Date.now();
                const updates = {};

                snap.forEach((child) => {
                    const userId = child.key;
                    const userData = child.val() || {};

                    // Skip stats node
                    if (userId === 'stats') return;

                    // Add to ServedHistory
                    const histKey = db.ref('ServedHistory').child(currentDeptKey).push().key;
                    updates[`ServedHistory/${currentDeptKey}/${histKey}`] = {
                        userId,
                        username: userData.username || '',
                        removedAt: now,
                        service: currentDeptKey,
                        removed: true,
                        reason: 'Cleared by admin'
                    };

                    // Remove from queue
                    updates[`Queue/${currentDeptKey}/${userId}`] = null;

                    // Clear QueueChoices for this department
                    updates[`Users/${userId}/QueueChoices/${currentDeptKey}`] = null;

                    // Add notification
                    const noteKey = db.ref('Notifications').child(userId).push().key;
                    updates[`Notifications/${userId}/${noteKey}`] = {
                        title: 'Queue cleared',
                        message: `You were removed from ${currentDeptDisplay} queue (queue cleared)`,
                        timestamp: now,
                        read: false,
                        type: 'queue_cleared'
                    };
                });

                if (Object.keys(updates).length > 0) {
                    // Update removed stats
                    const statsRef = db.ref('Queue').child(currentDeptKey).child('stats');
                    const statsSnap = await statsRef.once('value');
                    const currentStats = statsSnap.val() || { servedToday: 0, removedToday: 0 };
                    const usersCount = Object.keys(updates).filter(k => k.includes('Queue/') && !k.includes('stats')).length;

                    updates[`Queue/${currentDeptKey}/stats/removedToday`] = (currentStats.removedToday || 0) + usersCount;

                    await db.ref().update(updates);
                    showAlert('Queue cleared successfully', 'success');
                } else {
                    showAlert('Queue is already empty', 'info');
                }
            } catch (error) {
                console.error('Error clearing queue:', error);
                showAlert('Error clearing queue', 'danger');
            }
        }

        // Generate Formal PDF Report with Peak Hours Graph
        async function generatePDFReport() {
            if (!currentQueue.length) {
                showAlert('No data to export', 'warning');
                return;
            }

            try {
                // Show loading state
                const originalText = downloadPdf.innerHTML;
                downloadPdf.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Generating Report...';
                downloadPdf.disabled = true;

                // Load jsPDF
                const { jsPDF } = window.jspdf;
                const doc = new jsPDF('landscape');

                // Report Header
                doc.setFillColor(30, 136, 229);
                doc.rect(0, 0, 297, 30, 'F');

                // Title
                doc.setFontSize(24);
                doc.setTextColor(255, 255, 255);
                doc.setFont('helvetica', 'bold');
                doc.text('SMARTQ - QUEUE MANAGEMENT SYSTEM', 148, 18, { align: 'center' });

                // Subtitle
                doc.setFontSize(14);
                doc.setTextColor(255, 255, 255);
                doc.setFont('helvetica', 'normal');
                doc.text(`Department: ${currentDeptDisplay}`, 148, 25, { align: 'center' });

                // Report Metadata
                doc.setFontSize(10);
                doc.setTextColor(100, 100, 100);
                doc.text(`Report Generated: ${new Date().toLocaleString()}`, 14, 40);
                doc.text(`Report ID: Q${Date.now().toString().slice(-6)}`, 250, 40);

                // Executive Summary Section
                doc.setFontSize(16);
                doc.setTextColor(0, 0, 0);
                doc.setFont('helvetica', 'bold');
                doc.text('EXECUTIVE SUMMARY', 14, 55);

                doc.setFontSize(10);
                doc.setTextColor(0, 0, 0);
                doc.setFont('helvetica', 'normal');

                const summaryY = 65;
                let summaryLines = [
                    `Current Queue Length: ${currentQueue.length} users`,
                    `Priority Users: ${currentQueue.filter(u => u.isPriority).length} (${Math.round((currentQueue.filter(u => u.isPriority).length / currentQueue.length) * 100)}%)`,
                    `Stepped Away Users: ${currentQueue.filter(u => u.isSteppedAway).length}`,
                    `Served Today: ${departmentStats.servedToday || 0} users`,
                    `Removed Today: ${departmentStats.removedToday || 0} users`,
                    `Peak Hour Today: ${document.getElementById('peakHourToday').textContent} (${document.getElementById('peakHourCount').textContent})`,
                    `Total Joins Today: ${totalTodayJoins.textContent}`,
                    `Current Hour Joins: ${currentHourJoins.textContent}`
                ];

                summaryLines.forEach((line, index) => {
                    doc.text(line, 14, summaryY + (index * 6));
                });

                // Performance Metrics Table
                const metricsY = summaryY + (summaryLines.length * 6) + 10;
                doc.setFontSize(14);
                doc.setFont('helvetica', 'bold');
                doc.text('PERFORMANCE METRICS', 14, metricsY);

                const priorityCount = currentQueue.filter(u => u.isPriority).length;
                const normalCount = currentQueue.filter(u => !u.isPriority).length;
                const totalServed = departmentStats.servedToday || 0;
                const totalRemoved = departmentStats.removedToday || 0;
                const totalActions = totalServed + totalRemoved;

                const metricsData = [
                    ['Metric', 'Value'],
                    ['Queue Efficiency', totalActions > 0 ? `${Math.round((totalServed / totalActions) * 100)}%` : '0%'],
                    ['Priority Service Rate', `${Math.round((priorityCount / currentQueue.length) * 100)}%`],
                    ['User Distribution', `${normalCount} Normal / ${priorityCount} Priority`],
                    ['Active Users', `${currentQueue.filter(u => !u.isSteppedAway).length} Active / ${currentQueue.filter(u => u.isSteppedAway).length} Stepped Away`]
                ];

                doc.autoTable({
                    startY: metricsY + 5,
                    head: [metricsData[0]],
                    body: metricsData.slice(1),
                    theme: 'grid',
                    headStyles: { fillColor: [30, 136, 229], textColor: [255, 255, 255], fontStyle: 'bold' },
                    alternateRowStyles: { fillColor: [245, 245, 245] },
                    margin: { left: 14, right: 14 },
                    columnStyles: {
                        0: { cellWidth: 70 },
                        1: { cellWidth: 50 }
                    }
                });

                // Peak Hours Graph Section
                const graphY = doc.lastAutoTable.finalY + 15;
                doc.setFontSize(14);
                doc.setFont('helvetica', 'bold');
                doc.text('PEAK HOURS ANALYSIS', 14, graphY);

                // Prepare data for peak hours graph in PDF
                if (peakHoursData && peakHoursData.length > 0) {
                    const hourlyData = {};
                    peakHoursData.forEach(item => {
                        const hour = item.hour || '00:00';
                        const hourNum = parseInt(hour.split(':')[0]);
                        if (!hourlyData[hourNum]) {
                            hourlyData[hourNum] = { normal: 0, priority: 0, total: 0 };
                        }
                        hourlyData[hourNum].total++;
                        if (item.joinType === 'normal') {
                            hourlyData[hourNum].normal++;
                        } else {
                            hourlyData[hourNum].priority++;
                        }
                    });

                    // Create simple table representation of peak hours
                    const peakHoursTableData = [];
                    for (let hour = 0; hour < 24; hour++) {
                        const data = hourlyData[hour] || { normal: 0, priority: 0, total: 0 };
                        if (data.total > 0) {
                            peakHoursTableData.push([
                                `${hour}:00`,
                                data.normal,
                                data.priority,
                                data.total
                            ]);
                        }
                    }

                    if (peakHoursTableData.length > 0) {
                        doc.autoTable({
                            startY: graphY + 5,
                            head: [['Hour', 'Normal Joins', 'Priority Joins', 'Total']],
                            body: peakHoursTableData,
                            theme: 'grid',
                            headStyles: { fillColor: [30, 136, 229], textColor: [255, 255, 255], fontStyle: 'bold' },
                            alternateRowStyles: { fillColor: [245, 245, 245] },
                            margin: { left: 14, right: 14 }
                        });
                    } else {
                        doc.setFontSize(10);
                        doc.setFont('helvetica', 'italic');
                        doc.text('No peak hours data available for the selected period', 14, graphY + 10);
                    }
                }

                // Current Queue Details
                const tableY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 15 : graphY + 20;
                doc.setFontSize(14);
                doc.setFont('helvetica', 'bold');
                doc.text('CURRENT QUEUE DETAILS', 14, tableY);

                // Prepare table data
                const tableData = currentQueue.map((user, index) => {
                    const priorityLevel = user.isEmergency ? 'Emergency' : (user.isPriority ? 'Priority' : 'Normal');
                    const status = user.isSteppedAway ? 'Stepped Away' : 'In Queue';

                    return [
                        index + 1,
                        user.username,
                        priorityLevel,
                        user.joinTime || formatTimeOnly(user.timestamp),
                        status,
                        user.ticketNumber || 'N/A'
                    ];
                });

                doc.autoTable({
                    startY: tableY + 5,
                    head: [['#', 'Username', 'Priority Level', 'Join Time', 'Status', 'Ticket No.']],
                    body: tableData,
                    theme: 'grid',
                    headStyles: { fillColor: [30, 136, 229], textColor: [255, 255, 255], fontStyle: 'bold' },
                    alternateRowStyles: { fillColor: [245, 245, 245] },
                    columnStyles: {
                        0: { cellWidth: 15 },
                        1: { cellWidth: 40 },
                        2: { cellWidth: 30 },
                        3: { cellWidth: 30 },
                        4: { cellWidth: 25 },
                        5: { cellWidth: 25 }
                    },
                    margin: { left: 14, right: 14 },
                    pageBreak: 'auto'
                });

                // Footer
                const pageCount = doc.internal.getNumberOfPages();
                for (let i = 1; i <= pageCount; i++) {
                    doc.setPage(i);

                    // Footer line
                    doc.setDrawColor(30, 136, 229);
                    doc.setLineWidth(0.5);
                    doc.line(14, doc.internal.pageSize.height - 20, 283, doc.internal.pageSize.height - 20);

                    // Footer text
                    doc.setFontSize(8);
                    doc.setTextColor(100, 100, 100);
                    doc.text(`SmartQ Queue Management System - Confidential Report`, 148, doc.internal.pageSize.height - 15, { align: 'center' });
                    doc.text(`Page ${i} of ${pageCount}`, 148, doc.internal.pageSize.height - 10, { align: 'center' });
                }

                // Save PDF with formal naming
                const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
                const filename = `SmartQ_Report_${currentDeptKey.replace(/\s+/g, '_')}_${timestamp}.pdf`;
                doc.save(filename);

                showAlert(`Formal report "${filename}" generated successfully`, 'success');

            } catch (error) {
                console.error('Error generating PDF:', error);
                showAlert('Error generating formal report', 'danger');
            } finally {
                // Reset button state
                downloadPdf.innerHTML = '<i class="bi bi-download me-1"></i>Export Report';
                downloadPdf.disabled = false;
            }
        }

        // Navigation Functions
        function showDashboardPanel() {
            document.getElementById('dashboardPanel').style.display = 'block';
            document.getElementById('peakHoursDashboard').style.display = 'none';
            document.getElementById('profilePanel').style.display = 'none';
        }

        function showPeakHoursDashboard() {
            document.getElementById('dashboardPanel').style.display = 'none';
            document.getElementById('peakHoursDashboard').style.display = 'block';
            document.getElementById('profilePanel').style.display = 'none';
            loadPeakHoursData('today');
        }

        function showProfile() {
            document.getElementById('dashboardPanel').style.display = 'none';
            document.getElementById('peakHoursDashboard').style.display = 'none';
            document.getElementById('profilePanel').style.display = 'block';
            updateAdminProfile();
        }

        function logout() {
            if (confirm('Are you sure you want to logout?')) {
                // Remove all real-time listeners
                queueListeners.forEach(listener => listener());
                queueListeners = [];

                // Clear session
                adminSession = null;
                currentDeptKey = null;
                currentDeptDisplay = null;
                currentQueue = [];
                peakHoursData = [];
                queueStatus = true;
                departmentStats = { servedToday: 0, removedToday: 0 };

                // Show login screen and hide dashboard
                dashboard.style.display = 'none';
                loginScreen.style.display = 'flex';

                // Reset login form
                deptInput.value = '';
                pwdInput.value = '';

                // Reset UI
                updateDepartmentInfo();

                showAlert('Logged out successfully', 'info');
            }
        }

        // Utility Functions
        function showAlert(message, type) {
            // Remove existing alerts
            const existingAlert = document.querySelector('.alert-dismissible');
            if (existingAlert) {
                existingAlert.remove();
            }

            const alertDiv = document.createElement('div');
            alertDiv.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
            alertDiv.style.top = '20px';
            alertDiv.style.right = '20px';
            alertDiv.style.zIndex = '1050';
            alertDiv.style.minWidth = '300px';
            alertDiv.innerHTML = `
                ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            `;

            document.body.appendChild(alertDiv);

            // Auto-remove after 5 seconds
            setTimeout(() => {
                if (alertDiv.parentNode) {
                    alertDiv.remove();
                }
            }, 5000);
        }

        function escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }

        // Placeholder functions for future features
        function changePassword() {
            showAlert('Password change feature coming soon', 'info');
        }

        function manageSessions() {
            showAlert('Session management feature coming soon', 'info');
        }