// API_BASE is defined in api.js (loaded first)
// Functions using API_BASE will use window.API_BASE

const state = {
  energyData: Array.from({ length: 12 }, (_, i) => ({ x: i, y: 360 + Math.random() * 80 })),
  anomalyData: Array.from({ length: 12 }, (_, i) => ({ x: i, y: Math.random() * 0.6 })),
  efficiencyData: Array.from({ length: 12 }, (_, i) => ({ x: i, y: 72 + Math.random() * 12 })),
};

const setYear = () => {
  const year = document.getElementById("currentYear");
  if (year) {
    year.textContent = new Date().getFullYear();
  }
};

const setActiveNav = () => {
  const page = document.body.dataset.page;
  document.querySelectorAll(".nav-link").forEach((link) => {
    if (page && link.getAttribute("href").includes(page === "home" ? "index" : page)) {
      link.classList.add("active");
    }
  });
};

const setTheme = (theme) => {
  if (theme === "light") {
    document.documentElement.setAttribute("data-theme", "light");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
};

const initThemeToggle = () => {
  const toggle = document.getElementById("themeToggle");
  if (!toggle) return;
  const saved = localStorage.getItem("gg-theme") || "dark";
  setTheme(saved === "light" ? "light" : "dark");
  toggle.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
    localStorage.setItem("gg-theme", next);
    setTheme(next);
  });
};

const updateSensorCards = async () => {
  try {
    const data = await apiCall('/sensor-data');

    const setValue = (id, value, suffix = "") => {
      const el = document.getElementById(id);
      if (el) el.textContent = `${value}${suffix}`;
    };

    setValue("tempValue", data.temperature.toFixed(1), "°C");
    setValue("vibrationValue", data.vibration.toFixed(3), " mm/s");
    setValue("powerValue", Math.round(data.power_kw), " kW");
    setValue("efficiencyValue", Math.round(data.efficiency), "%");

    const updateBadge = (id, value, threshold) => {
      const badge = document.getElementById(id);
      if (!badge) return;
      if (value >= threshold.high) {
        badge.className = "badge critical";
        badge.textContent = "Critical";
      } else if (value >= threshold.mid) {
        badge.className = "badge warning";
        badge.textContent = "Warning";
      } else {
        badge.className = "badge normal";
        badge.textContent = "Normal";
      }
    };

    updateBadge("tempBadge", data.temperature, { mid: 82, high: 88 });
    updateBadge("vibrationBadge", data.vibration, { mid: 0.46, high: 0.52 });
    updateBadge("powerBadge", data.power_kw, { mid: 440, high: 470 });
    updateBadge("efficiencyBadge", 100 - data.efficiency, { mid: 20, high: 30 });
    
    // Update energy chart with actual power data
    if (state.energyData.length > 0) {
      state.energyData.shift();
      const lastX = state.energyData.length > 0 ? state.energyData[state.energyData.length - 1].x : 0;
      state.energyData.push({ x: lastX + 1, y: data.power_kw });
    }
  } catch (err) {
    console.error("Failed to fetch sensor data:", err);
  }
};

const lineChart = (ctx, label, data, color) => {
  if (!ctx || !window.Chart) return null;
  
  // Create gradient
  const gradient = ctx.getContext('2d').createLinearGradient(0, 0, 0, ctx.height);
  gradient.addColorStop(0, `${color}66`);
  gradient.addColorStop(0.5, `${color}33`);
  gradient.addColorStop(1, `${color}00`);
  
  return new Chart(ctx, {
    type: "line",
    data: {
      labels: data.map((d) => d.x),
      datasets: [
        {
          label,
          data: data.map((d) => d.y),
          borderColor: color,
          backgroundColor: gradient,
          tension: 0.4,
          fill: true,
          pointRadius: 0,
          pointHoverRadius: 6,
          pointHoverBackgroundColor: color,
          pointHoverBorderColor: '#fff',
          pointHoverBorderWidth: 2,
          borderWidth: 2.5,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        intersect: false,
        mode: 'index',
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          padding: 12,
          cornerRadius: 12,
          titleColor: '#f1f5f9',
          bodyColor: '#94a3b8',
          borderColor: color,
          borderWidth: 1,
          displayColors: false,
          callbacks: {
            title: (items) => `Time: ${items[0].label}`,
            label: (item) => `${label}: ${item.parsed.y.toFixed(2)}`,
          }
        }
      },
      scales: {
        x: { 
          display: false,
          grid: { display: false }
        },
        y: { 
          ticks: { 
            color: "#94a3b8",
            font: { size: 11 },
            padding: 8
          }, 
          grid: { 
            color: "rgba(148,163,184,0.08)",
            drawBorder: false
          },
          border: { display: false }
        },
      },
      animation: {
        duration: 750,
        easing: 'easeInOutQuart',
      }
    },
  });
};

const initCharts = () => {
  const energyCtx = document.getElementById("energyChart");
  const anomalyCtx = document.getElementById("anomalyChart");
  const efficiencyCtx = document.getElementById("efficiencyChart");
  const riskCtx = document.getElementById("riskChart");
  const outlierCtx = document.getElementById("outlierChart");

  const charts = [];
  if (energyCtx) charts.push(lineChart(energyCtx, "Energy", state.energyData, "#22c55e"));
  if (anomalyCtx) charts.push(lineChart(anomalyCtx, "Anomaly", state.anomalyData, "#f97316"));
  if (efficiencyCtx) charts.push(lineChart(efficiencyCtx, "Efficiency", state.efficiencyData, "#0ea5e9"));
  if (riskCtx) charts.push(lineChart(riskCtx, "Risk", state.anomalyData, "#f43f5e"));
  if (outlierCtx) charts.push(lineChart(outlierCtx, "Outlier", state.energyData, "#38bdf8"));

  return charts.filter(Boolean);
};

const shiftData = (arr, base, variance, min = 0, max = 100) => {
  arr.shift();
  const value = Math.min(max, Math.max(min, base + (Math.random() - 0.5) * variance));
  arr.push({ x: arr[arr.length - 1].x + 1, y: value });
};

const updateCharts = async (charts) => {
  try {
    if (!charts || charts.length === 0) {
      console.warn("No charts available to update");
      return;
    }
    
    const anomalyData = await apiCall('/anomaly-score');
    
    // Update anomaly data with API response
    shiftData(state.anomalyData, anomalyData.score, 0, 0.05, 0.9);
    
    // Simulate efficiency data locally
    shiftData(state.efficiencyData, 80, 10, 60, 96);

    charts.forEach((chart, index) => {
      if (!chart) return;
      const dataset = chart.data.datasets[0];
      const source = [state.energyData, state.anomalyData, state.efficiencyData, state.anomalyData, state.energyData][index];
      if (!source) return;
      dataset.data = source.map((d) => d.y);
      chart.data.labels = source.map((d) => d.x);
      chart.update();
    });
    
    // Update dashboard summary
    await updateDashboardSummary();
  } catch (err) {
    console.error("Failed to update charts:", err);
  }
};

const initChat = () => {
  const send = document.getElementById("sendChat");
  const input = document.getElementById("chatInput");
  const windowEl = document.getElementById("chatWindow");
  const typingIndicator = document.getElementById("typingIndicator");
  const latencyEl = document.getElementById("chatLatency");
  const messageCountEl = document.getElementById("messageCount");
  
  if (!send || !input || !windowEl) return;

  let messageCount = 0;

  const updateMessageCount = () => {
    messageCount++;
    if (messageCountEl) messageCountEl.textContent = messageCount;
  };

  const showTypingIndicator = () => {
    if (typingIndicator) {
      typingIndicator.style.display = "flex";
    }
  };

  const hideTypingIndicator = () => {
    if (typingIndicator) {
      typingIndicator.style.display = "none";
    }
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      windowEl.scrollTop = windowEl.scrollHeight;
    }, 50);
  };

  const addMessage = (text, type, meta) => {
    const msg = document.createElement("div");
    msg.className = `message ${type}`;
    
    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = type === "user" ? "👤" : "🤖";
    
    const content = document.createElement("div");
    content.className = "message-content";
    
    const p = document.createElement("p");
    p.textContent = text;
    content.appendChild(p);
    
    if (meta) {
      const metaEl = document.createElement("span");
      metaEl.className = "meta";
      metaEl.textContent = meta;
      content.appendChild(metaEl);
    }
    
    msg.appendChild(avatar);
    msg.appendChild(content);
    windowEl.appendChild(msg);
    
    updateMessageCount();
    scrollToBottom();
  };

  const sendMessage = async (message) => {
    if (!message.trim()) return;
    
    addMessage(message, "user");
    input.value = "";
    send.disabled = true;
    showTypingIndicator();
    
    const startTime = performance.now();
    
    try {
      const data = await apiCall('/chat', {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      
      const latency = Math.round(performance.now() - startTime);
      if (latencyEl) latencyEl.textContent = `${latency} ms`;
      
      setTimeout(() => {
        hideTypingIndicator();
        addMessage(
          data.answer,
          "bot",
          `Confidence: ${Math.round(data.confidence * 100)}% · ${data.citations.join(", ")}`
        );
      }, 400);
    } catch (err) {
      console.error("Chat error:", err);
      hideTypingIndicator();
      addMessage("Error connecting to assistant. Please try again.", "bot", "Connection failed");
    }
  };

  // Enable/disable send button based on input
  input.addEventListener("input", () => {
    send.disabled = !input.value.trim();
  });

  // Send on button click
  send.addEventListener("click", () => {
    sendMessage(input.value.trim());
  });

  // Send on Enter key
  input.addEventListener("keypress", (e) => {
    if (e.key === "Enter" && !send.disabled) {
      sendMessage(input.value.trim());
    }
  });

  // Handle suggestion chips
  const suggestions = document.querySelectorAll(".suggestion-chip");
  suggestions.forEach((chip) => {
    chip.addEventListener("click", () => {
      const question = chip.getAttribute("data-question");
      input.value = question;
      send.disabled = false;
      input.focus();
      // Auto-send after a short delay
      setTimeout(() => {
        sendMessage(question);
      }, 300);
    });
  });

  // Update live metrics in side panel
  const updateLiveMetrics = async () => {
    try {
      const data = await apiCall('/sensor-data');
      
      const miniTemp = document.getElementById("miniTemp");
      const miniVib = document.getElementById("miniVib");
      const miniPower = document.getElementById("miniPower");
      
      if (miniTemp) miniTemp.textContent = `${data.temperature.toFixed(1)}°C`;
      if (miniVib) miniVib.textContent = `${data.vibration.toFixed(3)} mm/s`;
      if (miniPower) miniPower.textContent = `${Math.round(data.power_kw)} kW`;
    } catch (err) {
      console.error("Failed to update live metrics:", err);
    }
  };

  // Update metrics every 3 seconds
  if (document.body.dataset.page === "assistant") {
    updateLiveMetrics();
    setInterval(updateLiveMetrics, 3000);
  }
};

const initLiveStatus = async () => {
  const status = document.getElementById("liveStatus");
  if (!status) return;
  
  try {
    const data = await apiCall('/sensor-data');
    if (data) {
      status.textContent = "Live via API";
      status.style.background = "rgba(34, 197, 94, 0.2)";
      status.style.color = "var(--secondary)";
    }
  } catch (err) {
    status.textContent = "API Offline";
    status.style.background = "rgba(239, 68, 68, 0.2)";
    status.style.color = "#ef4444";
  }
};

const updateDashboardSummary = async () => {
  try {
    const data = await apiCall('/dashboard-summary');
    
    const healthEl = document.getElementById("streamHealth");
    if (healthEl) {
      healthEl.textContent = data.stream_health.charAt(0).toUpperCase() + data.stream_health.slice(1);
      healthEl.style.color = 
        data.stream_health === "critical" ? "#ef4444" :
        data.stream_health === "degraded" ? "#f97316" : "var(--secondary)";
    }
    
    const spikeEl = document.getElementById("spikeEvents");
    if (spikeEl) {
      spikeEl.textContent = `${data.spike_events} in last session`;
    }
    
    const noteEl = document.querySelector(".insight:nth-child(3) p");
    if (noteEl) {
      noteEl.textContent = data.operator_note;
    }
  } catch (err) {
    console.error("Failed to fetch dashboard summary:", err);
  }
};

const updatePredictions = async () => {
  try {
    const data = await apiCall('/predict-failure');
    
    // Update gauges
    const healthGauge = document.querySelector(".prediction-card:nth-child(1) .gauge");
    if (healthGauge) {
      healthGauge.setAttribute("data-value", Math.round(data.health_score));
      healthGauge.style.background = `linear-gradient(90deg, rgba(34, 197, 94, 0.25) ${data.health_score}%, rgba(34, 197, 94, 0.05) ${data.health_score}%)`;
    }
    
    const failureGauge = document.querySelector(".prediction-card:nth-child(2) .gauge");
    if (failureGauge) {
      const prob = Math.round(data.failure_probability * 100);
      failureGauge.setAttribute("data-value", prob);
      failureGauge.style.background = `linear-gradient(90deg, rgba(249, 115, 22, 0.25) ${prob}%, rgba(249, 115, 22, 0.05) ${prob}%)`;
    }
    
    // Update RUL
    const rulEl = document.querySelector(".rul");
    if (rulEl) {
      rulEl.textContent = `${data.remaining_useful_life_days} days`;
    }
    
    // Update recommendations
    const recList = document.querySelector(".recommendations");
    if (recList) {
      recList.innerHTML = data.recommendations.map(r => `<li>${r}</li>`).join("");
    }
    
    // Update hints
    const healthHint = document.querySelector(".prediction-card:nth-child(1) .hint");
    if (healthHint) {
      healthHint.textContent = data.health_score > 80 ? "Healthy" : data.health_score > 60 ? "Fair" : "Critical";
    }
    
    const failureHint = document.querySelector(".prediction-card:nth-child(2) .hint");
    if (failureHint) {
      const prob = data.failure_probability;
      failureHint.textContent = prob < 0.3 ? "Low risk" : prob < 0.6 ? "Moderate risk" : "High risk";
    }
  } catch (err) {
    console.error("Failed to fetch predictions:", err);
  }
};

document.addEventListener("DOMContentLoaded", () => {
  setYear();
  setActiveNav();
  initThemeToggle();
  initChat();
  initLiveStatus();

  // Initialize notification system
  const notifications = new NotificationSystem();
  window.notifications = notifications;

  // Server health monitoring
  let lastHealthStatus = true;
  const updateServerStatus = async () => {
    const isHealthy = await checkServerHealth();
    const statusPill = document.getElementById('liveStatus');
    
    if (isHealthy !== lastHealthStatus) {
      lastHealthStatus = isHealthy;
      if (isHealthy) {
        if (statusPill) statusPill.textContent = 'Live via API';
        if (lastHealthStatus !== true) {
          notifications.success('Server connection restored', 3000);
        }
      } else {
        if (statusPill) {
          statusPill.textContent = 'Connection Lost';
          statusPill.style.backgroundColor = '#ef4444';
        }
        notifications.error('Server connection lost. Retrying...', 0);
      }
    }
  };
  
  // Check server health every 5 seconds
  setInterval(updateServerStatus, 5000);
  updateServerStatus(); // Initial check

  // Header scroll effect
  let lastScroll = 0;
  const header = document.querySelector('.site-header');
  window.addEventListener('scroll', () => {
    const currentScroll = window.pageYOffset;
    if (currentScroll > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
    lastScroll = currentScroll;
  });

  const charts = initCharts();
  const page = document.body.dataset.page;
  
  // Track previous anomaly state for notifications
  let previousAnomalyStatus = null;
  let criticalAlertShown = false;
  
  if (page === "dashboard") {
    updateSensorCards();
    updateDashboardSummary();
    
    setInterval(async () => {
      await updateSensorCards();
      await updateCharts(charts);
      
      // Check for anomaly status changes
      try {
        const anomalyData = await apiCall('/anomaly-score');
        
        if (previousAnomalyStatus && anomalyData.status !== previousAnomalyStatus) {
          if (anomalyData.status === 'critical' && !criticalAlertShown) {
            notifications.critical(`Critical anomaly detected! Score: ${(anomalyData.score * 100).toFixed(1)}%`, 6000);
            criticalAlertShown = true;
          } else if (anomalyData.status === 'warning' && previousAnomalyStatus === 'normal') {
            notifications.warning(`Equipment entering warning state. Monitor closely.`, 5000);
          } else if (anomalyData.status === 'normal' && previousAnomalyStatus !== 'normal') {
            notifications.success(`System returned to normal operation.`, 4000);
            criticalAlertShown = false;
          }
        }
        previousAnomalyStatus = anomalyData.status;
      } catch (err) {
        console.error('Anomaly check failed:', err);
      }
    }, 2500);
    
    // Welcome notification
    setTimeout(() => {
      notifications.info('Live monitoring active. Real-time data streaming.', 3000);
    }, 1000);
  } else if (page === "predictions") {
    updatePredictions();
    
    setInterval(async () => {
      await updatePredictions();
      
      // Check failure probability
      try {
        const data = await apiCall('/predict-failure');
        
        if (data.failure_probability > 0.7 && data.remaining_useful_life_days < 15) {
          notifications.critical(`High failure risk! RUL: ${data.remaining_useful_life_days} days`, 0);
        }
      } catch (err) {
        console.error('Prediction check failed:', err);
      }
    }, 3000);
    
    setTimeout(() => {
      notifications.info('ML prediction models active.', 3000);
    }, 1000);
  } else if (page === "assistant") {
    setTimeout(() => {
      notifications.success('AI Assistant ready. Context-aware support enabled.', 3000);
    }, 1000);
  } else if (page === "home") {
    setTimeout(() => {
      notifications.info('Welcome to GreenGuard AI Platform', 3000);
    }, 800);
  }
  
  // Global error handling
  window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    notifications.error('Connection issue detected. Retrying...', 4000);
  });
  
  // Dashboard controls
  const refreshBtn = document.getElementById('refreshData');
  const exportBtn = document.getElementById('exportData');
  
  if (refreshBtn) {
    refreshBtn.addEventListener('click', async () => {
      refreshBtn.disabled = true;
      refreshBtn.innerHTML = '<span>⟳</span> Refreshing...';
      
      await updateSensorCards();
      await updateCharts(charts);
      await updateDashboardSummary();
      
      notifications.success('Data refreshed successfully', 2000);
      
      setTimeout(() => {
        refreshBtn.disabled = false;
        refreshBtn.innerHTML = '<span>⟳</span> Refresh';
      }, 1000);
    });
  }
  
  if (exportBtn) {
    exportBtn.addEventListener('click', async () => {
      try {
        const [sensorData, anomalyData, summary] = await Promise.all([
          apiCall('/sensor-data'),
          apiCall('/anomaly-score'),
          apiCall('/dashboard-summary')
        ]);
        
        const csv = [
          ['Metric', 'Value', 'Status'],
          ['Temperature (°C)', sensorData.temperature, 'N/A'],
          ['Vibration (mm/s)', sensorData.vibration, 'N/A'],
          ['Power (kW)', sensorData.power_kw, 'N/A'],
          ['Efficiency (%)', sensorData.efficiency, 'N/A'],
          ['Anomaly Score', anomalyData.score, anomalyData.status],
          ['Stream Health', 'N/A', summary.stream_health],
          ['Spike Events', summary.spike_events, 'N/A'],
          ['Timestamp', new Date().toISOString(), 'N/A']
        ].map(row => row.join(',')).join('\\n');
        
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `greenguard-data-${Date.now()}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        notifications.success('Data exported successfully', 3000);
      } catch (err) {
        console.error('Export failed:', err);
        notifications.error('Export failed. Please try again.', 4000);
      }
    });
  }
});
