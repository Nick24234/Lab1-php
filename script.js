let tasks = [];

// localStorage
function initDB() {
    try {
        const storedTasks = localStorage.getItem('tasks');
        if (storedTasks) {
            tasks = JSON.parse(storedTasks);
        } else {
          
            fetch('tasks.json')
                .then(response => response.ok ? response.json() : [])
                .then(data => {
                    tasks = data;
                    saveTasks();
                })
                .catch(error => {
                    console.error('Error loading tasks.json:', error);
                    tasks = [];
                });
        }
        renderTasks();
        updateStats();
    } catch (error) {
        console.error('Error initializing:', error);
        tasks = [];
        renderTasks();
        updateStats();
    }
}


document.getElementById('dueDateInput').valueAsDate = new Date();

function saveTasks() {
    try {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    } catch (error) {
        console.error('Error saving tasks:', error);
    }
}

async function addTask() {
    const taskInput = document.getElementById('taskInput');
    const prioritySelect = document.getElementById('prioritySelect');
    const dueDateInput = document.getElementById('dueDateInput');
    const hoursInput = document.getElementById('hoursInput');

    const taskText = taskInput.value.trim();
    if (taskText === '') {
        taskInput.focus();
        return;
    }

    const task = {
        id: Date.now(),
        text: taskText,
        priority: prioritySelect.value,
        dueDate: dueDateInput.value,
        hours: parseFloat(hoursInput.value) || 2,
        completed: false,
        createdAt: new Date().toISOString(),
        subtasks: []
    };

    tasks.push(task);
    await saveTasks();

    taskInput.value = '';
    hoursInput.value = '2';

    renderTasks();
    updateStats();
}

async function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
   
        if (task.subtasks.length > 0) {
            const allSubtasksCompleted = task.subtasks.every(st => st.completed);
            if (!allSubtasksCompleted) {
            
                alert('Неможливо позначити завдання як виконане, поки всі підзавдання не будуть завершені!');
                return;
            }
        }

        task.completed = !task.completed;
        if (task.completed) {
            task.completedAt = new Date().toISOString();
        } else {
            delete task.completedAt;
        }
        await saveTasks();
        renderTasks();
        updateStats();
    }
}

async function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    await saveTasks();
    renderTasks();
    updateStats();
}

async function addSubtask(taskId, subtaskText) {
    const task = tasks.find(t => t.id === taskId);
    if (task && subtaskText.trim()) {
        const subtask = {
            id: Date.now(),
            text: subtaskText.trim(),
            completed: false
        };
        task.subtasks.push(subtask);
        await saveTasks();
        renderTasks();
        updateStats();
    }
}

async function toggleSubtask(taskId, subtaskId) {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        const subtask = task.subtasks.find(st => st.id === subtaskId);
        if (subtask) {
            subtask.completed = !subtask.completed;
        
            const allSubtasksCompleted = task.subtasks.every(st => st.completed);
            if (allSubtasksCompleted && !task.completed) {
                task.completed = true;
                task.completedAt = new Date().toISOString();
            } else if (!allSubtasksCompleted && task.completed) {
                task.completed = false;
                delete task.completedAt;
            }
            await saveTasks();
            renderTasks();
            updateStats();
        }
    }
}

async function deleteSubtask(taskId, subtaskId) {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        task.subtasks = task.subtasks.filter(st => st.id !== subtaskId);
        await saveTasks();
        renderTasks();
        updateStats();
    }
}

function showAddSubtask(taskId) {
    openSubtaskView(taskId);
}

let currentTaskId = null;

function openSubtaskView(taskId) {

    document.body.classList.add('fade-out');
    setTimeout(() => {
        window.location.href = `dbtask.html?taskId=${taskId}`;
    }, 400);
}







function renderTasks() {
    const taskList = document.getElementById('taskList');
    const taskCount = document.getElementById('taskCount');

    if (tasks.length === 0) {
        taskList.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📋</div>
                <p>Поки що немає завдань. Додайте своє перше завдання!</p>
            </div>
        `;
        taskCount.textContent = '0 завдань';
        return;
    }

    taskCount.textContent = `${tasks.length} ${tasks.length === 1 ? 'завдання' : 'завдань'}`;

  
    const sortedTasks = [...tasks].sort((a, b) => {
        if (a.completed !== b.completed) {
            return a.completed ? 1 : -1;
        }
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

    taskList.innerHTML = sortedTasks.map(task => {
        const dueDate = new Date(task.dueDate);
        const today = new Date();
        const daysUntil = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));

        let dueDateText = '';
        if (daysUntil < 0) {
            dueDateText = `Прострочено на ${Math.abs(daysUntil)} дн.`;
        } else if (daysUntil === 0) {
            dueDateText = 'Сьогодні';
        } else if (daysUntil === 1) {
            dueDateText = 'Завтра';
        } else {
            dueDateText = `Через ${daysUntil} дн.`;
        }

        const priorityLabels = {
            high: 'Високий',
            medium: 'Середній',
            low: 'Низький'
        };

        return `
            <div class="task-item ${task.completed ? 'completed' : ''} fade-in" onclick="openSubtaskView(${task.id})">
                <div class="task-checkbox ${task.completed ? 'checked' : ''}"
                     onclick="event.stopPropagation(); toggleTask(${task.id})"></div>
                <div class="task-content">
                    <div class="task-title">${task.text}</div>
                    <div class="task-meta">
                        <span class="task-badge badge-${task.priority}">${priorityLabels[task.priority]}</span>
                        <span>⏱️ ${task.hours} год.</span>
                        <span>📅 ${dueDateText}</span>
                        ${task.subtasks.length > 0 ? `<span>📋 ${task.subtasks.length} підзавдань</span>` : ''}
                    </div>
                </div>
                <div class="task-actions">
                    <button class="task-delete" onclick="event.stopPropagation(); deleteTask(${task.id})">
                        🗑️
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const totalHours = tasks.filter(t => !t.completed).reduce((sum, t) => sum + t.hours, 0);

    document.getElementById('totalTasks').textContent = total;
    document.getElementById('completedTasks').textContent = completed;
    document.getElementById('pendingTasks').textContent = pending;
    document.getElementById('totalHours').textContent = totalHours.toFixed(1);

  
    calculateWorkload();
}




document.getElementById('taskInput').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        addTask();
    }
});


function linearRegression(X, y) {
    const n = X.length;
    const sumX = X.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = X.reduce((sum, x, i) => sum + x * y[i], 0);
    const sumXX = X.reduce((sum, x) => sum + x * x, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    return { slope, intercept };
}


function randomForestRegression(X, y, nTrees = 10) {
    const trees = [];
    const n = X.length;

    for (let i = 0; i < nTrees; i++) {
     
        const indices = [];
        for (let j = 0; j < n; j++) {
            indices.push(Math.floor(Math.random() * n));
        }
        const X_sample = indices.map(idx => X[idx]);
        const y_sample = indices.map(idx => y[idx]);

     
        const tree = linearRegression(X_sample, y_sample);
        trees.push(tree);
    }

    return trees;
}


function predictRandomForest(trees, featureValue) {
    const predictions = trees.map(tree => tree.slope * featureValue + tree.intercept);
    return predictions.reduce((a, b) => a + b, 0) / predictions.length;
}





function movingAverage(data, windowSize) {
    const result = [];
    for (let i = windowSize - 1; i < data.length; i++) {
        const sum = data.slice(i - windowSize + 1, i + 1).reduce((a, b) => a + b, 0);
        result.push(sum / windowSize);
    }
    return result;
}





function getHistoricalData() {
    const completedTasks = tasks.filter(t => t.completed && t.completedAt);
    const data = completedTasks.map(task => {
        const created = new Date(task.createdAt);
        const completed = new Date(task.completedAt);
        const daysToComplete = (completed - created) / (1000 * 60 * 60 * 24);

        const priorityNum = { low: 1, medium: 2, high: 3 }[task.priority];

        return {
            features: [priorityNum, task.hours],
            target: daysToComplete
        };
    });

    return data;
}


function predictCompletionTime(task) {
    const data = getHistoricalData();
    if (data.length < 3) return null; 

    const X = data.map(d => d.features[0] * 10 + d.features[1]); 
    const y = data.map(d => d.target);

 
    const forest = randomForestRegression(X, y, 10); // 10 trees
    const featureValue = ({ low: 1, medium: 2, high: 3 }[task.priority] * 10 + task.hours);
    const predictedDays = predictRandomForest(forest, featureValue);

    return Math.max(0, predictedDays);
}


function forecastWorkload(days = 7) {
    const completedTasks = tasks.filter(t => t.completed && t.completedAt);
    if (completedTasks.length < 7) return null;

 
    const dailyCompletions = {};
    completedTasks.forEach(task => {
        const date = new Date(task.completedAt).toDateString();
        dailyCompletions[date] = (dailyCompletions[date] || 0) + 1;
    });

    const dates = Object.keys(dailyCompletions).sort();
    const values = dates.map(date => dailyCompletions[date]);

    if (values.length < 3) return null;

  
    const ma = movingAverage(values, Math.min(3, values.length));
    if (ma.length === 0) return null;

    let trend = 0;
    if (ma.length >= 2) {
        trend = ma[ma.length - 1] - ma[ma.length - 2];
    }
    let currentLevel = ma[ma.length - 1];

  
    const forecast = [];
    for (let i = 0; i < days; i++) {
        currentLevel += trend;
        forecast.push(Math.max(0, currentLevel));
    }

    return forecast;
}


function analyzeUserPatterns() {
    const completedTasks = tasks.filter(t => t.completed && t.completedAt);
    if (completedTasks.length < 5) return null;

    const patterns = {
        hourlyProductivity: new Array(24).fill(0),
        dailyProductivity: new Array(7).fill(0),
        priorityEfficiency: { high: [], medium: [], low: [] },
        timeToComplete: [],
        workloadTrends: []
    };

    completedTasks.forEach(task => {
        const completed = new Date(task.completedAt);
        const created = new Date(task.createdAt);
        const hoursToComplete = (completed - created) / (1000 * 60 * 60);

     
        patterns.hourlyProductivity[completed.getHours()]++;

    
        patterns.dailyProductivity[completed.getDay()]++;

    
        patterns.priorityEfficiency[task.priority].push(hoursToComplete);

    
        patterns.timeToComplete.push(hoursToComplete);
    });

   
    patterns.avgCompletionTime = patterns.timeToComplete.reduce((a, b) => a + b, 0) / patterns.timeToComplete.length;
    patterns.priorityAvg = {
        high: patterns.priorityEfficiency.high.reduce((a, b) => a + b, 0) / patterns.priorityEfficiency.high.length || 0,
        medium: patterns.priorityEfficiency.medium.reduce((a, b) => a + b, 0) / patterns.priorityEfficiency.medium.length || 0,
        low: patterns.priorityEfficiency.low.reduce((a, b) => a + b, 0) / patterns.priorityEfficiency.low.length || 0
    };

  
    const maxHourly = Math.max(...patterns.hourlyProductivity);
    patterns.peakHours = patterns.hourlyProductivity
        .map((count, hour) => ({ hour, count }))
        .filter(item => item.count === maxHourly)
        .map(item => item.hour);

  
    const maxDaily = Math.max(...patterns.dailyProductivity);
    patterns.peakDays = patterns.dailyProductivity
        .map((count, day) => ({ day, count }))
        .filter(item => item.count === maxDaily)
        .map(item => item.day);

    return patterns;
}


function generatePlanningTips(patterns, currentTasks) {
    if (!patterns) return 'Зберіть більше даних для персоналізованих рекомендацій.';

    const tips = [];
    const now = new Date();
    const currentHour = now.getHours();
    const currentDay = now.getDay();

   
    if (patterns.peakHours.length > 0) {
        const peakHour = patterns.peakHours[0];
        if (Math.abs(currentHour - peakHour) <= 2) {
            tips.push(`🌟 Зараз ваш пік продуктивності (${peakHour}:00)! Час для складних завдань.`);
        } else {
            tips.push(`💡 Ваші пікові години: ${patterns.peakHours.join(', ')}:00. Плануйте важливі завдання на цей час.`);
        }
    }

  
    const priorities = Object.entries(patterns.priorityAvg).sort(([,a], [,b]) => a - b);
    const fastestPriority = priorities[0][0];
    const slowestPriority = priorities[priorities.length - 1][0];

    if (fastestPriority !== slowestPriority) {
        tips.push(`⚡ Завдання ${fastestPriority} пріоритету виконуються найшвидше (${patterns.priorityAvg[fastestPriority].toFixed(1)} год).`);
    }

 
    const highPriorityTasks = currentTasks.filter(t => t.priority === 'high' && !t.completed);
    if (highPriorityTasks.length > 2) {
        tips.push(`🚨 ${highPriorityTasks.length} завдань високого пріоритету. Розгляньте делегування.`);
    }


    const overdueTasks = currentTasks.filter(t => {
        const due = new Date(t.dueDate);
        return due < now && !t.completed;
    });

    if (overdueTasks.length > 0) {
        tips.push(`⏰ ${overdueTasks.length} прострочених завдань. Перегляньте терміни або пріоритети.`);
    }

  
    const avgTime = patterns.avgCompletionTime;
    const longTasks = currentTasks.filter(t => t.hours > avgTime * 1.5 && !t.completed);
    if (longTasks.length > 0) {
        tips.push(`📏 ${longTasks.length} завдань довші за ваш середній час виконання. Розгляньте розбиття на підзавдання.`);
    }

    return tips.length > 0 ? tips.join(' ') : 'Ваша продуктивність на хорошому рівні! Продовжуйте в тому ж дусі.';
}


function renderWorkloadChart() {
    const ctx = document.getElementById('workloadChart');
    if (!ctx) return;

    const forecast = forecastWorkload(7);
    const patterns = analyzeUserPatterns();

    if (!forecast && !patterns) {
        ctx.style.display = 'none';
        return;
    }

    ctx.style.display = 'block';

    const datasets = [];
    const labels = [];

    
    const today = new Date();
    for (let i = 0; i < 7; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        labels.push(date.toLocaleDateString('uk-UA', { month: 'short', day: 'numeric' }));
    }


    const ctx2d = ctx.getContext('2d');


    if (forecast) {
        const forecastGradient = ctx2d.createLinearGradient(0, 0, 0, 300);
        forecastGradient.addColorStop(0, 'rgba(147, 51, 234, 0.4)'); // Purple
        forecastGradient.addColorStop(0.5, 'rgba(59, 130, 246, 0.3)'); // Blue
        forecastGradient.addColorStop(1, 'rgba(59, 130, 246, 0.05)');

        const forecastGlow = ctx2d.createLinearGradient(0, 0, 0, 300);
        forecastGlow.addColorStop(0, 'rgba(147, 51, 234, 0.6)');
        forecastGlow.addColorStop(1, 'rgba(59, 130, 246, 0.2)');

        datasets.push({
            label: '📈 Прогноз завершення',
            data: forecast,
            borderColor: 'rgba(147, 51, 234, 1)',
            backgroundColor: forecastGradient,
            tension: 0.4,
            fill: true,
            pointBackgroundColor: 'rgba(147, 51, 234, 1)',
            pointBorderColor: '#fff',
            pointBorderWidth: 3,
            pointRadius: 6,
            pointHoverRadius: 8,
            pointHoverBackgroundColor: 'rgba(147, 51, 234, 1)',
            pointHoverBorderColor: '#fff',
            pointHoverBorderWidth: 4,
            shadowColor: 'rgba(147, 51, 234, 0.5)',
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowOffsetY: 4
        });
    }

    // Historical productivity overlay with enhanced styling
    if (patterns) {
        // Create historical data for the last 7 days
        const historicalData = [];
        const completedTasks = tasks.filter(t => t.completed && t.completedAt);

        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            const dateStr = date.toDateString();

            const dayTasks = completedTasks.filter(task => {
                const taskDate = new Date(task.completedAt);
                return taskDate.toDateString() === dateStr;
            });

            historicalData.push(dayTasks.length);
        }

        if (historicalData.some(count => count > 0)) {
            const historicalGradient = ctx2d.createLinearGradient(0, 0, 0, 300);
            historicalGradient.addColorStop(0, 'rgba(16, 185, 129, 0.4)'); // Emerald
            historicalGradient.addColorStop(0.5, 'rgba(34, 197, 94, 0.3)'); // Green
            historicalGradient.addColorStop(1, 'rgba(34, 197, 94, 0.05)');

            datasets.push({
                label: '📊 Історичні дані',
                data: historicalData,
                borderColor: 'rgba(16, 185, 129, 1)',
                backgroundColor: historicalGradient,
                tension: 0.4,
                fill: true,
                pointBackgroundColor: 'rgba(16, 185, 129, 1)',
                pointBorderColor: '#fff',
                pointBorderWidth: 3,
                pointRadius: 5,
                pointHoverRadius: 7,
                pointHoverBackgroundColor: 'rgba(16, 185, 129, 1)',
                pointHoverBorderColor: '#fff',
                pointHoverBorderWidth: 4,
                borderDash: [8, 4],
                shadowColor: 'rgba(16, 185, 129, 0.5)',
                shadowBlur: 8,
                shadowOffsetX: 0,
                shadowOffsetY: 3
            });
        }
    }

    // Set white background for the chart
    ctx.style.backgroundColor = 'white';

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                intersect: false,
                mode: 'index'
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        color: '#333',
                        usePointStyle: true,
                        padding: 20,
                        font: {
                            size: 13,
                            weight: 'bold'
                        },
                        boxWidth: 20,
                        boxHeight: 12
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    titleColor: '#333',
                    bodyColor: '#666',
                    borderColor: 'rgba(147, 51, 234, 0.5)',
                    borderWidth: 2,
                    cornerRadius: 12,
                    displayColors: true,
                    padding: 12,
                    titleFont: {
                        size: 14,
                        weight: 'bold'
                    },
                    bodyFont: {
                        size: 12
                    },
                    callbacks: {
                        title: function(context) {
                            return `📅 ${context[0].label}`;
                        },
                        label: function(context) {
                            const icon = context.datasetIndex === 0 ? '📈' : '📊';
                            return `${icon} ${context.dataset.label}: ${context.parsed.y} завдань`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)',
                        drawBorder: false,
                        lineWidth: 1
                    },
                    ticks: {
                        color: '#333',
                        padding: 15,
                        font: {
                            size: 11
                        },
                        callback: function(value) {
                            return value + ' 📋';
                        }
                    },
                    border: {
                        display: false
                    }
                },
                x: {
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)',
                        drawBorder: false,
                        lineWidth: 1
                    },
                    ticks: {
                        color: '#333',
                        padding: 15,
                        font: {
                            size: 11
                        }
                    },
                    border: {
                        display: false
                    }
                }
            },
            elements: {
                point: {
                    hoverBorderWidth: 4
                },
                line: {
                    borderWidth: 3
                }
            },
            animation: {
                duration: 1500,
                easing: 'easeInOutCubic',
                delay: function(context) {
                    return context.dataIndex * 100;
                }
            }
        }
    });
}


function calculateWorkload() {
    const activeTasks = tasks.filter(t => !t.completed);

    if (activeTasks.length === 0) {
        document.getElementById('workloadPercent').textContent = '0%';
        document.getElementById('workloadBar').style.width = '0%';
        document.getElementById('workloadBar').className = 'meter-fill low';
        document.getElementById('workloadDescription').textContent =
            'Додайте завдання для аналізу завантаженості';
        document.getElementById('prediction').textContent =
            'Система аналізує ваші завдання та прогнозує оптимальне навантаження';
        renderWorkloadChart();
        return;
    }


    let workloadScore = 0;
    const today = new Date();

    activeTasks.forEach(task => {
        const dueDate = new Date(task.dueDate);
        const daysUntil = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));

       
        let score = task.hours * 10;

       
        const priorityMultiplier = {
            high: 1.5,
            medium: 1.0,
            low: 0.7
        };
        score *= priorityMultiplier[task.priority];

       
        if (daysUntil <= 0) {
            score *= 2.0; 
        } else if (daysUntil === 1) {
            score *= 1.5; 
        } else if (daysUntil <= 3) {
            score *= 1.3; 
        } else if (daysUntil <= 7) {
            score *= 1.1; 
        }

        workloadScore += score;
    });

    
    const normalizedScore = Math.min(100, (workloadScore / 100) * 100);

    const workloadBar = document.getElementById('workloadBar');
    const workloadPercent = document.getElementById('workloadPercent');
    const workloadDescription = document.getElementById('workloadDescription');
    const prediction = document.getElementById('prediction');

    workloadPercent.textContent = `${Math.round(normalizedScore)}%`;
    workloadBar.style.width = `${normalizedScore}%`;

   
    let level, description, predictionText;

    if (normalizedScore < 30) {
        level = 'low';
        description = '✅ Низька завантаженість. У вас є час для нових проєктів!';
        predictionText = 'Чудово! Ваше навантаження оптимальне. Можете спокійно приймати нові завдання.';
    } else if (normalizedScore < 60) {
        level = 'medium';
        description = '⚡ Помірна завантаженість. Тримайте темп і все буде добре!';
        predictionText = 'Навантаження середнє. Рекомендуємо зосередитися на поточних завданнях перед додаванням нових.';
    } else if (normalizedScore < 85) {
        level = 'high';
        description = '⚠️ Висока завантаженість. Розгляньте можливість перерозподілу завдань.';
        predictionText = 'Увага! Високе навантаження. Спробуйте делегувати деякі завдання або перенести терміни.';
    } else {
        level = 'high';
        description = '🚨 Критична завантаженість! Необхідно термінове перепланування.';
        predictionText = 'Критичне навантаження! Рекомендуємо терміново переглянути пріоритети та можливість відкладення деяких завдань.';
    }

    workloadBar.className = `meter-fill ${level}`;
    workloadDescription.textContent = description;

    
    const forecast = forecastWorkload(7);
    const patterns = analyzeUserPatterns();
    const intelligentTips = generatePlanningTips(patterns, activeTasks);

    if (forecast) {
        const totalPredictedCompletions = forecast.reduce((a, b) => a + b, 0);
        predictionText += ` 🤖 ML прогноз: ${Math.round(totalPredictedCompletions)} завдань буде завершено за тиждень.`;
    }

    // Add intelligent planning tips
    if (intelligentTips) {
        predictionText += ` ${intelligentTips}`;
    } else {
        predictionText += ' Зберіть більше даних для персоналізованих рекомендацій ML.';
    }

    prediction.textContent = predictionText;

    // Додаткова аналітика
    const highPriorityCount = activeTasks.filter(t => t.priority === 'high').length;
    const overdueCount = activeTasks.filter(t => {
        const dueDate = new Date(t.dueDate);
        return dueDate < today;
    }).length;

    if (overdueCount > 0) {
        prediction.textContent += ` У вас ${overdueCount} прострочених завдань!`;
    } else if (highPriorityCount > 3) {
        prediction.textContent += ` Зверніть увагу: ${highPriorityCount} завдань з високим пріоритетом.`;
    }

    // Якщо завантаженість висока — запропонувати декомпозицію задач за допомогою ШІ
    if (normalizedScore >= 60) {
        suggestAIShardTasks(activeTasks, normalizedScore);
    }

    renderWorkloadChart();
}

//  AI 
const AI_CONFIG = {
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    model: 'llama-3.3-70b-versatile'
};

const API_KEY = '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';
function getApiKey() {
    return API_KEY;
}

function buildContextSummary(activeTasks) {
    const byPriority = (p) => activeTasks.filter(t => t.priority === p).map(t => ({
        id: t.id,
        text: t.text,
        hours: t.hours,
        dueDate: t.dueDate,
        subtasks: t.subtasks?.map(st => st.text) || []
    }));
    return {
        total: activeTasks.length,
        high: byPriority('high'),
        medium: byPriority('medium'),
        low: byPriority('low')
    };
}

function renderAISuggestionBanner(html) {

    let backdrop = document.getElementById('ai-modal-backdrop');
    let modal = document.getElementById('ai-modal');

    if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.id = 'ai-modal-backdrop';
        Object.assign(backdrop.style, {
            position: 'fixed', inset: '0', background: 'rgba(0,0,0,0.55)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
            backdropFilter: 'blur(2px)'
        });
        document.body.appendChild(backdrop);

 
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) closeAIModal();
        });
    }

    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'ai-modal';
        Object.assign(modal.style, {
            width: 'min(760px, 92vw)', maxHeight: '80vh', overflow: 'auto',
            borderRadius: '16px', boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
            background: 'linear-gradient(180deg, #0f172a 0%, #111827 100%)',
            color: '#e5e7eb', border: '1px solid rgba(168,85,247,0.35)',
            padding: '0'
        });
        backdrop.appendChild(modal);

        const header = document.createElement('div');
        Object.assign(header.style, {
            padding: '14px 18px', borderBottom: '1px solid rgba(148,163,184,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            position: 'sticky', top: 0, background: 'rgba(17,24,39,0.9)', backdropFilter: 'blur(6px)'
        });
        header.innerHTML = '<div style="font-weight:700;display:flex;gap:8px;align-items:center">🤖 AI помічник: декомпозиція задач</div>'+
                           '<button id="ai-modal-close" style="background:#1f2937;color:#e5e7eb;border:1px solid #334155;border-radius:10px;padding:6px 10px;cursor:pointer">Закрити</button>';
        modal.appendChild(header);
        document.getElementById('ai-modal-close').addEventListener('click', closeAIModal);

        const content = document.createElement('div');
        content.id = 'ai-modal-content';
        Object.assign(content.style, { padding: '16px 18px' });
        modal.appendChild(content);

        const footer = document.createElement('div');
        Object.assign(footer.style, {
            padding: '12px 18px', borderTop: '1px solid rgba(148,163,184,0.15)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#cbd5e1'
        });
        footer.innerHTML = '<span>Порада: ви можете додати всі підзадачі і відредагувати їх пізніше.</span>'+
                           '<button id="ai-modal-close-2" style="background:#7c3aed;color:white;border:none;border-radius:10px;padding:8px 14px;cursor:pointer">Зрозуміло</button>';
        modal.appendChild(footer);
        document.getElementById('ai-modal-close-2').addEventListener('click', closeAIModal);
    }

    const contentEl = document.getElementById('ai-modal-content');
    contentEl.innerHTML = html;

 
    lastAIModalHtml = html;
    ensureAIFab();
}

function closeAIModal() {
    const backdrop = document.getElementById('ai-modal-backdrop');
    const modal = document.getElementById('ai-modal');
    if (!backdrop || !modal) return;

    modal.style.transform = 'scale(0.98) translateY(6px)';
    modal.style.opacity = '0';
    backdrop.style.background = 'rgba(0,0,0,0)';
    setTimeout(() => {
        backdrop.style.display = 'none';
        
        modal.style.transform = '';
        modal.style.opacity = '';
        backdrop.style.background = 'rgba(0,0,0,0.55)';
    }, 180);
}


let lastAIModalHtml = '';
let lastAISuggestions = [];

function ensureAIFab() {
    let style = document.getElementById('ai-fab-style');
    if (!style) {
        style = document.createElement('style');
        style.id = 'ai-fab-style';
        style.textContent = `
        @keyframes ai-fab-pulse { 0%{box-shadow:0 0 0 0 rgba(124,58,237,0.6)} 70%{box-shadow:0 0 0 18px rgba(124,58,237,0)} 100%{box-shadow:0 0 0 0 rgba(124,58,237,0)} }
        `;
        document.head.appendChild(style);
    }
    let fab = document.getElementById('ai-fab');
    if (!fab) {
        fab = document.createElement('button');
        fab.id = 'ai-fab';
        Object.assign(fab.style, {
            position: 'fixed', right: '22px', bottom: '24px', width: '58px', height: '58px',
            borderRadius: '50%', border: '1px solid rgba(168,85,247,0.5)',
            background: 'radial-gradient(100% 100% at 50% 0%, #7c3aed 0%, #6d28d9 60%, #111827 100%)',
            color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer', zIndex: 1001, boxShadow: '0 10px 24px rgba(0,0,0,0.3)',
            animation: 'ai-fab-pulse 2s ease-out 1'
        });
        fab.title = 'AI Help';
        fab.innerHTML = '<span style="font-size:22px">🤖</span>';
        fab.addEventListener('click', openAIModal);
        document.body.appendChild(fab);
    }
}

function openAIModal() {
    const backdrop = document.getElementById('ai-modal-backdrop');
    const modal = document.getElementById('ai-modal');
    const contentEl = document.getElementById('ai-modal-content');
    if (!backdrop || !modal || !contentEl) return;
    if (lastAIModalHtml) contentEl.innerHTML = lastAIModalHtml;
  
    bindAIModalActions();
    backdrop.style.display = 'flex';
   
    modal.style.opacity = '0';
    modal.style.transform = 'scale(0.95) translateY(12px)';
    requestAnimationFrame(() => {
        modal.style.transition = 'transform 180ms ease, opacity 180ms ease';
        backdrop.style.transition = 'background 180ms ease';
        modal.style.opacity = '1';
        modal.style.transform = 'scale(1) translateY(0)';
        backdrop.style.background = 'rgba(0,0,0,0.55)';
        setTimeout(() => {
            modal.style.transition = '';
            backdrop.style.transition = '';
        }, 200);
    });
}


function bindAIModalActions() {
    const root = document.getElementById('ai-modal-content');
    if (!root || root.dataset.bound === '1') return;
    root.dataset.bound = '1';

    root.addEventListener('click', async (e) => {
        const btnSel = (sel) => e.target.closest(sel);

        const applyBtn = btnSel('.ai-apply-btn');
        const applySugAllBtn = btnSel('.ai-apply-sug-all');
        const applyAllBtn = btnSel('#ai-apply-all');

        if (applyBtn) {
            const tid = Number(applyBtn.getAttribute('data-apply'));
            const sidx = Number(applyBtn.getAttribute('data-idx'));
            const container = applyBtn.closest('.ai-suggestion');
            const checks = Array.from(container.querySelectorAll('.ai-subtask-checkbox'));
            const selected = checks.filter(c => c.checked).map(c => Number(c.getAttribute('data-subindex')));
            const s = lastAISuggestions[sidx];
            if (!s) return;
            const toAdd = selected.length ? selected.map(i => s.subtasks[i]) : s.subtasks;
            for (const st of toAdd) await addSubtask(tid, st.text);
            applyBtn.disabled = true;
            applyBtn.textContent = 'Додано';
            return;
        }

        if (applySugAllBtn) {
            const sidx = Number(applySugAllBtn.getAttribute('data-apply-all-sug'));
            const s = lastAISuggestions[sidx];
            if (!s) return;
            for (const st of s.subtasks) await addSubtask(s.taskId, st.text);
            applySugAllBtn.disabled = true;
            applySugAllBtn.textContent = 'Додано';
            return;
        }

        if (applyAllBtn) {
            for (const s of lastAISuggestions) {
                for (const st of s.subtasks) await addSubtask(s.taskId, st.text);
            }
            applyAllBtn.disabled = true;
            applyAllBtn.textContent = 'Додано';
            return;
        }
    });
}


function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function tokenizeUA(text) {
    return String(text || '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .split(/\s+/)
        .filter(w => w.length >= 2);
}

function jaccardSimilarity(a, b) {
    const A = new Set(tokenizeUA(a));
    const B = new Set(tokenizeUA(b));
    if (A.size === 0 || B.size === 0) return 0;
    let inter = 0;
    for (const t of A) if (B.has(t)) inter++;
    const uni = A.size + B.size - inter;
    return inter / uni;
}

function bestMatchTaskId(taskText, candidates) {
    let best = { id: undefined, score: -1 };
    for (const t of candidates) {
        const s = jaccardSimilarity(taskText, t.text);
        if (s > best.score) best = { id: t.id, score: s };
    }
    return best.score >= 0.28 ? best.id : undefined; // поріг подібності
}

function sanitizeSubtasks(items) {
    const out = [];
    const seen = new Set();
    const blacklist = /(taskid|subtasks|```|^\{|^\}|^\[|^\]|^#+|^\*\*|\"taskId\"|\"subtasks\")/i;
    const isMeaningful = (s) => {
        const txt = String(s || '').trim();
        if (txt.length < 4) return false;
        if (blacklist.test(txt)) return false;
        // уникаємо надто загальних фраз
        const generic = ['план підзадач', 'ці підзадачі допоможуть', 'для найбільш критичних завдань'];
        if (generic.some(g => txt.toLowerCase().includes(g))) return false;
        return true;
    };

    for (const it of items || []) {
        const text = (typeof it === 'string') ? it : it.text;
        if (!isMeaningful(text)) continue;
        const key = text.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ text });
        if (out.length >= 12) break;
    }
    return out;
}

function parseSubtasksFromAI(text) {

    try {
        const json = JSON.parse(text);
        if (Array.isArray(json)) return json;
        if (json.subtasks && Array.isArray(json.subtasks)) return json.subtasks;
    } catch(_) {}

    const lines = text.split(/\n|\r/).map(l => l.trim()).filter(Boolean);
    const items = [];
    for (const l of lines) {
        const m = l.match(/^[-*•\d+).\s]*(.{3,})$/);
        if (m) items.push({ text: m[1].trim(), hours: undefined });
    }
    return items.slice(0, 12);
}

async function suggestAIShardTasks(activeTasks, score) {
    const apiKey = getApiKey();
    if (!apiKey) {
        renderAISuggestionBanner('🔒 Додайте API ключ у localStorage під ключем GROQ_API_KEY, щоб отримувати AI-підказки.');
        return;
    }

    const context = buildContextSummary(activeTasks);
    const system = 'Ти помічник з керування завданнями українською. Коли навантаження високе, пропонуй декомпозицію задач з урахуванням пріоритету, дедлайнів, годин і вже існуючих підзадач. ВІДПОВІДАЙ ТІЛЬКИ JSON БЕЗ ЖОДНОГО ДОДАТКОВОГО ТЕКСТУ, Б��З MARKDOWN. Схема відповіді: [{"taskId"?:number, "taskText"?:string, "subtasks":[{"text":string, "hours"?:number}]}]. Поверни 1-3 елементи, для кожного 3-8 чітких, дієслівних підзадач. Жодних пояснень, лише валідний JSON.';
    const user = `Навантаження: ${Math.round(score)}%\nКонтекст активних задач:\n${JSON.stringify(context, null, 2)}\nІнструкції: 1) Обери 1-3 найбільш критичні задачі. 2) Для кожної поверни 3-8 конкретних підзадач (короткі дії). 3) Використовуй taskId якщо він є у контексті, або taskText для точного збігу. 4) ЖОДНОГО тексту поза JSON.`;

    try {
        const res = await fetch(AI_CONFIG.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: AI_CONFIG.model,
                messages: [
                    { role: 'system', content: system },
                    { role: 'user', content: user }
                ],
                temperature: 0.3,
                max_tokens: 800
            })
        });
        if (!res.ok) throw new Error('AI HTTP ' + res.status);
        const data = await res.json();
        let content = data.choices?.[0]?.message?.content || '';

    
        const fence = content.match(/```(?:json)?\s*([\s\S]*?)```/i);
        if (fence && fence[1]) content = fence[1];


        let suggestions = [];
        try {
            const parsed = JSON.parse(content);
            suggestions = Array.isArray(parsed) ? parsed : [parsed];
        } catch (_) {
            suggestions = content.split(/\n\n+/).map(block => {
                const subs = parseSubtasksFromAI(block);
                return { taskId: undefined, subtasks: subs };
            }).filter(s => s.subtasks?.length);
        }

      
        const suggestionsNorm = suggestions.map(s => {
            let tgtId;
            if (s.taskId && tasks.some(t => t.id === s.taskId)) {
                tgtId = s.taskId;
            } else if (s.taskText) {
                tgtId = bestMatchTaskId(s.taskText, activeTasks);
            }
            if (!tgtId && activeTasks.length) tgtId = activeTasks[0].id;
            const subtasks = sanitizeSubtasks(s.subtasks || []);
            return { taskId: tgtId, subtasks };
        }).filter(s => s.taskId && s.subtasks.length);

        if (!suggestionsNorm.length) {
            renderAISuggestionBanner('<div style="color:#eab308">ШІ не зміг побудувати підзадачі. Спробуйте ще раз.</div>');
            return;
        }

       
        const headerBar = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <div style="color:#c4b5fd">AI пропонує декомпозицію завдань (виберіть підзадачі або додайте всі):</div>
            <button id="ai-apply-all" style="background:#7c3aed;color:#fff;border:none;border-radius:10px;padding:8px 12px;cursor:pointer">Додати всі</button>
        </div>`;

        const html = headerBar + suggestionsNorm.slice(0,3).map((s, idx) => {
            const targetId = s.taskId;
            const task = tasks.find(t=>t.id===targetId);
            const list = (s.subtasks||[]).map((st, i) => `
                <li style="margin:6px 0;list-style:none">
                    <label style="display:flex;gap:8px;align-items:flex-start">
                        <input type="checkbox" class="ai-subtask-checkbox" data-apply="${targetId}" data-idx="${idx}" data-subindex="${i}">
                        <span>${escapeHtml(st.text)}</span>
                    </label>
                </li>`).join('');
            return `<div class="ai-suggestion" data-idx="${idx}" style="margin-bottom:12px;border:1px solid #334155;border-radius:12px;padding:10px">
                <div style="font-weight:700;margin-bottom:4px">🧩 Пропозиція #${idx+1} для: ${escapeHtml(task?task.text:'(задача)')}</div>
                <ul style="padding-left:0">${list}</ul>
                <div style="display:flex;gap:8px">
                    <button data-apply="${targetId}" data-idx="${idx}" class="ai-apply-btn" style="background:#22c55e;color:#0f172a;border:none;border-radius:10px;padding:6px 10px;cursor:pointer">Додати вибрані</button>
                    <button data-apply-all-sug="${idx}" class="ai-apply-sug-all" style="background:#3b82f6;color:#fff;border:none;border-radius:10px;padding:6px 10px;cursor:pointer">Додати всі з пропозиції</button>
                </div>
            </div>`;
        }).join('');

        renderAISuggestionBanner(`<div style="display:flex;flex-direction:column;gap:12px">${html}</div>`);

       
        lastAISuggestions = suggestionsNorm;
        bindAIModalActions();

    } catch (err) {
        console.error('AI suggestion error:', err);
        renderAISuggestionBanner('⚠️ Не вдалося отримати AI-пропозиції. Перевірте ключ або спробуйте пізніше.');
    }
}


initDB();
