/**
 * API Utility Module with Retry Logic and Health Checking
 */

const API_BASE = "http://127.0.0.1:8000";
let isServerHealthy = true;
let lastHealthCheckTime = 0;
const HEALTH_CHECK_INTERVAL = 5000; // Check every 5 seconds

/**
 * Fetch with exponential backoff retry logic
 * @param {string} url - The API endpoint URL
 * @param {object} options - Fetch options
 * @param {number} maxRetries - Maximum number of retry attempts
 * @param {number} initialDelay - Initial delay in ms before first retry
 * @returns {Promise<Response>}
 */
async function fetchWithRetry(url, options = {}, maxRetries = 3, initialDelay = 500) {
  let lastError = null;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);
      
      // Treat non-200 responses as errors for retry logic
      if (!response.ok && response.status < 500) {
        return response; // Client error, don't retry
      }
      
      if (response.ok) {
        isServerHealthy = true;
        return response;
      }
      
      // Server error, retry
      if (attempt < maxRetries) {
        const delay = initialDelay * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    } catch (error) {
      lastError = error;
      
      if (attempt < maxRetries) {
        const delay = initialDelay * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  isServerHealthy = false;
  throw lastError || new Error('Max retries exceeded');
}

/**
 * Check if the API server is healthy
 * @returns {Promise<boolean>}
 */
async function checkServerHealth() {
  // Throttle health checks
  const now = Date.now();
  if (now - lastHealthCheckTime < HEALTH_CHECK_INTERVAL) {
    return isServerHealthy;
  }
  
  try {
    const response = await fetch(`${API_BASE}/health`, { 
      method: 'GET',
      signal: AbortSignal.timeout(2000) // 2 second timeout
    });
    isServerHealthy = response.ok;
    lastHealthCheckTime = now;
    return response.ok;
  } catch (error) {
    isServerHealthy = false;
    lastHealthCheckTime = now;
    return false;
  }
}

/**
 * Get server health status
 * @returns {boolean}
 */
function getServerStatus() {
  return isServerHealthy;
}

/**
 * Safe API call with error handling and retry
 * @param {string} endpoint - The API endpoint (e.g., '/sensor-data')
 * @param {object} options - Fetch options
 * @returns {Promise<object>}
 */
async function apiCall(endpoint, options = {}) {
  try {
    const url = `${API_BASE}${endpoint}`;
    const response = await fetchWithRetry(url, options);
    
    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error(`API call failed for ${endpoint}:`, error);
    throw error;
  }
}

// Export for use in other scripts
window.API_BASE = API_BASE;
window.apiCall = apiCall;
window.checkServerHealth = checkServerHealth;
window.getServerStatus = getServerStatus;
