document.addEventListener('DOMContentLoaded', function() {
    // Initialize animated background
    initAnimatedBackground();
    
    // Initialize sidebar toggle
    initSidebarToggle();
    
    // Initialize notifications
    initNotifications();
    
    // Initialize user profile dropdown
    initProfileDropdown();
    
    // Initialize theme toggle
    initThemeToggle();
    
    // Initialize tooltips
    initTooltips();
    
    // Initialize modals
    initModals();
    
    // Initialize tabs
    initTabs();
    
    // Initialize circular progress
    initCircularProgress();
});

// Animated Background
function initAnimatedBackground() {
    const bgAnimation = document.createElement('div');
    bgAnimation.className = 'bg-animation';
    
    for (let i = 0; i < 3; i++) {
        const gradient = document.createElement('div');
        gradient.className = 'bg-gradient';
        bgAnimation.appendChild(gradient);
    }
    
    document.body.appendChild(bgAnimation);
}

// Sidebar Toggle
function initSidebarToggle() {
    const sidebarToggle = document.querySelector('.sidebar-toggle');
    const sidebar = document.querySelector('.sidebar');
    const mainContent = document.querySelector('.main-content');
    
    if (sidebarToggle && sidebar && mainContent) {
        sidebarToggle.addEventListener('click', function() {
            sidebar.classList.toggle('collapsed');
            mainContent.classList.toggle('expanded');
        });
    }
    
    // Mobile menu toggle
    const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
    
    if (mobileMenuToggle && sidebar) {
        mobileMenuToggle.addEventListener('click', function() {
            sidebar.classList.toggle('mobile-show');
        });
        
        // Close sidebar when clicking outside on mobile
        document.addEventListener('click', function(event) {
            if (window.innerWidth <= 768 && 
                !sidebar.contains(event.target) && 
                !mobileMenuToggle.contains(event.target) &&
                sidebar.classList.contains('mobile-show')) {
                sidebar.classList.remove('mobile-show');
            }
        });
    }
}

// Notifications
function initNotifications() {
    const notificationToggle = document.querySelector('.notification-toggle');
    const notificationDropdown = document.querySelector('.notification-dropdown');
    
    if (notificationToggle && notificationDropdown) {
        notificationToggle.addEventListener('click', function(event) {
            event.stopPropagation();
            notificationDropdown.classList.toggle('show');
            
            // Close other dropdowns
            const profileDropdown = document.querySelector('.profile-dropdown');
            if (profileDropdown && profileDropdown.classList.contains('show')) {
                profileDropdown.classList.remove('show');
            }
        });
        
        // Mark as read functionality
        const markAllRead = document.querySelector('.mark-all-read');
        if (markAllRead) {
            markAllRead.addEventListener('click', function() {
                const unreadItems = document.querySelectorAll('.notification-item.unread');
                unreadItems.forEach(item => {
                    item.classList.remove('unread');
                });
                
                // Update badge count
                const badge = document.querySelector('.notification-badge .badge');
                if (badge) {
                    badge.textContent = '0';
                }
            });
        }
        
        // Close dropdown when clicking outside
        document.addEventListener('click', function(event) {
            if (!notificationDropdown.contains(event.target) && 
                !notificationToggle.contains(event.target) &&
                notificationDropdown.classList.contains('show')) {
                notificationDropdown.classList.remove('show');
            }
        });
    }
}

// User Profile Dropdown
function initProfileDropdown() {
    const profileToggle = document.querySelector('.profile-toggle');
    const profileDropdown = document.querySelector('.profile-dropdown');
    
    if (profileToggle && profileDropdown) {
        profileToggle.addEventListener('click', function(event) {
            event.stopPropagation();
            profileDropdown.classList.toggle('show');
            
            // Close other dropdowns
            const notificationDropdown = document.querySelector('.notification-dropdown');
            if (notificationDropdown && notificationDropdown.classList.contains('show')) {
                notificationDropdown.classList.remove('show');
            }
        });
        
        // Close dropdown when clicking outside
        document.addEventListener('click', function(event) {
            if (!profileDropdown.contains(event.target) && 
                !profileToggle.contains(event.target) &&
                profileDropdown.classList.contains('show')) {
                profileDropdown.classList.remove('show');
            }
        });
    }
}

// Theme Toggle
function initThemeToggle() {
    const themeToggle = document.querySelector('.theme-toggle');
    
    if (themeToggle) {
        // Check for saved theme preference
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
            themeToggle.classList.add('dark');
        }
        
        themeToggle.addEventListener('click', function() {
            themeToggle.classList.toggle('dark');
            
            if (themeToggle.classList.contains('dark')) {
                document.documentElement.setAttribute('data-theme', 'dark');
                localStorage.setItem('theme', 'dark');
            } else {
                document.documentElement.removeAttribute('data-theme');
                localStorage.setItem('theme', 'light');
            }
        });
    }
}

// Tooltips
function initTooltips() {
    const tooltips = document.querySelectorAll('.tooltip');
    
    tooltips.forEach(tooltip => {
        const tooltipText = tooltip.getAttribute('data-tooltip');
        if (tooltipText) {
            const tooltipElement = document.createElement('span');
            tooltipElement.className = 'tooltip-text';
            tooltipElement.textContent = tooltipText;
            tooltip.appendChild(tooltipElement);
        }
    });
}

// Modals
function initModals() {
    const modalTriggers = document.querySelectorAll('[data-modal]');
    
    modalTriggers.forEach(trigger => {
        const modalId = trigger.getAttribute('data-modal');
        const modal = document.getElementById(modalId);
        
        if (modal) {
            const modalBackdrop = modal.closest('.modal-backdrop');
            const closeBtn = modal.querySelector('.modal-close');
            
            trigger.addEventListener('click', function() {
                modalBackdrop.classList.add('show');
                document.body.style.overflow = 'hidden';
            });
            
            if (closeBtn) {
                closeBtn.addEventListener('click', function() {
                    modalBackdrop.classList.remove('show');
                    document.body.style.overflow = '';
                });
            }
            
            modalBackdrop.addEventListener('click', function(event) {
                if (event.target === modalBackdrop) {
                    modalBackdrop.classList.remove('show');
                    document.body.style.overflow = '';
                }
            });
        }
    });
}

// Tabs
function initTabs() {
    const tabContainers = document.querySelectorAll('.tabs-container');
    
    tabContainers.forEach(container => {
        const tabs = container.querySelectorAll('.tab');
        const tabContents = container.querySelectorAll('.tab-content');
        
        tabs.forEach((tab, index) => {
            tab.addEventListener('click', function() {
                // Remove active class from all tabs and contents
                tabs.forEach(t => t.classList.remove('active'));
                tabContents.forEach(c => c.classList.remove('active'));
                
                // Add active class to clicked tab and corresponding content
                tab.classList.add('active');
                tabContents[index].classList.add('active');
            });
        });
    });
}

// Circular Progress
function initCircularProgress() {
    const circularProgressElements = document.querySelectorAll('.circular-progress');
    
    circularProgressElements.forEach(element => {
        const value = parseInt(element.getAttribute('data-value')) || 0;
        const maxValue = parseInt(element.getAttribute('data-max')) || 100;
        const percentage = (value / maxValue) * 100;
        
        const radius = 54;
        const circumference = 2 * Math.PI * radius;
        const strokeDashoffset = circumference - (percentage / 100) * circumference;
        
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'progress-ring');
        svg.setAttribute('width', '120');
        svg.setAttribute('height', '120');
        svg.setAttribute('viewBox', '0 0 120 120');
        
        const circleBg = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circleBg.setAttribute('class', 'progress-circle-bg');
        circleBg.setAttribute('cx', '60');
        circleBg.setAttribute('cy', '60');
        circleBg.setAttribute('r', radius);
        
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('class', 'progress-circle');
        circle.setAttribute('cx', '60');
        circle.setAttribute('cy', '60');
        circle.setAttribute('r', radius);
        circle.style.strokeDasharray = circumference;
        circle.style.strokeDashoffset = strokeDashoffset;
        
        svg.appendChild(circleBg);
        svg.appendChild(circle);
        
        const text = document.createElement('div');
        text.className = 'progress-text';
        text.textContent = Math.round(percentage) + '%';
        
        element.appendChild(svg);
        element.appendChild(text);
    });
}

// Notifications System
class NotificationSystem {
    constructor() {
        this.notifications = [];
        this.unreadCount = 0;
        this.container = document.querySelector('.notification-list');
        this.badge = document.querySelector('.notification-badge .badge');
    }
    
    addNotification(notification) {
        this.notifications.push(notification);
        this.unreadCount++;
        this.updateBadge();
        this.renderNotification(notification);
    }
    
    markAsRead(id) {
        const notification = this.notifications.find(n => n.id === id);
        if (notification && notification.unread) {
            notification.unread = false;
            this.unreadCount--;
            this.updateBadge();
            
            const element = document.querySelector(`.notification-item[data-id="${id}"]`);
            if (element) {
                element.classList.remove('unread');
            }
        }
    }
    
    markAllAsRead() {
        this.notifications.forEach(n => {
            n.unread = false;
        });
        this.unreadCount = 0;
        this.updateBadge();
        
        const elements = document.querySelectorAll('.notification-item.unread');
        elements.forEach(el => {
            el.classList.remove('unread');
        });
    }
    
    updateBadge() {
        if (this.badge) {
            this.badge.textContent = this.unreadCount;
            this.badge.style.display = this.unreadCount > 0 ? 'flex' : 'none';
        }
    }
    
    renderNotification(notification) {
        if (!this.container) return;
        
        const item = document.createElement('div');
        item.className = `notification-item ${notification.unread ? 'unread' : ''}`;
        item.setAttribute('data-id', notification.id);
        
        const icon = document.createElement('div');
        icon.className = 'notification-icon';
        icon.innerHTML = `<i class="fas fa-${notification.icon || 'bell'}"></i>`;
        
        const content = document.createElement('div');
        content.className = 'notification-content';
        
        const title = document.createElement('div');
        title.className = 'notification-title';
        title.textContent = notification.title;
        
        const message = document.createElement('div');
        message.className = 'notification-message';
        message.textContent = notification.message;
        
        const time = document.createElement('div');
        time.className = 'notification-time';
        time.textContent = this.formatTime(notification.time);
        
        content.appendChild(title);
        content.appendChild(message);
        content.appendChild(time);
        
        item.appendChild(icon);
        item.appendChild(content);
        
        item.addEventListener('click', () => {
            this.markAsRead(notification.id);
            if (notification.onClick) {
                notification.onClick();
            }
        });
        
        this.container.prepend(item);
    }
    
    formatTime(time) {
        const now = new Date();
        const notificationTime = new Date(time);
        const diffMs = now - notificationTime;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);
        
        if (diffMins < 1) {
            return 'Just now';
        } else if (diffMins < 60) {
            return `${diffMins} min ago`;
        } else if (diffHours < 24) {
            return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
        } else if (diffDays < 7) {
            return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
        } else {
            return notificationTime.toLocaleDateString();
        }
    }
}

// Initialize notification system globally
window.notificationSystem = new NotificationSystem();

// Example function to add a notification
function addNotification(title, message, icon = 'bell') {
    if (window.notificationSystem) {
        window.notificationSystem.addNotification({
            id: Date.now(),
            title,
            message,
            icon,
            time: new Date(),
            unread: true,
            onClick: () => {
                console.log('Notification clicked');
            }
        });
    }
}