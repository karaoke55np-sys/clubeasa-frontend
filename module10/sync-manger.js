/* ================= SYNC MANAGER ================= */
class SyncManager {
    constructor() {
        this.syncMethod = localStorage.getItem('mp_sync_method') || 'none';
        this.lastSync = localStorage.getItem('mp_last_sync');
        this.conflictStrategy = 'cloud'; // 'cloud', 'local', 'merge', 'prompt'
        this.syncQueue = [];
        this.isSyncing = false;
    }
    
    // Initialize sync
    async init() {
        console.log('🔄 Sync Manager initializing...');
        
        // Load GitHub token if saved
        const savedToken = localStorage.getItem('mp_github_token');
        if (savedToken) {
            try {
                await window.githubSync.init(savedToken);
                await window.githubSync.testConnection();
                this.syncMethod = 'github';
                console.log('✅ GitHub sync configured');
            } catch (error) {
                console.warn('⚠️ Saved GitHub token invalid:', error.message);
                localStorage.removeItem('mp_github_token');
            }
        }
        
        return this;
    }
    
    // Configure GitHub sync
    async configureGitHub(token) {
        try {
            // Initialize GitHub sync
            await window.githubSync.init(token);
            
            // Test connection
            const testResult = await window.githubSync.testConnection();
            
            // Save token if test successful
            localStorage.setItem('mp_github_token', token);
            this.syncMethod = 'github';
            localStorage.setItem('mp_sync_method', 'github');
            
            console.log('✅ GitHub sync configured for user:', testResult.username);
            return { success: true, username: testResult.username };
            
        } catch (error) {
            console.error('❌ GitHub configuration failed:', error);
            throw error;
        }
    }
    
    // Perform sync (push local to cloud)
    async pushSync(userId, userData) {
        if (this.syncMethod !== 'github' || !window.githubSync) {
            throw new Error('GitHub sync not configured');
        }
        
        if (this.isSyncing) {
            console.log('⏳ Sync already in progress, queuing...');
            return new Promise((resolve) => {
                this.syncQueue.push({ userId, userData, resolve });
            });
        }
        
        this.isSyncing = true;
        
        try {
            console.log('☁️ Pushing data to cloud...');
            const result = await window.githubSync.syncToCloud(userId, userData);
            
            // Update last sync time
            this.lastSync = new Date().toISOString();
            localStorage.setItem('mp_last_sync', this.lastSync);
            
            console.log('✅ Push sync complete');
            return result;
            
        } catch (error) {
            console.error('❌ Push sync failed:', error);
            throw error;
        } finally {
            this.isSyncing = false;
            
            // Process next item in queue
            if (this.syncQueue.length > 0) {
                const next = this.syncQueue.shift();
                setTimeout(() => {
                    this.pushSync(next.userId, next.userData)
                        .then(next.resolve)
                        .catch(next.resolve);
                }, 1000);
            }
        }
    }
    
    // Pull data from cloud
    async pullSync(userId) {
        if (this.syncMethod !== 'github' || !window.githubSync) {
            throw new Error('GitHub sync not configured');
        }
        
        try {
            console.log('📥 Pulling data from cloud...');
            const result = await window.githubSync.syncFromCloud(userId);
            
            // Update last sync time
            this.lastSync = new Date().toISOString();
            localStorage.setItem('mp_last_sync', this.lastSync);
            
            console.log('✅ Pull sync complete');
            return result;
            
        } catch (error) {
            console.error('❌ Pull sync failed:', error);
            throw error;
        }
    }
    
    // Two-way sync (push then pull)
    async fullSync(userId, userData) {
        console.log('🔄 Starting full sync...');
        
        try {
            // Push local changes first
            await this.pushSync(userId, userData);
            
            // Pull any remote changes
            const cloudData = await this.pullSync(userId);
            
            // Handle conflicts if any
            const mergedData = await this.handleConflicts(userId, userData, cloudData.data);
            
            // Push merged data back
            if (mergedData !== userData) {
                await this.pushSync(userId, mergedData);
            }
            
            console.log('✅ Full sync completed');
            return {
                success: true,
                merged: mergedData !== userData,
                timestamp: this.lastSync
            };
            
        } catch (error) {
            console.error('❌ Full sync failed:', error);
            throw error;
        }
    }
    
    // Handle data conflicts
    async handleConflicts(userId, localData, cloudData) {
        if (!cloudData) return localData;
        
        const localTime = new Date(localData?.timestamp || 0);
        const cloudTime = new Date(cloudData?.timestamp || 0);
        
        switch (this.conflictStrategy) {
            case 'cloud':
                console.log('⚡ Using cloud data (newer)');
                return cloudTime > localTime ? cloudData : localData;
                
            case 'local':
                console.log('💻 Using local data');
                return localData;
                
            case 'merge':
                console.log('🔄 Merging data...');
                return this.mergeData(localData, cloudData);
                
            case 'prompt':
                // Would show UI prompt - for now use newer
                return cloudTime > localTime ? cloudData : localData;
                
            default:
                return localData;
        }
    }
    
    // Merge data intelligently
    mergeData(localData, cloudData) {
        // Simple merge - cloud data wins for conflicts
        return {
            bookmarks: { ...localData.bookmarks, ...cloudData.bookmarks },
            flags: [...new Set([...(localData.flags || []), ...(cloudData.flags || [])])],
            notes: { ...localData.notes, ...cloudData.notes },
            progress: this.mergeProgress(localData.progress, cloudData.progress),
            settings: { ...localData.settings, ...cloudData.settings }
        };
    }
    
    mergeProgress(localProgress, cloudProgress) {
        return {
            totalAttempts: Math.max(localProgress.totalAttempts || 0, cloudProgress.totalAttempts || 0),
            correctAnswers: Math.max(localProgress.correctAnswers || 0, cloudProgress.correctAnswers || 0),
            totalQuestions: Math.max(localProgress.totalQuestions || 0, cloudProgress.totalQuestions || 0),
            loadedTopics: Math.max(localProgress.loadedTopics || 0, cloudProgress.loadedTopics || 0),
            quizHistory: [
                ...(localProgress.quizHistory || []),
                ...(cloudProgress.quizHistory || [])
            ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 20) // Keep latest 20
        };
    }
    
    // Start auto-sync
    startAutoSync(userId, onDataReceived, interval = 300000) { // 5 minutes
        if (this.syncMethod !== 'github') {
            console.warn('⚠️ Cannot start auto-sync: GitHub not configured');
            return;
        }
        
        console.log('⏰ Starting auto-sync...');
        
        // Setup interval for checking cloud changes
        window.githubSync.startAutoSync(userId, async (cloudData) => {
            if (cloudData.success && onDataReceived) {
                // Notify that new data is available
                onDataReceived(cloudData);
            }
        }, interval);
        
        // Also sync on visibility change (user returns to tab)
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                this.fullSync(userId, this.getCurrentUserData(userId))
                    .catch(console.error);
            }
        });
        
        // Sync before page unload
        window.addEventListener('beforeunload', () => {
            this.pushSync(userId, this.getCurrentUserData(userId))
                .catch(console.error);
        });
    }
    
    // Stop auto-sync
    stopAutoSync() {
        if (window.githubSync) {
            window.githubSync.stopAutoSync();
        }
        console.log('⏹️ Auto-sync stopped');
    }
    
    // Disable sync
    disableSync() {
        this.stopAutoSync();
        this.syncMethod = 'none';
        localStorage.removeItem('mp_sync_method');
        localStorage.removeItem('mp_github_token');
        localStorage.removeItem('mp_github_gist_id');
        console.log('🚫 Sync disabled');
    }
    
    // Get sync status
    getStatus() {
        return {
            method: this.syncMethod,
            lastSync: this.lastSync,
            isSyncing: this.isSyncing,
            queueLength: this.syncQueue.length,
            githubStatus: window.githubSync ? window.githubSync.getStatus() : null
        };
    }
    
    // Get current user data for sync
    getCurrentUserData(userId) {
        // This should get current app data
        // You'll need to implement this based on your app structure
        const app = window.app;
        if (app && app.currentUser === userId) {
            return app.getUserDataForSync();
        }
        return null;
    }
}

// Global instance
window.syncManager = new SyncManager();