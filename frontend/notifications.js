// Toast notification system
class NotificationSystem {
  constructor() {
    this.container = this.createContainer();
    document.body.appendChild(this.container);
  }

  createContainer() {
    const container = document.createElement('div');
    container.className = 'toast-container';
    return container;
  }

  show(message, type = 'info', duration = 4000) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    const icon = this.getIcon(type);
    
    toast.innerHTML = `
      <div class="toast-icon">${icon}</div>
      <div class="toast-content">
        <p class="toast-message">${message}</p>
      </div>
      <button class="toast-close" onclick="this.parentElement.remove()">×</button>
    `;
    
    this.container.appendChild(toast);
    
    // Trigger animation
    setTimeout(() => toast.classList.add('show'), 10);
    
    // Auto remove
    if (duration > 0) {
      setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
      }, duration);
    }
    
    return toast;
  }

  getIcon(type) {
    const icons = {
      success: '✓',
      error: '✕',
      warning: '⚠',
      info: 'ℹ',
      critical: '⚡'
    };
    return icons[type] || icons.info;
  }

  success(message, duration) {
    return this.show(message, 'success', duration);
  }

  error(message, duration) {
    return this.show(message, 'error', duration);
  }

  warning(message, duration) {
    return this.show(message, 'warning', duration);
  }

  critical(message, duration) {
    return this.show(message, 'critical', duration);
  }

  info(message, duration) {
    return this.show(message, 'info', duration);
  }
}

// Loading skeleton creator
function createSkeleton(type = 'card') {
  const skeleton = document.createElement('div');
  skeleton.className = `skeleton skeleton-${type}`;
  
  if (type === 'sensor') {
    skeleton.innerHTML = `
      <div class="skeleton-line skeleton-title"></div>
      <div class="skeleton-line skeleton-value"></div>
      <div class="skeleton-line skeleton-badge"></div>
    `;
  } else if (type === 'chart') {
    skeleton.innerHTML = `
      <div class="skeleton-line skeleton-title"></div>
      <div class="skeleton-chart-area"></div>
    `;
  }
  
  return skeleton;
}

// Export for use in other scripts
window.NotificationSystem = NotificationSystem;
window.createSkeleton = createSkeleton;
