class AntiCheatService {
  constructor() {
    this.isActive = false;
    this.violations = [];
    this.callbacks = {};
    this.config = {
      detectTabSwitch: true,
      detectFocusLoss: true,
      restrictCopyPaste: true,
      detectDevTools: true,
      maxTabSwitches: 3,
      maxFocusLoss: 5
    };
    
    this.tabSwitchCount = 0;
    this.focusLossCount = 0;
    this.copyAttempts = 0;
    this.pasteAttempts = 0;
    this.devToolsDetected = false;
  }

  // Initialize anti-cheat monitoring
  initialize(config = {}) {
    this.config = { ...this.config, ...config };
    this.isActive = true;
    this.violations = [];
    
    if (this.config.detectTabSwitch) {
      this.setupTabSwitchDetection();
    }
    
    if (this.config.detectFocusLoss) {
      this.setupFocusLossDetection();
    }
    
    if (this.config.restrictCopyPaste) {
      this.setupCopyPasteRestriction();
    }
    
    if (this.config.detectDevTools) {
      this.setupDevToolsDetection();
    }
    
    this.setupFullscreenDetection();
    this.setupRightClickDisable();
    
    console.log('Anti-cheat monitoring initialized');
  }

  // Setup tab switch detection
  setupTabSwitchDetection() {
    const handleVisibilityChange = () => {
      if (document.hidden && this.isActive) {
        this.tabSwitchCount++;
        this.logViolation('tab_switch', {
          count: this.tabSwitchCount,
          timestamp: new Date().toISOString()
        });
        
        if (this.tabSwitchCount >= this.config.maxTabSwitches) {
          this.triggerWarning('Too many tab switches detected. Your test may be flagged for review.');
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    this.addCleanupListener('visibilitychange', handleVisibilityChange);
  }

  // Setup focus loss detection
  setupFocusLossDetection() {
    const handleFocusLoss = () => {
      if (this.isActive) {
        this.focusLossCount++;
        this.logViolation('focus_loss', {
          count: this.focusLossCount,
          timestamp: new Date().toISOString()
        });
        
        if (this.focusLossCount >= this.config.maxFocusLoss) {
          this.triggerWarning('Excessive focus loss detected. Please stay focused on the test.');
        }
      }
    };

    window.addEventListener('blur', handleFocusLoss);
    this.addCleanupListener('blur', handleFocusLoss);
  }

  // Setup copy/paste restriction
  setupCopyPasteRestriction() {
    const handleCopy = (e) => {
      if (this.isActive) {
        this.copyAttempts++;
        this.logViolation('copy_attempt', {
          count: this.copyAttempts,
          timestamp: new Date().toISOString()
        });
        
        if (this.config.restrictCopyPaste) {
          e.preventDefault();
          this.triggerWarning('Copy operation is not allowed during the test.');
          return false;
        }
      }
    };

    const handlePaste = (e) => {
      if (this.isActive) {
        this.pasteAttempts++;
        this.logViolation('paste_attempt', {
          count: this.pasteAttempts,
          timestamp: new Date().toISOString()
        });
        
        if (this.config.restrictCopyPaste) {
          e.preventDefault();
          this.triggerWarning('Paste operation is not allowed during the test.');
          return false;
        }
      }
    };

    document.addEventListener('copy', handleCopy);
    document.addEventListener('paste', handlePaste);
    this.addCleanupListener('copy', handleCopy);
    this.addCleanupListener('paste', handlePaste);
  }

  // Setup developer tools detection
  setupDevToolsDetection() {
    let devtools = { open: false, orientation: null };
    
    const threshold = 160;
    
    setInterval(() => {
      if (this.isActive) {
        if (window.outerHeight - window.innerHeight > threshold || 
            window.outerWidth - window.innerWidth > threshold) {
          if (!devtools.open) {
            devtools.open = true;
            this.devToolsDetected = true;
            this.logViolation('devtools_opened', {
              timestamp: new Date().toISOString(),
              windowDimensions: {
                outer: { width: window.outerWidth, height: window.outerHeight },
                inner: { width: window.innerWidth, height: window.innerHeight }
              }
            });
            this.triggerWarning('Developer tools detected. This activity is being monitored.');
          }
        } else {
          devtools.open = false;
        }
      }
    }, 500);
  }

  // Setup fullscreen detection
  setupFullscreenDetection() {
    const handleFullscreenChange = () => {
      if (this.isActive) {
        const isFullscreen = !!(document.fullscreenElement || 
                                document.webkitFullscreenElement || 
                                document.mozFullScreenElement || 
                                document.msFullscreenElement);
        
        this.logViolation('fullscreen_change', {
          isFullscreen,
          timestamp: new Date().toISOString()
        });
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
  }

  // Setup right-click disable
  setupRightClickDisable() {
    const handleContextMenu = (e) => {
      if (this.isActive && this.config.restrictCopyPaste) {
        e.preventDefault();
        this.logViolation('right_click_attempt', {
          timestamp: new Date().toISOString()
        });
        return false;
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    this.addCleanupListener('contextmenu', handleContextMenu);
  }

  // Log violation
  logViolation(type, data) {
    const violation = {
      type,
      data,
      timestamp: new Date().toISOString()
    };
    
    this.violations.push(violation);
    
    // Trigger callback if registered
    if (this.callbacks.onViolation) {
      this.callbacks.onViolation(violation);
    }
    
    console.warn('Anti-cheat violation:', violation);
  }

  // Trigger warning to user
  triggerWarning(message) {
    if (this.callbacks.onWarning) {
      this.callbacks.onWarning(message);
    } else {
      // Default warning display
      const warningDiv = document.createElement('div');
      warningDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #fee2e2;
        border: 1px solid #fecaca;
        color: #dc2626;
        padding: 16px;
        border-radius: 8px;
        z-index: 10000;
        max-width: 300px;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
      `;
      warningDiv.innerHTML = `
        <div style="font-weight: bold; margin-bottom: 8px;">⚠️ Warning</div>
        <div>${message}</div>
      `;
      
      document.body.appendChild(warningDiv);
      
      setTimeout(() => {
        if (warningDiv.parentNode) {
          warningDiv.parentNode.removeChild(warningDiv);
        }
      }, 5000);
    }
  }

  // Register callbacks
  onViolation(callback) {
    this.callbacks.onViolation = callback;
  }

  onWarning(callback) {
    this.callbacks.onWarning = callback;
  }

  // Add cleanup listener
  addCleanupListener(event, handler) {
    if (!this.cleanupListeners) {
      this.cleanupListeners = [];
    }
    this.cleanupListeners.push({ event, handler });
  }

  // Get violation summary
  getViolationSummary() {
    return {
      tabSwitches: this.tabSwitchCount,
      focusLoss: this.focusLossCount,
      copyAttempts: this.copyAttempts,
      pasteAttempts: this.pasteAttempts,
      devToolsDetected: this.devToolsDetected,
      totalViolations: this.violations.length,
      violations: this.violations
    };
  }

  // Check if candidate should be flagged
  shouldFlag() {
    return (
      this.tabSwitchCount >= this.config.maxTabSwitches ||
      this.focusLossCount >= this.config.maxFocusLoss ||
      this.devToolsDetected ||
      this.copyAttempts > 5 ||
      this.pasteAttempts > 3
    );
  }

  // Get risk level
  getRiskLevel() {
    const score = (
      this.tabSwitchCount * 2 +
      this.focusLossCount * 1 +
      this.copyAttempts * 3 +
      this.pasteAttempts * 4 +
      (this.devToolsDetected ? 10 : 0)
    );

    if (score >= 15) return 'high';
    if (score >= 8) return 'medium';
    if (score >= 3) return 'low';
    return 'none';
  }

  // Stop monitoring
  stop() {
    this.isActive = false;
    
    // Clean up event listeners
    if (this.cleanupListeners) {
      this.cleanupListeners.forEach(({ event, handler }) => {
        document.removeEventListener(event, handler);
        window.removeEventListener(event, handler);
      });
      this.cleanupListeners = [];
    }
    
    console.log('Anti-cheat monitoring stopped');
  }

  // Reset counters
  reset() {
    this.tabSwitchCount = 0;
    this.focusLossCount = 0;
    this.copyAttempts = 0;
    this.pasteAttempts = 0;
    this.devToolsDetected = false;
    this.violations = [];
  }

  // Export violation report
  exportReport() {
    return {
      summary: this.getViolationSummary(),
      riskLevel: this.getRiskLevel(),
      shouldFlag: this.shouldFlag(),
      config: this.config,
      sessionDuration: Date.now() - this.startTime,
      timestamp: new Date().toISOString()
    };
  }
}

// Export singleton instance
export default new AntiCheatService();
