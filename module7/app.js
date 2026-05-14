/* ================= MAINTENANCE PRACTICE - MODULE 07 ================= */
class MaintenancePracticeApp {
    constructor() {
        this.currentScreen = 'home';
        this.selectedTopicIndex = null;
        this.selectedQuestionCount = null;
        this.currentQuestions = [];
        this.currentQuestionIndex = 0;
        this.currentTopicId = null;
        this.currentSelectedAnswer = null;
        this.quizAnswers = [];
        this.quizStarted = false;
        this.questionType = 'sequential';
        this.currentAIData = null;
        
        this.topics = [];
        this.storage = new StorageManager();
        
        this.batchAnswers = {};
        this.currentBatchKey = null;
        this.currentBatch = 1;
        this.totalBatches = 1;
        this.questionsAnsweredSoFar = 0;
        this.totalQuestionsInTopic = 0;
        
        this.currentMode = 'dark';
        this.allQuestionsPool = [];
        
        this.editMode = false;
        this.tempSelectedAnswer = null;
        this.editedQuestions = this.loadEditedQuestions();
        this.originalQuestions = {};
        
        this.timerInterval = null;
        this.timerSeconds = 70 * 60;
        this.timerActive = false;
        this.timerEndTime = null;
        
        this.questionGroups = this.loadQuestionGroups();
        this.noteCheckInterval = null;
        
        // ========== 40% FREE TIER ==========
        this.isSubscribed = this.checkSubscriptionStatus();
        // ==================================
        
        this.init();
    }
    
    // ========== 40% FREE TIER METHODS ==========
    
    checkSubscriptionStatus() {
        const MY_MODULE_ID = '07';

        // Per-module access (preferred — set by dashboard's /payment/status call)
        try {
            const accessRaw = localStorage.getItem('clubeasa_moduleAccess');
            if (accessRaw) {
                const access = JSON.parse(accessRaw);
                const myAccess = access[MY_MODULE_ID];
                if (myAccess && myAccess.expiry) {
                    return new Date() < new Date(myAccess.expiry);
                }
                return false; // moduleAccess present but this module not in it
            }
        } catch (e) {
            console.warn('Failed to parse clubeasa_moduleAccess:', e);
        }

        // Fallback: legacy global check (only valid if this module is in the subscribed list)
        const token   = localStorage.getItem('clubeasa_token');
        const expiry  = localStorage.getItem('clubeasa_expiry');
        let modules   = [];
        try { modules = JSON.parse(localStorage.getItem('clubeasa_modules') || '[]'); } catch {}

        if (token && expiry && modules.includes(MY_MODULE_ID)) {
            return new Date() < new Date(expiry);
        }

        if (localStorage.getItem('clubeasa_trial') === 'active') return true;
        return false;
    }
    
    getLimitedQuestions(questions, topicName) {
        if (this.isSubscribed) {
            console.log(`👑 Full access: ${topicName} - ${questions.length} questions`);
            return { data: questions, isLimited: false, originalCount: questions.length, limitedCount: questions.length };
        }
        
        const FREE_PERCENTAGE = 0.4;
        const limit = Math.max(1, Math.floor(questions.length * FREE_PERCENTAGE));
        const limitedQuestions = questions.slice(0, limit);
        
        console.log(`🔓 Free tier: ${topicName} - ${limitedQuestions.length}/${questions.length} questions (40%)`);
        
        return { 
            data: limitedQuestions, 
            isLimited: true, 
            originalCount: questions.length, 
            limitedCount: limitedQuestions.length 
        };
    }
    
    showUpgradePrompt(currentCount, totalCount, topicName) {
        setTimeout(() => {
            const existingBanner = document.getElementById('upgrade-banner');
            if (existingBanner) existingBanner.remove();
            
            const banner = document.createElement('div');
            banner.id = 'upgrade-banner';
            banner.className = 'upgrade-banner';
            banner.innerHTML = `
                <div class="upgrade-banner-content">
                    <i class="fas fa-crown"></i>
                    <div class="upgrade-text">
                        <strong>📖 ${currentCount} of ${totalCount} questions shown (40% Free)</strong>
                        <span>Subscribe to clubeasa Pro for full access to all ${totalCount} questions!</span>
                    </div>
                    <button class="upgrade-now-btn" onclick="window.location.href='../buy-modules.html'">
                        Upgrade Now → <span class="price">$10/month</span>
                    </button>
                </div>
            `;
            
            const topicsGrid = document.getElementById('topics-grid');
            if (topicsGrid && topicsGrid.parentNode) {
                topicsGrid.parentNode.insertBefore(banner, topicsGrid);
            }
        }, 500);
    }
    
    showSubscriptionModal() {
        const modal = document.getElementById('subscription-modal');
        if (modal) {
            modal.style.display = 'flex';
        } else {
            this.createSubscriptionModal();
        }
    }
    
    createSubscriptionModal() {
        const modalHTML = `
            <div id="subscription-modal" class="modal">
                <div class="modal-content slide-up" style="max-width: 500px;">
                    <div class="modal-header">
                        <h3><i class="fas fa-crown"></i> Upgrade to clubeasa Pro</h3>
                        <button class="close-btn" onclick="app.closeSubscribeModal()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="subscription-plans">
                            <div class="plan">
                                <h4>1 Month</h4>
                                <div class="price">$10<span>/month</span></div>
                                <ul>
                                    <li><i class="fas fa-check"></i> Full access to all modules</li>
                                    <li><i class="fas fa-check"></i> All 500+ questions</li>
                                    <li><i class="fas fa-check"></i> Unlimited bookmarks & flags</li>
                                    <li><i class="fas fa-check"></i> Notes & progress tracking</li>
                                </ul>
                                <button class="btn-primary" onclick="app.initiateSubscription('monthly')">Subscribe — $10</button>
                            </div>
                            <div class="plan">
                                <h4>2 Months</h4>
                                <div class="price">$20<span>/2 months</span></div>
                                <ul>
                                    <li><i class="fas fa-check"></i> Full access to all modules</li>
                                    <li><i class="fas fa-check"></i> All 500+ questions</li>
                                    <li><i class="fas fa-check"></i> Unlimited bookmarks & flags</li>
                                    <li><i class="fas fa-check"></i> Notes & progress tracking</li>
                                </ul>
                                <button class="btn-primary" onclick="app.initiateSubscription('bimonthly')">Subscribe — $20</button>
                            </div>
                            <div class="plan">
                                <h4>3 Months</h4>
                                <div class="price">$30<span>/3 months</span></div>
                                <ul>
                                    <li><i class="fas fa-check"></i> Full access to all modules</li>
                                    <li><i class="fas fa-check"></i> All 500+ questions</li>
                                    <li><i class="fas fa-check"></i> Unlimited bookmarks & flags</li>
                                    <li><i class="fas fa-check"></i> Notes & progress tracking</li>
                                </ul>
                                <button class="btn-primary" onclick="app.initiateSubscription('quarterly')">Subscribe — $30</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', modalHTML);
    }
    
    closeSubscribeModal() {
        const modal = document.getElementById('subscription-modal');
        if (modal) modal.style.display = 'none';
    }
    
    initiateSubscription(plan) {
        this.showToast(`Redirecting to payment for ${plan} plan...`, 'info');
        window.location.href = `https://clubeasa.com/subscribe?plan=${plan}`;
    }
    
    // ========== END FREE TIER METHODS ==========
    
    async init() {
        console.log('🔧 Initializing Maintenance Practice App (Module 07)...');
        this.showLoading(true);
        
        try {
            await this.registerServiceWorker();
            this.storage.init();
            this.storage.migrateOldNotes();
            await this.loadTopics();
            this.setupEventListeners();
            this.loadModePreference();
            this.updateHomeStats();
            this.renderTopics();
            this.checkOnlineStatus();
            this.updateRandomBatchSelector();
            this.startNoteCheckInterval();
            
            setTimeout(() => {
                this.showLoading(false);
                console.log('✅ App initialized successfully!');
                this.showToast('Module 07 loaded successfully!', 'success');
            }, 1500);
            
        } catch (error) {
            console.error('❌ Initialization error:', error);
            this.showLoading(false);
            this.showToast('App initialization failed', 'error');
        }
    }
    
    startNoteCheckInterval() {
        if (this.noteCheckInterval) clearInterval(this.noteCheckInterval);
        this.noteCheckInterval = setInterval(() => {
            this.updateNoteIconStrobe();
        }, 1000);
    }
    
    updateNoteIconStrobe() {
        const addNoteBtn = document.getElementById('add-note-btn');
        if (!addNoteBtn || !this.quizStarted || this.currentQuestions.length === 0) {
            if (addNoteBtn) addNoteBtn.classList.remove('has-note');
            return;
        }
        
        const questionId = this.getQuestionId();
        const note = this.storage.getNote(questionId);
        
        if (note && note.text && note.text.trim() !== '') {
            addNoteBtn.classList.add('has-note');
        } else {
            addNoteBtn.classList.remove('has-note');
        }
    }
    
    async registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            try {
                const registration = await navigator.serviceWorker.register('./service-worker.js');
                console.log('✅ Service Worker registered:', registration);
            } catch (error) {
                console.error('❌ Service Worker registration failed:', error);
            }
        }
    }
    
    checkOnlineStatus() {
        const statusEl = document.getElementById('online-status');
        if (!statusEl) return;
        
        if (navigator.onLine) {
            statusEl.innerHTML = '<i class="fas fa-wifi"></i> Online';
            statusEl.style.color = 'var(--accent-color)';
        } else {
            statusEl.innerHTML = '<i class="fas fa-wifi-slash"></i> Offline';
            statusEl.style.color = 'var(--warning-color)';
            this.showToast('You are currently offline', 'warning');
        }
    }
    
    loadModePreference() {
        try {
            const savedMode = localStorage.getItem('app_mode_mod07') || 'dark';
            this.setMode(savedMode);
        } catch (error) {
            this.setMode('dark');
        }
    }
    
    setMode(mode) {
        try {
            this.currentMode = mode;
            localStorage.setItem('app_mode_mod07', mode);
            document.body.classList.remove('light-mode', 'yellow-tint');
            if (mode === 'light') document.body.classList.add('light-mode');
            else if (mode === 'yellow') document.body.classList.add('yellow-tint');
            this.updateModeButtons();
            this.showToast(`${mode} mode activated`, 'info');
        } catch (error) {
            console.error('Error setting mode:', error);
        }
    }
    
    updateModeButtons() {
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.mode === this.currentMode) btn.classList.add('active');
        });
    }
    
    showLoading(show) {
        const loader = document.getElementById('loading-overlay');
        if (loader) loader.style.display = show ? 'flex' : 'none';
    }
    
    showScreen(screenName) {
        if (this.currentScreen === 'test' && screenName !== 'test') {
            this.stopTimer();
            const timerContainer = document.getElementById('timer-container');
            if (timerContainer) timerContainer.style.display = 'none';
        }
        
        document.querySelectorAll('.screen').forEach(screen => screen.classList.remove('active'));
        const targetScreen = document.getElementById(`${screenName}-screen`);
        if (targetScreen) {
            targetScreen.classList.add('active');
            this.currentScreen = screenName;
        }
        this.closeAllModals();
        if (screenName === 'home') this.updateRandomBatchSelector();
    }
    
    showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'flex';
            if (modalId === 'flagged-modal') this.renderFlaggedQuestions();
            else if (modalId === 'bookmarks-modal') this.renderBookmarks();
            else if (modalId === 'group-modal') this.renderGroupsModal();
            else if (modalId === 'notes-modal') this.loadNotesContent();
        }
    }
    
    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) modal.style.display = 'none';
    }
    
    closeAllModals() {
        document.querySelectorAll('.modal').forEach(modal => modal.style.display = 'none');
    }
    
    setupDraggableModeSwitcher() {
        const switcher = document.querySelector('.mode-switcher');
        if (!switcher) return;
        
        let isDragging = false;
        let currentX, currentY, initialX, initialY;
        let xOffset = 0, yOffset = 0;
        
        const savedX = localStorage.getItem('mode_switcher_x');
        const savedY = localStorage.getItem('mode_switcher_y');
        if (savedX && savedY) {
            xOffset = parseInt(savedX);
            yOffset = parseInt(savedY);
            switcher.style.transform = `translate(${xOffset}px, ${yOffset}px)`;
        }
        
        const dragStart = (e) => {
            if (e.target.closest('.mode-btn')) return;
            initialX = e.clientX - xOffset;
            initialY = e.clientY - yOffset;
            isDragging = true;
            switcher.classList.add('dragging');
        };
        
        const drag = (e) => {
            if (isDragging) {
                e.preventDefault();
                currentX = e.clientX - initialX;
                currentY = e.clientY - initialY;
                xOffset = currentX;
                yOffset = currentY;
                switcher.style.transform = `translate(${currentX}px, ${currentY}px)`;
            }
        };
        
        const dragEnd = () => {
            isDragging = false;
            switcher.classList.remove('dragging');
            localStorage.setItem('mode_switcher_x', xOffset);
            localStorage.setItem('mode_switcher_y', yOffset);
        };
        
        switcher.addEventListener('mousedown', dragStart);
        document.addEventListener('mousemove', drag);
        document.addEventListener('mouseup', dragEnd);
    }
    
    async loadTopics() {
        console.log('📚 Loading Module 07 topics...');
        
        const topicStructure = [
            { name: 'Topic 1 - Safety Precautions', id: 'topic1', data: null },
            { name: 'Topic 2 - Workshop Practices', id: 'topic2', data: null },
            { name: 'Topic 3 - Tools', id: 'topic3', data: null },
            { name: 'Topic 4 - Avionics General Test Equipments', id: 'topic4', data: null },
            { name: 'Topic 5 - Engineering Drawings, Diagram & Standards', id: 'topic5', data: null },
            { name: 'Topic 6 - Fits & Clearances', id: 'topic6', data: null },
            { name: 'Topic 7 - EIWIS', id: 'topic7', data: null },
            { name: 'Topic 15A - Welding, Brazing, Soldering & Bonding', id: 'topic15a', data: null },
            { name: 'Topic 15B - Welding, Brazing, Soldering & Bonding', id: 'topic15b', data: null },
            { name: 'Topic 16a - Aircraft Weight and Balance', id: 'topic16', data: null },
            { name: 'Topic 17 - Aircraft Handling and Storage', id: 'topic17', data: null },
            { name: 'Topic 18a - Disassembly, Inspection, Repair & Assembly', id: 'topic18a', data: null },
            { name: 'Topic 18c - Disassembly, Inspection, Repair & Assembly', id: 'topic18c', data: null },
            { name: 'Topic 18d - Disassembly, Inspection, Repair & Assembly', id: 'topic18d', data: null },
            { name: 'Topic 18e - Disassembly, Inspection, Repair & Assembly', id: 'topic18e', data: null },
            { name: 'Topic 19A - Abnormal Events', id: 'topic19a', data: null },
            { name: 'Topic 20 - Maintenance Procedure', id: 'topic20', data: null }
        ];
        
        let totalQuestions = 0;
        let loadedTopics = 0;
        
        for (const topic of topicStructure) {
            let topicData = window[topic.id];
            
            if (!topicData && window[topic.id.toUpperCase()]) {
                topicData = window[topic.id.toUpperCase()];
            }
            
            if (!topicData && window['_' + topic.id]) {
                topicData = window['_' + topic.id];
            }
            
            if (!topicData) {
                if (topic.id === 'topic5a' || topic.id === 'topic5b') {
                    topicData = window['topic5'];
                    if (topicData && Array.isArray(topicData)) {
                        console.log(`✅ Using topic5 data for ${topic.id}`);
                    }
                } else if (topic.id === 'topic7a' || topic.id === 'topic7b') {
                    topicData = window['topic7'];
                    if (topicData && Array.isArray(topicData)) {
                        console.log(`✅ Using topic7 data for ${topic.id}`);
                    }
                }
            }
            
            if (topicData && Array.isArray(topicData) && topicData.length > 0) {
                const limitedResult = this.getLimitedQuestions(topicData, topic.name);
                topic.data = limitedResult.data;
                topic.originalData = topicData;
                topic.isLimited = limitedResult.isLimited;
                topic.originalCount = limitedResult.originalCount;
                topic.limitedCount = limitedResult.limitedCount;
                
                totalQuestions += topic.data.length;
                loadedTopics++;
                console.log(`✅ Loaded ${topic.name}: ${topic.data.length} questions${topic.isLimited ? ' (40% FREE)' : ' (FULL ACCESS)'}`);
            } else {
                topic.data = [];
                console.warn(`⚠️ No data for ${topic.name} (${topic.id})`);
            }
        }
        
        this.topics = topicStructure;
        
        const progress = this.storage.getProgress();
        progress.totalQuestions = totalQuestions;
        progress.loadedTopics = loadedTopics;
        localStorage.setItem('module07_progress', JSON.stringify(progress));
        
        console.log(`📊 Total: ${totalQuestions} questions from ${loadedTopics} topics`);
        
        if (loadedTopics === 0) {
            this.showToast('No question data found. Please check that data files are loaded correctly.', 'error');
        }
        
        return true;
    }
    
    getTopicData(topicId) {
        const topic = this.topics.find(t => t.id === topicId);
        return topic ? topic.data : [];
    }
    
    renderTopics() {
        const grid = document.getElementById('topics-grid');
        if (!grid) return;
        grid.innerHTML = '';
        
        if (this.topics.length === 0) {
            grid.innerHTML = '<div class="no-topics">No topics loaded</div>';
            return;
        }
        
        this.topics.forEach((topic, index) => {
            const card = document.createElement('div');
            card.className = 'topic-card';
            card.dataset.index = index;
            const questionCount = topic.data ? topic.data.length : 0;
            const bookmark = this.storage.getBookmark(index + 1);
            
            card.innerHTML = `
                <div class="topic-title">${topic.name}</div>
                <div class="topic-count">${questionCount} Questions${topic.isLimited ? ' (40% FREE)' : ''}</div>
                ${bookmark ? `<div class="topic-bookmark"><i class="fas fa-bookmark"></i> Bookmarked</div>` : ''}
                ${questionCount === 0 ? `<div class="topic-error"><i class="fas fa-exclamation-triangle"></i> No Data</div>` : ''}
            `;
            
            if (questionCount > 0) {
                card.addEventListener('click', () => this.selectTopic(card, index));
            } else {
                card.style.opacity = '0.5';
                card.style.cursor = 'not-allowed';
            }
            grid.appendChild(card);
        });
    }
    
    selectTopic(card, index) {
        document.querySelectorAll('.topic-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        this.selectedTopicIndex = index;
        
        const topic = this.topics[index];
        document.getElementById('selected-topic').textContent = topic.name;
        
        const accessText = topic.isLimited ? ` (${topic.limitedCount}/${topic.originalCount} questions - 40% FREE)` : ` (${topic.data.length} questions - Full Access)`;
        document.getElementById('selected-count').textContent = `${topic.data.length} questions${accessText}`;
        
        if (topic.isLimited) {
            this.showUpgradePrompt(topic.limitedCount, topic.originalCount, topic.name);
        }
        
        const sequentialBtn = document.querySelector('[data-type="sequential"]');
        if (sequentialBtn && sequentialBtn.classList.contains('active')) this.showQuestionCountSelection();
        
        const startBtn = document.getElementById('start-test-btn');
        if (startBtn) startBtn.disabled = false;
    }
    
    showQuestionCountSelection() {
        const topic = this.topics[this.selectedTopicIndex];
        const totalQuestions = topic.data.length;
        
        const existingSelector = document.getElementById('question-count-selector');
        if (existingSelector) existingSelector.remove();
        
        const configPanel = document.querySelector('.config-panel');
        if (configPanel) {
            const countSelector = document.createElement('div');
            countSelector.id = 'question-count-selector';
            countSelector.className = 'config-item';
            
            const options = [];
            for (let i = 10; i <= Math.min(totalQuestions, 100); i += 10) options.push(i);
            if (totalQuestions % 10 !== 0 && totalQuestions <= 100) options.push(totalQuestions);
            if (!options.includes(totalQuestions) && totalQuestions <= 100) options.push(totalQuestions);
            if (totalQuestions > 100) options.push(100);
            
            countSelector.innerHTML = `
                <label><i class="fas fa-list-ol"></i> Number of Questions</label>
                <div class="question-count-buttons">
                    ${options.map(count => `<button class="count-btn" data-count="${count}" type="button">${count}</button>`).join('')}
                </div>
            `;
            
            configPanel.appendChild(countSelector);
            
            countSelector.querySelectorAll('.count-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    countSelector.querySelectorAll('.count-btn').forEach(b => b.classList.remove('active'));
                    e.target.classList.add('active');
                    this.selectedQuestionCount = parseInt(e.target.dataset.count);
                    document.getElementById('selected-count').textContent = `${this.selectedQuestionCount} questions`;
                });
            });
            
            const firstBtn = countSelector.querySelector('.count-btn');
            if (firstBtn) {
                firstBtn.classList.add('active');
                this.selectedQuestionCount = parseInt(firstBtn.dataset.count);
                document.getElementById('selected-count').textContent = `${this.selectedQuestionCount} questions`;
            }
        }
    }
    
    startTest() {
        if (this.selectedTopicIndex === null) {
            this.showToast('Please select a topic first!', 'warning');
            return;
        }
        
        const topic = this.topics[this.selectedTopicIndex];
        const topicId = topic.id;
        const currentLangData = this.getTopicData(topicId);
        
        if (!currentLangData || currentLangData.length === 0) {
            this.showToast(`No questions available for this topic!`, 'error');
            return;
        }
        
        const totalQuestions = currentLangData.length;
        this.totalQuestionsInTopic = totalQuestions;
        
        const sequentialBtn = document.querySelector('[data-type="sequential"]');
        this.questionType = sequentialBtn && sequentialBtn.classList.contains('active') ? 'sequential' : 'random';
        
        let questionsPerBatch = totalQuestions;
        if (this.questionType === 'sequential' && this.selectedQuestionCount) {
            questionsPerBatch = Math.min(this.selectedQuestionCount, totalQuestions);
        } else if (this.questionType === 'random') {
            questionsPerBatch = Math.min(60, totalQuestions);
        }
        
        this.totalBatches = Math.ceil(totalQuestions / questionsPerBatch);
        this.currentBatch = 1;
        this.questionsAnsweredSoFar = 0;
        
        const startIndex = (this.currentBatch - 1) * questionsPerBatch;
        const endIndex = Math.min(startIndex + questionsPerBatch, totalQuestions);
        
        this.quizAnswers = new Array(endIndex - startIndex).fill(null);
        this.currentQuestionIndex = 0;
        this.currentSelectedAnswer = null;
        this.quizStarted = true;
        
        if (this.questionType === 'sequential') {
            this.currentQuestions = currentLangData.slice(startIndex, endIndex);
        } else {
            this.currentQuestions = [...currentLangData].sort(() => Math.random() - 0.5).slice(0, questionsPerBatch);
        }
        
        this.showScreen('test');
        this.renderQuestion();
        this.showToast(`Batch ${this.currentBatch}/${this.totalBatches} started!`, 'success');
    }
    
    startRandomTest(startFrom = 1) {
        console.log('🎲 Starting random test...');
        
        let allQuestions = [];
        this.topics.forEach(topic => {
            const topicData = this.getTopicData(topic.id);
            if (topicData && topicData.length > 0) {
                allQuestions.push(...topicData.map(q => ({ ...q, sourceTopic: topic.name, topicId: topic.id, used: false, uniqueId: `${topic.id}_${q.question.substring(0, 50)}` })));
            }
        });
        
        const uniqueQuestionsMap = new Map();
        allQuestions.forEach(q => {
            if (!uniqueQuestionsMap.has(q.uniqueId)) {
                uniqueQuestionsMap.set(q.uniqueId, q);
            }
        });
        allQuestions = Array.from(uniqueQuestionsMap.values());
        
        if (allQuestions.length === 0) {
            this.showToast(`No questions available!`, 'error');
            return;
        }
        
        const usedIndexesKey = 'module07_random_test_used_indexes';
        let usedIndexes = [];
        
        if (startFrom === 1 || !this.quizStarted) {
            usedIndexes = [];
            localStorage.removeItem(usedIndexesKey);
        } else {
            const saved = localStorage.getItem(usedIndexesKey);
            usedIndexes = saved ? JSON.parse(saved) : [];
        }
        
        const availableQuestions = allQuestions.filter((_, index) => !usedIndexes.includes(index));
        const takeCount = Math.min(60, availableQuestions.length);
        
        if (takeCount === 0) {
            this.showToast('All questions completed! Starting fresh...', 'info');
            usedIndexes = [];
            localStorage.removeItem(usedIndexesKey);
            const freshAvailable = allQuestions.filter((_, index) => !usedIndexes.includes(index));
            let selectedQuestions = [...freshAvailable].slice(0, 60);
            for (let i = selectedQuestions.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [selectedQuestions[i], selectedQuestions[j]] = [selectedQuestions[j], selectedQuestions[i]];
            }
            this.currentQuestions = selectedQuestions;
            const newUsedIndexes = this.currentQuestions.map(q => allQuestions.findIndex(aq => aq.uniqueId === q.uniqueId));
            localStorage.setItem(usedIndexesKey, JSON.stringify(newUsedIndexes));
        } else {
            let selectedQuestions = [...availableQuestions].slice(0, takeCount);
            for (let i = selectedQuestions.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [selectedQuestions[i], selectedQuestions[j]] = [selectedQuestions[j], selectedQuestions[i]];
            }
            this.currentQuestions = selectedQuestions;
            const newUsedIndexes = [...usedIndexes, ...this.currentQuestions.map(q => allQuestions.findIndex(aq => aq.uniqueId === q.uniqueId))];
            localStorage.setItem(usedIndexesKey, JSON.stringify(newUsedIndexes.filter((v, i, a) => a.indexOf(v) === i)));
        }
        
        this.selectedTopicIndex = null;
        this.questionType = 'random';
        this.quizAnswers = new Array(this.currentQuestions.length).fill(null);
        this.currentQuestionIndex = 0;
        this.currentSelectedAnswer = null;
        this.quizStarted = true;
        this.questionsAnsweredSoFar = 0;
        this.totalQuestionsInTopic = this.currentQuestions.length;
        this.currentBatch = 1;
        this.allQuestionsPool = allQuestions;
        this.totalBatches = Math.ceil(allQuestions.length / 60);
        
        this.showScreen('test');
        this.renderQuestion();
        this.startTimer();
        this.updateRandomBatchSelector();
        this.showToast(`Random test started! ${this.currentQuestions.length} questions`, 'success');
    }
    
    resetRandomTest() {
        localStorage.removeItem('module07_random_test_used_indexes');
        this.resetTimer();
        this.updateRandomBatchSelector();
        this.showToast('Random test history cleared!', 'success');
    }
    
    calculateRandomBatches() {
        let allQuestions = [];
        this.topics.forEach(topic => {
            const topicData = this.getTopicData(topic.id);
            if (topicData && topicData.length > 0) {
                allQuestions.push(...topicData.map(q => ({ ...q, sourceTopic: topic.name, topicId: topic.id, uniqueId: `${topic.id}_${q.question.substring(0, 50)}` })));
            }
        });
        
        const uniqueQuestionsMap = new Map();
        allQuestions.forEach(q => {
            if (!uniqueQuestionsMap.has(q.uniqueId)) {
                uniqueQuestionsMap.set(q.uniqueId, q);
            }
        });
        allQuestions = Array.from(uniqueQuestionsMap.values());
        
        const totalQuestions = allQuestions.length;
        const totalBatches = Math.ceil(totalQuestions / 60);
        const usedIndexesKey = 'module07_random_test_used_indexes';
        const usedIndexes = JSON.parse(localStorage.getItem(usedIndexesKey)) || [];
        const batches = [];
        
        for (let i = 1; i <= totalBatches; i++) {
            const startIdx = (i - 1) * 60;
            const endIdx = Math.min(i * 60, totalQuestions);
            const batchQuestionIndexes = Array.from({ length: endIdx - startIdx }, (_, idx) => startIdx + idx);
            const unusedInBatch = batchQuestionIndexes.filter(idx => !usedIndexes.includes(idx));
            batches.push({
                batchNumber: i,
                totalQuestions: batchQuestionIndexes.length,
                availableQuestions: unusedInBatch.length,
                isAvailable: unusedInBatch.length > 0,
                startIdx, endIdx
            });
        }
        return { batches, totalQuestions, allQuestions };
    }
    
    updateRandomBatchSelector() {
        const selector = document.getElementById('random-batch-select');
        if (!selector) return;
        const { batches } = this.calculateRandomBatches();
        let options = '<option value="0">Auto (Next Available)</option>';
        batches.forEach(batch => {
            if (batch.isAvailable) {
                options += `<option value="${batch.batchNumber}">Batch ${batch.batchNumber} (${batch.availableQuestions}/${batch.totalQuestions} available)</option>`;
            } else {
                options += `<option value="${batch.batchNumber}" disabled>Batch ${batch.batchNumber} (Completed)</option>`;
            }
        });
        selector.innerHTML = options;
    }
    
    startRandomBatch() {
        const selector = document.getElementById('random-batch-select');
        if (!selector) return;
        const selectedBatch = parseInt(selector.value);
        if (selectedBatch === 0) { this.startRandomTest(1); return; }
        
        let allQuestions = [];
        this.topics.forEach(topic => {
            const topicData = this.getTopicData(topic.id);
            if (topicData && topicData.length > 0) {
                allQuestions.push(...topicData.map(q => ({ ...q, sourceTopic: topic.name, topicId: topic.id, uniqueId: `${topic.id}_${q.question.substring(0, 50)}` })));
            }
        });
        
        const uniqueQuestionsMap = new Map();
        allQuestions.forEach(q => {
            if (!uniqueQuestionsMap.has(q.uniqueId)) {
                uniqueQuestionsMap.set(q.uniqueId, q);
            }
        });
        allQuestions = Array.from(uniqueQuestionsMap.values());
        
        const usedIndexesKey = 'module07_random_test_used_indexes';
        let usedIndexes = JSON.parse(localStorage.getItem(usedIndexesKey)) || [];
        const startIdx = (selectedBatch - 1) * 60;
        const endIdx = Math.min(selectedBatch * 60, allQuestions.length);
        const batchIndexes = Array.from({ length: endIdx - startIdx }, (_, idx) => startIdx + idx);
        const availableInBatch = batchIndexes.filter(idx => !usedIndexes.includes(idx));
        
        if (availableInBatch.length === 0) {
            this.showToast(`Batch ${selectedBatch} has no available questions!`, 'warning');
            this.updateRandomBatchSelector();
            return;
        }
        
        const batchQuestions = availableInBatch.map(idx => allQuestions[idx]);
        const shuffled = [...batchQuestions];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        
        this.currentQuestions = shuffled;
        const newUsedIndexes = [...usedIndexes, ...availableInBatch];
        localStorage.setItem(usedIndexesKey, JSON.stringify(newUsedIndexes));
        
        this.selectedTopicIndex = null;
        this.questionType = 'random';
        this.quizAnswers = new Array(this.currentQuestions.length).fill(null);
        this.currentQuestionIndex = 0;
        this.currentSelectedAnswer = null;
        this.quizStarted = true;
        this.questionsAnsweredSoFar = 0;
        this.totalQuestionsInTopic = this.currentQuestions.length;
        this.allQuestionsPool = allQuestions;
        this.currentBatch = selectedBatch;
        this.totalBatches = Math.ceil(allQuestions.length / 60);
        
        this.showScreen('test');
        this.renderQuestion();
        this.startTimer();
        this.showToast(`Batch ${selectedBatch} started! ${this.currentQuestions.length} questions`, 'success');
    }
    
    startTimer() {
        if (this.questionType !== 'random' && this.selectedTopicIndex === null) return;
        this.stopTimer();
        this.timerSeconds = 70 * 60;
        this.timerActive = true;
        this.timerEndTime = Date.now() + (this.timerSeconds * 1000);
        const timerContainer = document.getElementById('timer-container');
        if (timerContainer) timerContainer.style.display = 'flex';
        this.updateTimerDisplay();
        this.timerInterval = setInterval(() => this.tickTimer(), 1000);
    }
    
    stopTimer() {
        if (this.timerInterval) { clearInterval(this.timerInterval); this.timerInterval = null; }
        this.timerActive = false;
    }
    
    tickTimer() {
        if (!this.timerActive) return;
        const remaining = Math.max(0, Math.floor((this.timerEndTime - Date.now()) / 1000));
        this.timerSeconds = remaining;
        this.updateTimerDisplay();
        if (remaining <= 0) this.timeUp();
    }
    
    updateTimerDisplay() {
        const minutes = Math.floor(this.timerSeconds / 60);
        const seconds = this.timerSeconds % 60;
        const display = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        const timerDisplay = document.getElementById('timer-display');
        const timerBar = document.getElementById('timer-progress-bar');
        if (timerDisplay) {
            timerDisplay.textContent = display;
            timerDisplay.classList.remove('warning', 'danger');
            if (timerBar) timerBar.classList.remove('warning', 'danger');
            if (this.timerSeconds < 300) {
                timerDisplay.classList.add('danger');
                if (timerBar) timerBar.classList.add('danger');
            } else if (this.timerSeconds < 600) {
                timerDisplay.classList.add('warning');
                if (timerBar) timerBar.classList.add('warning');
            }
        }
        if (timerBar) {
            const percentage = (this.timerSeconds / 4200) * 100;
            timerBar.style.width = `${Math.max(0, percentage)}%`;
        }
    }
    
    timeUp() {
        this.stopTimer();
        const timerContainer = document.getElementById('timer-container');
        if (timerContainer) timerContainer.style.display = 'none';
        this.showToast('Time is up! Showing results...', 'warning');
        setTimeout(() => this.showResults(), 1000);
    }
    
    resetTimer() {
        this.stopTimer();
        this.timerSeconds = 70 * 60;
        const timerContainer = document.getElementById('timer-container');
        if (timerContainer) timerContainer.style.display = 'none';
        this.updateTimerDisplay();
    }
    
    renderQuestion() {
        if (!this.quizStarted || this.currentQuestions.length === 0) {
            this.showResults();
            return;
        }
        
        let q = this.currentQuestions[this.currentQuestionIndex];
        const editedVersion = this.getQuestionVersion(q);
        if (editedVersion !== q) Object.assign(q, editedVersion);
        if (!q) return;
        
        const globalQuestionNumber = this.questionsAnsweredSoFar + this.currentQuestionIndex + 1;
        document.getElementById('current-question-number').textContent = `Q${globalQuestionNumber}`;
        
        const flagBtn = document.getElementById('flag-question-btn');
        const bookmarkBtn = document.getElementById('bookmark-question-btn');
        if (flagBtn && bookmarkBtn) {
            flagBtn.style.display = 'flex';
            bookmarkBtn.style.display = 'flex';
            this.updateFlagButton();
            this.updateBookmarkButton();
        }
        
        const editBtn = document.getElementById('edit-question-btn');
        const restoreBtn = document.getElementById('restore-question-btn');
        if (editBtn && restoreBtn) {
            editBtn.style.display = 'flex';
            restoreBtn.style.display = 'flex';
            restoreBtn.disabled = !this.isQuestionEdited(q);
        }
        
        const topicName = q.sourceTopic || this.topics[this.selectedTopicIndex]?.name || 'Random Test';
        document.getElementById('current-topic-name').textContent = `${topicName} (Batch ${this.currentBatch}/${this.totalBatches})`;
        document.getElementById('test-type-badge').textContent = this.questionType === 'sequential' ? 'Sequential' : 'Random';
        document.getElementById('question-text').textContent = q.question;
        
        const progress = ((this.currentQuestionIndex + 1) / this.currentQuestions.length) * 100;
        document.getElementById('test-progress-fill').style.width = `${progress}%`;
        document.getElementById('test-progress-text').textContent = `${this.currentQuestionIndex + 1}/${this.currentQuestions.length}`;
        
        this.renderOptions(q);
        this.updateNotes();
        this.updateNavigation();
        this.updateFlagButton();
        this.updateBookmarkButton();
        this.renderCompactGrid();
        this.updateNoteIconStrobe();
    }
    
    renderOptions(question) {
        const container = document.getElementById('options-container');
        if (!container) return;
        container.innerHTML = '';
        
        const selectedAnswer = this.quizAnswers[this.currentQuestionIndex];
        const correctAnswer = question.answer;
        
        question.options.forEach((option, index) => {
            const optionBtn = document.createElement('button');
            optionBtn.className = 'option-btn';
            
            if (selectedAnswer === index) {
                optionBtn.classList.add('selected');
                if (index === correctAnswer) optionBtn.classList.add('correct');
                else optionBtn.classList.add('incorrect');
            }
            if (selectedAnswer !== null && index === correctAnswer) optionBtn.classList.add('correct-answer');
            
            optionBtn.innerHTML = `<span class="option-label">${String.fromCharCode(65 + index)}</span><span class="option-text">${option}</span>`;
            
            if (selectedAnswer === null) {
                optionBtn.addEventListener('click', () => this.selectAnswer(index));
                optionBtn.style.cursor = 'pointer';
            } else {
                optionBtn.style.cursor = 'default';
                optionBtn.style.pointerEvents = 'none';
            }
            container.appendChild(optionBtn);
        });
    }
    
    selectAnswer(index) {
        this.quizAnswers[this.currentQuestionIndex] = index;
        this.currentSelectedAnswer = index;
        const isCorrect = index === this.currentQuestions[this.currentQuestionIndex].answer;
        this.storage.updateProgress(isCorrect);
        this.showAnswerFeedback(isCorrect);
        this.renderCompactGrid();
        setTimeout(() => this.renderQuestion(), 100);
    }
    
    showAnswerFeedback(isCorrect) {
        this.showToast(isCorrect ? 'Correct! ✅' : 'Incorrect! ❌', isCorrect ? 'success' : 'error');
    }
    
    prevQuestion() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.currentSelectedAnswer = this.quizAnswers[this.currentQuestionIndex];
            this.renderQuestion();
        }
    }
    
    nextQuestion() {
        if (this.currentQuestionIndex < this.currentQuestions.length - 1) {
            this.currentQuestionIndex++;
            this.currentSelectedAnswer = this.quizAnswers[this.currentQuestionIndex];
            this.renderQuestion();
        } else {
            this.showResults();
        }
    }
    
    updateNavigation() {
        const prevBtn = document.getElementById('prev-btn');
        const nextBtn = document.getElementById('next-btn');
        if (prevBtn) prevBtn.disabled = this.currentQuestionIndex === 0;
        if (nextBtn) nextBtn.textContent = this.currentQuestionIndex === this.currentQuestions.length - 1 ? 'Finish Test' : 'Next';
    }
    
    renderCompactGrid() {
        const compactGrid = document.getElementById('compact-grid');
        const gridItems = document.getElementById('compact-grid-items');
        if (!compactGrid || !gridItems || !this.quizStarted) return;
        
        if (this.currentQuestions.length > 0 && !this.editMode) {
            compactGrid.style.display = 'block';
            gridItems.innerHTML = '';
            for (let i = 0; i < this.currentQuestions.length; i++) {
                const item = document.createElement('div');
                item.className = 'compact-grid-item';
                item.dataset.index = i;
                item.textContent = i + 1;
                if (i === this.currentQuestionIndex) item.classList.add('current');
                if (this.quizAnswers[i] !== null) item.classList.add('answered');
                
                const question = this.currentQuestions[i];
                if (question) {
                    const topicId = this.selectedTopicIndex !== null ? this.selectedTopicIndex + 1 : (question.topicId || 1);
                    if (this.storage.isFlagged(question.question, topicId)) item.classList.add('flagged');
                    const bookmark = this.storage.getBookmark(topicId);
                    if (bookmark && bookmark.questionNumber === (this.questionsAnsweredSoFar + i)) item.classList.add('bookmarked');
                }
                
                item.addEventListener('click', () => this.jumpToQuestion(i));
                gridItems.appendChild(item);
            }
        } else {
            compactGrid.style.display = 'none';
        }
    }
    
    toggleCompactGrid() {
        const gridItems = document.getElementById('compact-grid-items');
        const toggleBtn = document.querySelector('.compact-grid-toggle i');
        if (gridItems) {
            if (gridItems.style.display === 'none' || gridItems.style.display === '') {
                gridItems.style.display = 'grid';
                if (toggleBtn) toggleBtn.className = 'fas fa-chevron-right';
            } else {
                gridItems.style.display = 'none';
                if (toggleBtn) toggleBtn.className = 'fas fa-chevron-left';
            }
        }
    }
    
    // ========== QUESTION GRID REMOVED - COMPLETELY DISABLED ==========
    renderQuestionGrid() {
        // Upper question navigator is REMOVED - only compact grid on the right remains
        const gridContainer = document.getElementById('question-grid-container');
        if (gridContainer) {
            gridContainer.style.display = 'none';
        }
    }
    // ========== END QUESTION GRID REMOVAL ==========
    
    jumpToQuestion(index) {
        if (index >= 0 && index < this.currentQuestions.length) {
            this.currentQuestionIndex = index;
            this.currentSelectedAnswer = this.quizAnswers[index];
            this.renderQuestion();
            this.renderCompactGrid();
            this.showToast(`Jumped to question ${index + 1}`, 'info');
        }
    }
    
    loadEditedQuestions() {
        const saved = localStorage.getItem('module07_edited_questions');
        return saved ? JSON.parse(saved) : {};
    }
    
    saveEditedQuestions() {
        localStorage.setItem('module07_edited_questions', JSON.stringify(this.editedQuestions));
    }
    
    getQuestionUniqueId(question, topicId = null) {
        const questionText = question.question.substring(0, 50).replace(/[^a-zA-Z0-9]/g, '_');
        if (topicId) return `${topicId}_${questionText}`;
        if (this.selectedTopicIndex !== null) return `${this.selectedTopicIndex + 1}_${questionText}`;
        const qTopicId = question.topicId || 'random';
        return `${qTopicId}_${questionText}`;
    }
    
    isQuestionEdited(question) {
        return this.editedQuestions[this.getQuestionUniqueId(question)] !== undefined;
    }
    
    getQuestionVersion(question, topicId = null) {
        const questionId = this.getQuestionUniqueId(question, topicId);
        return this.editedQuestions[questionId] || question;
    }
    
    enterEditMode() {
        if (this.editMode) return;
        this.stopTimer();
        
        const gridContainer = document.getElementById('question-grid-container');
        if (gridContainer) gridContainer.style.display = 'none';
        const compactGrid = document.getElementById('compact-grid');
        if (compactGrid) compactGrid.style.display = 'none';
        
        this.editMode = true;
        const currentQ = this.currentQuestions[this.currentQuestionIndex];
        if (!currentQ) return;
        this.tempSelectedAnswer = currentQ.answer;
        
        const questionId = this.getQuestionUniqueId(currentQ);
        if (!this.originalQuestions[questionId]) {
            this.originalQuestions[questionId] = {
                question: currentQ.question,
                options: [...currentQ.options],
                answer: currentQ.answer
            };
        }
        
        document.querySelector('.question-container').classList.add('edit-mode');
        const questionHeader = document.querySelector('.question-header');
        if (!document.getElementById('edit-mode-indicator')) {
            const indicator = document.createElement('span');
            indicator.id = 'edit-mode-indicator';
            indicator.className = 'edit-mode-indicator';
            indicator.innerHTML = '<i class="fas fa-pencil-alt"></i> EDIT MODE';
            questionHeader.appendChild(indicator);
        }
        
        const questionTextEl = document.getElementById('question-text');
        const currentText = questionTextEl.textContent;
        questionTextEl.innerHTML = `<textarea id="edit-question-text" class="edit-question-textarea" rows="3">${currentText}</textarea>`;
        this.renderEditableOptions(currentQ);
        
        document.getElementById('prev-btn').disabled = true;
        document.getElementById('next-btn').disabled = true;
        document.querySelectorAll('.test-actions .action-icon').forEach(btn => btn.style.display = 'none');
        document.getElementById('edit-question-btn').style.display = 'none';
        document.getElementById('restore-question-btn').style.display = 'none';
        this.addEditActionButtons();
        this.showToast('Edit mode activated', 'info');
    }
    
    renderEditableOptions(question) {
        const container = document.getElementById('options-container');
        if (!container) return;
        container.innerHTML = '';
        
        question.options.forEach((option, index) => {
            const optionBtn = document.createElement('button');
            optionBtn.className = 'option-btn edit-option-btn';
            if (index === this.tempSelectedAnswer) optionBtn.classList.add('selected-correct');
            optionBtn.innerHTML = `
                <span class="option-label">${String.fromCharCode(65 + index)}</span>
                <span class="option-text"><textarea class="edit-option-textarea" data-index="${index}" rows="2">${option}</textarea></span>
                <span class="edit-badge"><i class="fas fa-check-circle"></i> Set as Correct</span>
            `;
            optionBtn.addEventListener('click', (e) => {
                if (e.target.tagName === 'TEXTAREA') return;
                container.querySelectorAll('.option-btn').forEach(btn => btn.classList.remove('selected-correct'));
                optionBtn.classList.add('selected-correct');
                this.tempSelectedAnswer = index;
                this.showToast(`Option ${String.fromCharCode(65 + index)} set as correct`, 'success');
            });
            container.appendChild(optionBtn);
        });
        
        document.querySelectorAll('.edit-option-textarea').forEach(textarea => {
            textarea.addEventListener('input', function() {
                this.style.height = 'auto';
                this.style.height = (this.scrollHeight) + 'px';
            });
            textarea.dispatchEvent(new Event('input'));
        });
    }
    
    addEditActionButtons() {
        const questionContainer = document.querySelector('.question-container');
        const existingBar = document.getElementById('edit-actions-bar');
        if (existingBar) existingBar.remove();
        const actionBar = document.createElement('div');
        actionBar.id = 'edit-actions-bar';
        actionBar.className = 'edit-actions-bar';
        actionBar.innerHTML = `
            <button class="cancel-edit-btn" id="cancel-edit-btn"><i class="fas fa-times"></i> Cancel</button>
            <button class="save-edit-btn" id="save-edit-btn"><i class="fas fa-save"></i> Save Changes</button>
        `;
        questionContainer.appendChild(actionBar);
        document.getElementById('cancel-edit-btn').addEventListener('click', () => this.exitEditMode(true));
        document.getElementById('save-edit-btn').addEventListener('click', () => this.saveEditedQuestion());
    }
    
    exitEditMode(cancel = false) {
        this.editMode = false;
        
        const gridContainer = document.getElementById('question-grid-container');
        if (gridContainer) gridContainer.style.display = 'none';
        
        const compactGrid = document.getElementById('compact-grid');
        if (compactGrid && this.currentQuestions.length > 0) {
            compactGrid.style.display = 'block';
            this.renderCompactGrid();
        }
        
        if (this.questionType === 'random' || this.selectedTopicIndex === null) this.startTimer();
        
        document.querySelector('.question-container').classList.remove('edit-mode');
        const indicator = document.getElementById('edit-mode-indicator');
        if (indicator) indicator.remove();
        const actionBar = document.getElementById('edit-actions-bar');
        if (actionBar) actionBar.remove();
        this.renderQuestion();
        
        document.getElementById('prev-btn').disabled = this.currentQuestionIndex === 0;
        document.getElementById('next-btn').disabled = false;
        document.querySelectorAll('.test-actions .action-icon').forEach(btn => btn.style.display = 'flex');
        document.getElementById('edit-question-btn').style.display = 'flex';
        document.getElementById('restore-question-btn').style.display = 'flex';
        if (cancel) this.showToast('Edit cancelled', 'info');
    }
    
    saveEditedQuestion() {
        const currentQ = this.currentQuestions[this.currentQuestionIndex];
        const questionId = this.getQuestionUniqueId(currentQ);
        const editedQuestionText = document.getElementById('edit-question-text')?.value || currentQ.question;
        const optionTextareas = document.querySelectorAll('.edit-option-textarea');
        const editedOptions = [];
        optionTextareas.forEach(textarea => editedOptions.push(textarea.value));
        
        if (editedOptions.length !== currentQ.options.length) {
            this.showToast(`Error: Expected ${currentQ.options.length} options`, 'error');
            return;
        }
        if (this.tempSelectedAnswer === null || this.tempSelectedAnswer === undefined) {
            this.showToast('Please select a correct answer', 'warning');
            return;
        }
        
        const editedQuestion = {
            question: editedQuestionText,
            options: editedOptions,
            answer: this.tempSelectedAnswer,
            originalId: questionId,
            lastEdited: new Date().toISOString()
        };
        
        this.editedQuestions[questionId] = editedQuestion;
        this.saveEditedQuestions();
        Object.assign(currentQ, editedQuestion);
        
        if (this.selectedTopicIndex !== null) {
            const topicIndex = this.selectedTopicIndex;
            const originalIndex = this.currentQuestions.findIndex(q => this.getQuestionUniqueId(q) === questionId);
            if (originalIndex !== -1 && this.topics[topicIndex] && this.topics[topicIndex].data) {
                Object.assign(this.topics[topicIndex].data[originalIndex], editedQuestion);
            }
        }
        
        this.exitEditMode(false);
        document.getElementById('restore-question-btn').disabled = false;
        this.showToast('Question saved successfully!', 'success');
    }
    
    restoreOriginalQuestion() {
        const currentQ = this.currentQuestions[this.currentQuestionIndex];
        const questionId = this.getQuestionUniqueId(currentQ);
        
        if (!this.originalQuestions[questionId] && !this.editedQuestions[questionId]?.originalId) {
            this.showToast('No original version found', 'warning');
            return;
        }
        
        let originalVersion = this.originalQuestions[questionId];
        if (!originalVersion) {
            const topicIndex = this.selectedTopicIndex !== null ? this.selectedTopicIndex : (parseInt(currentQ.topicId) - 1);
            if (topicIndex >= 0 && topicIndex < this.topics.length && this.topics[topicIndex] && this.topics[topicIndex].data) {
                const topic = this.topics[topicIndex];
                originalVersion = topic.data.find(q => q.question.includes(currentQ.question.substring(0, 30)));
            }
        }
        
        if (originalVersion) {
            Object.assign(currentQ, originalVersion);
            delete this.editedQuestions[questionId];
            this.saveEditedQuestions();
            this.renderQuestion();
            document.getElementById('restore-question-btn').disabled = true;
            this.showToast('Question restored to original', 'success');
        } else {
            this.showToast('Could not find original version', 'error');
        }
    }
    
    editNote() {
        this.showModal('notes-modal');
    }
    
    showResults() {
        let score = 0;
        this.currentQuestions.forEach((question, index) => {
            if (this.quizAnswers[index] !== null && this.quizAnswers[index] === question.answer) score++;
        });
        
        const total = this.currentQuestions.length;
        const percentage = Math.round((score / total) * 100);
        const passed = percentage >= 75;
        const topicName = this.selectedTopicIndex !== null ? this.topics[this.selectedTopicIndex].name : 'Random Test';
        this.storage.saveQuizResult(topicName, score, total, percentage);
        this.updateResultsUI(score, total, percentage, passed, topicName);
        this.questionsAnsweredSoFar += total;
        this.showScreen('results');
        this.quizResults = { score, totalQuestions: total, percentage, passed, topicName, answers: this.quizAnswers };
    }
    
    updateResultsUI(score, total, percentage, passed, topicName) {
        const resultIcon = document.getElementById('result-icon');
        if (resultIcon) {
            resultIcon.innerHTML = passed ? '<i class="fas fa-trophy"></i>' : '<i class="fas fa-redo"></i>';
            resultIcon.style.background = passed ? 'linear-gradient(135deg, var(--accent-color), var(--primary-color))' : 'linear-gradient(135deg, var(--secondary-color), var(--warning-color))';
        }
        
        const resultTitle = document.getElementById('result-title');
        if (resultTitle) {
            resultTitle.textContent = passed ? 'Batch Completed!' : 'Batch Completed';
            resultTitle.style.color = passed ? 'var(--accent-color)' : 'var(--secondary-color)';
        }
        
        document.getElementById('result-subtitle').textContent = `${topicName} (Batch ${this.currentBatch}/${this.totalBatches})`;
        document.getElementById('score-percentage').textContent = `${percentage}%`;
        document.getElementById('score-text').textContent = `${score}/${total} Correct`;
        
        const passIndicator = document.getElementById('pass-indicator');
        if (passIndicator) {
            passIndicator.textContent = passed ? 'PASS' : 'FAIL';
            passIndicator.style.background = passed ? 'var(--accent-color)' : 'var(--danger-color)';
        }
        
        document.getElementById('correct-count').textContent = score;
        document.getElementById('incorrect-count').textContent = total - score;
        document.getElementById('total-questions-count').textContent = total;
        
        const scoreCircle = document.querySelector('.score-circle');
        if (scoreCircle) {
            scoreCircle.style.background = passed ? `conic-gradient(var(--accent-color) ${percentage}%, var(--gray-color) 0%)` : `conic-gradient(var(--secondary-color) ${percentage}%, var(--gray-color) 0%)`;
        }
        
        const continueBtn = document.getElementById('continue-btn');
        if (continueBtn) {
            if (this.questionType === 'random' || this.selectedTopicIndex === null) {
                const usedIndexesKey = 'module07_random_test_used_indexes';
                const usedIndexes = JSON.parse(localStorage.getItem(usedIndexesKey)) || [];
                const remainingQuestions = (this.allQuestionsPool?.length || 0) - usedIndexes.length;
                if (remainingQuestions > 0) {
                    continueBtn.style.display = 'inline-flex';
                    continueBtn.innerHTML = `<i class="fas fa-play"></i> Next Batch (${Math.min(remainingQuestions, 60)} questions)`;
                } else {
                    continueBtn.style.display = 'none';
                }
            } else {
                const remainingQuestions = this.totalQuestionsInTopic - this.questionsAnsweredSoFar;
                if (remainingQuestions > 0 && this.selectedQuestionCount && this.selectedTopicIndex !== null) {
                    continueBtn.style.display = 'inline-flex';
                    continueBtn.innerHTML = `<i class="fas fa-play"></i> Next Batch (${Math.min(remainingQuestions, this.selectedQuestionCount)} questions)`;
                } else {
                    continueBtn.style.display = 'none';
                }
            }
        }
    }
    
    continueTest() {
        if (this.selectedTopicIndex === null && this.questionType === 'random') {
            this.continueRandomTest();
            return;
        }
        if (this.selectedTopicIndex === null) {
            this.showToast('Please select a topic first!', 'warning');
            return;
        }
        
        const topic = this.topics[this.selectedTopicIndex];
        const topicId = topic.id;
        const currentLangData = this.getTopicData(topicId);
        const totalQuestions = currentLangData.length;
        
        if (this.questionsAnsweredSoFar >= totalQuestions) {
            this.showToast('All questions completed!', 'info');
            return;
        }
        
        this.currentBatch++;
        const questionsPerBatch = this.selectedQuestionCount || totalQuestions;
        const startIndex = this.questionsAnsweredSoFar;
        const endIndex = Math.min(startIndex + questionsPerBatch, totalQuestions);
        this.quizAnswers = new Array(endIndex - startIndex).fill(null);
        this.currentQuestionIndex = 0;
        this.currentSelectedAnswer = null;
        this.quizStarted = true;
        
        this.currentQuestions = currentLangData.slice(startIndex, endIndex);
        
        this.showScreen('test');
        this.renderQuestion();
        this.showToast(`Batch ${this.currentBatch}/${this.totalBatches} started!`, 'success');
    }
    
    continueRandomTest() {
        const usedIndexesKey = 'module07_random_test_used_indexes';
        let usedIndexes = JSON.parse(localStorage.getItem(usedIndexesKey)) || [];
        this.currentBatch = Math.floor(usedIndexes.length / 60) + 1;
        
        let allQuestions = [];
        this.topics.forEach(topic => {
            const topicData = this.getTopicData(topic.id);
            if (topicData && topicData.length > 0) {
                allQuestions.push(...topicData.map(q => ({ ...q, sourceTopic: topic.name, topicId: topic.id, uniqueId: `${topic.id}_${q.question.substring(0, 50)}` })));
            }
        });
        
        const uniqueQuestionsMap = new Map();
        allQuestions.forEach(q => {
            if (!uniqueQuestionsMap.has(q.uniqueId)) {
                uniqueQuestionsMap.set(q.uniqueId, q);
            }
        });
        allQuestions = Array.from(uniqueQuestionsMap.values());
        
        const availableQuestions = allQuestions.filter((_, index) => !usedIndexes.includes(index));
        if (availableQuestions.length === 0) {
            this.showToast('All questions completed! Starting fresh...', 'info');
            localStorage.removeItem(usedIndexesKey);
            this.startRandomTest(1);
            return;
        }
        
        const takeCount = Math.min(60, availableQuestions.length);
        let selectedQuestions = [...availableQuestions].slice(0, takeCount);
        for (let i = selectedQuestions.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [selectedQuestions[i], selectedQuestions[j]] = [selectedQuestions[j], selectedQuestions[i]];
        }
        
        this.currentQuestions = selectedQuestions;
        const newUsedIndexes = [...usedIndexes, ...this.currentQuestions.map(q => allQuestions.findIndex(aq => aq.uniqueId === q.uniqueId))];
        localStorage.setItem(usedIndexesKey, JSON.stringify(newUsedIndexes.filter((v, i, a) => a.indexOf(v) === i)));
        
        this.selectedTopicIndex = null;
        this.questionType = 'random';
        this.quizAnswers = new Array(this.currentQuestions.length).fill(null);
        this.currentQuestionIndex = 0;
        this.currentSelectedAnswer = null;
        this.quizStarted = true;
        this.questionsAnsweredSoFar = 0;
        this.totalQuestionsInTopic = this.currentQuestions.length;
        this.allQuestionsPool = allQuestions;
        this.totalBatches = Math.ceil(allQuestions.length / 60);
        
        this.showScreen('test');
        this.renderQuestion();
        this.startTimer();
        this.showToast(`Batch ${this.currentBatch}/${this.totalBatches} started!`, 'success');
    }
    
    retakeTest() {
        if (this.currentScreen === 'results') this.retakeCurrentBatch();
        else this.retakeFromBeginning();
    }
    
    retakeCurrentBatch() {
        this.quizStarted = true;
        this.currentQuestionIndex = 0;
        this.currentSelectedAnswer = null;
        
        if (this.selectedTopicIndex !== null) {
            const topic = this.topics[this.selectedTopicIndex];
            const topicId = topic.id;
            const currentLangData = this.getTopicData(topicId);
            const totalQuestions = currentLangData.length;
            const questionsPerBatch = this.selectedQuestionCount || totalQuestions;
            const batchToRetake = Math.max(1, this.currentBatch);
            const startIndex = (batchToRetake - 1) * questionsPerBatch;
            const endIndex = Math.min(startIndex + questionsPerBatch, totalQuestions);
            this.quizAnswers = new Array(endIndex - startIndex).fill(null);
            
            if (this.questionType === 'sequential') {
                this.currentQuestions = currentLangData.slice(startIndex, endIndex);
            } else {
                let availableQuestions = [...currentLangData].slice(startIndex, endIndex);
                for (let i = availableQuestions.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [availableQuestions[i], availableQuestions[j]] = [availableQuestions[j], availableQuestions[i]];
                }
                this.currentQuestions = availableQuestions;
            }
            this.questionsAnsweredSoFar = (batchToRetake - 1) * questionsPerBatch;
            this.showScreen('test');
            this.renderQuestion();
            this.showToast(`Retaking Batch ${batchToRetake}`, 'success');
        } else {
            this.quizAnswers = new Array(this.currentQuestions.length).fill(null);
            this.showScreen('test');
            this.renderQuestion();
            this.startTimer();
            this.showToast('Retaking random test', 'success');
        }
    }
    
    retakeFromBeginning() {
        this.stopTimer();
        if (this.questionType === 'random' || this.selectedTopicIndex === null) {
            this.resetRandomTest();
            this.startRandomTest(1);
        } else {
            this.quizStarted = false;
            this.currentQuestionIndex = 0;
            this.currentSelectedAnswer = null;
            this.quizAnswers = [];
            this.currentBatch = 1;
            this.questionsAnsweredSoFar = 0;
            if (this.selectedTopicIndex !== null) this.startTest();
            else this.startRandomTest(1);
        }
    }
    
    reviewResults() {
        this.createReviewScreen();
        this.showScreen('review');
        this.renderReviewResults();
    }
    
    createReviewScreen() {
        if (document.getElementById('review-screen')) return;
        const reviewScreen = document.createElement('section');
        reviewScreen.id = 'review-screen';
        reviewScreen.className = 'screen';
        reviewScreen.innerHTML = `
            <div class="screen-header">
                <button class="back-btn" onclick="showScreen('results')"><i class="fas fa-arrow-left"></i></button>
                <h2>Review Test</h2>
            </div>
            <div class="screen-content">
                <div class="review-container" id="review-container"></div>
                <div class="action-bar">
                    <button class="btn outline" onclick="showScreen('results')"><i class="fas fa-arrow-left"></i> Back to Results</button>
                    <button class="btn primary" onclick="retakeTest()"><i class="fas fa-redo"></i> Retake Test</button>
                </div>
            </div>
        `;
        document.querySelector('.main-container').appendChild(reviewScreen);
    }
    
    renderReviewResults() {
        const container = document.getElementById('review-container');
        if (!container || !this.currentQuestions || !this.quizAnswers) return;
        container.innerHTML = '';
        
        this.currentQuestions.forEach((question, index) => {
            const userAnswer = this.quizAnswers[index];
            const isCorrect = userAnswer !== null && userAnswer === question.answer;
            const reviewItem = document.createElement('div');
            reviewItem.className = 'review-item';
            reviewItem.innerHTML = `
                <div class="review-header">
                    <span class="question-number">Q${index + 1}</span>
                    <span class="review-status ${isCorrect ? 'correct' : 'incorrect'}">${isCorrect ? '✓ Correct' : '✗ Incorrect'}</span>
                </div>
                <div class="review-question">${this.escapeHtml(question.question)}</div>
                <div class="review-options">
                    ${question.options.map((option, optIndex) => {
                        let className = 'review-option';
                        if (optIndex === question.answer) className += ' correct';
                        if (optIndex === userAnswer) className += ' selected';
                        if (userAnswer === optIndex && userAnswer !== question.answer) className += ' incorrect';
                        return `<div class="${className}">${String.fromCharCode(65 + optIndex)}. ${this.escapeHtml(option)}${optIndex === question.answer ? ' (Correct)' : ''}${optIndex === userAnswer && userAnswer !== question.answer ? ' (Your Answer)' : ''}</div>`;
                    }).join('')}
                </div>
            `;
            container.appendChild(reviewItem);
        });
    }
    
    loadNotesContent() {
        const modalBody = document.querySelector('#notes-modal .modal-body');
        if (!modalBody) return;
        const questionId = this.getQuestionId();
        const note = this.storage.getNote(questionId);
        modalBody.innerHTML = `
            <div class="notes-editor">
                <textarea id="note-textarea" placeholder="Type your notes here... (Supports up to 2000 characters)" maxlength="2000">${note ? note.text : ''}</textarea>
                <div class="notes-actions">
                    <button class="btn outline" onclick="closeModal('notes-modal')"><i class="fas fa-times"></i> Cancel</button>
                    <button class="btn primary" onclick="saveNote()"><i class="fas fa-save"></i> Save Note</button>
                </div>
            </div>
        `;
    }
    
    updateNotes() {
        const questionId = this.getQuestionId();
        const note = this.storage.getNote(questionId);
        const notesSection = document.getElementById('notes-section');
        const noteText = document.getElementById('saved-note-text');
        if (notesSection && noteText) {
            if (note) {
                notesSection.style.display = 'block';
                noteText.textContent = note.text;
            } else {
                notesSection.style.display = 'none';
            }
        }
    }
    
    saveNote() {
        const textarea = document.getElementById('note-textarea');
        if (!textarea) return;
        const noteText = textarea.value.trim();
        const questionId = this.getQuestionId();
        
        if (noteText) {
            this.storage.saveNote(questionId, noteText);
            this.showToast('Note saved successfully!', 'success');
        } else {
            this.storage.deleteNote(questionId);
            this.showToast('Note cleared!', 'info');
        }
        this.closeModal('notes-modal');
        this.updateNotes();
        this.updateNoteIconStrobe();
    }
    
    getQuestionId() {
        const currentQ = this.currentQuestions[this.currentQuestionIndex];
        if (!currentQ) return 'unknown';
        const questionText = currentQ.question.substring(0, 50).replace(/[^a-zA-Z0-9]/g, '_');
        if (this.selectedTopicIndex !== null) return `topic_${this.selectedTopicIndex + 1}_${questionText}`;
        const topicId = currentQ.topicId || 'random';
        return `random_${topicId}_${questionText}`;
    }
    
    renderFlaggedQuestions(sortBy = 'date') {
        const modalBody = document.querySelector('#flagged-modal .modal-body');
        if (!modalBody) return;
        const flags = this.storage.getFlags();
        
        if (flags.length === 0) {
            modalBody.innerHTML = `<div class="empty-state"><i class="fas fa-flag"></i><h4>No Flagged Questions</h4><p>Flag questions during tests to review them here</p></div>`;
            return;
        }
        
        let sortedFlags = [...flags];
        if (sortBy === 'topic') {
            sortedFlags.sort((a, b) => a.topicName.localeCompare(b.topicName));
        } else {
            sortedFlags.sort((a, b) => new Date(b.date) - new Date(a.date));
        }
        
        let html = `<div class="flagged-list"><div class="flags-count"><span>${flags.length} Flagged Questions</span></div>`;
        
        for (const flag of sortedFlags) {
            const fullQuestion = this.getFullQuestionFromFlag(flag);
            
            html += `
                <div class="flagged-item expanded">
                    <div class="flagged-header">
                        <span class="flagged-topic">${this.escapeHtml(flag.topicName)}</span>
                        <span class="flagged-date">${new Date(flag.date).toLocaleDateString()}</span>
                    </div>
                    <div class="flagged-question">${this.escapeHtml(flag.question)}</div>
                    <div class="flagged-options">
                        ${fullQuestion ? this.renderFlaggedOptions(fullQuestion) : '<p class="no-options">Options not available</p>'}
                    </div>
                    <div class="flagged-answer-info">
                        <strong>Correct Answer:</strong> ${fullQuestion ? this.getCorrectAnswerText(fullQuestion) : 'Not available'}
                    </div>
                    <div class="flagged-actions">
                        <button class="btn small outline" onclick="app.reviewFlaggedQuestion(${flag.topicId}, '${this.escapeString(flag.question)}')">
                            <i class="fas fa-eye"></i> Review in Test
                        </button>
                        <button class="btn small danger" onclick="app.removeFlag(${flag.id})">
                            <i class="fas fa-trash"></i> Remove Flag
                        </button>
                    </div>
                </div>
            `;
        }
        html += `</div>`;
        modalBody.innerHTML = html;
    }
    
    getFullQuestionFromFlag(flag) {
        const topicIndex = flag.topicId - 1;
        if (topicIndex >= 0 && topicIndex < this.topics.length) {
            const topic = this.topics[topicIndex];
            const dataSource = this.getTopicData(topic.id);
            const question = dataSource.find(q => q.question === flag.question);
            if (question) return question;
        }
        return null;
    }
    
    renderFlaggedOptions(question) {
        if (!question.options) return '<p class="no-options">Options not available</p>';
        
        const correctAnswerIndex = question.answer;
        return `
            <div class="flagged-options-list">
                ${question.options.map((option, idx) => `
                    <div class="flagged-option ${idx === correctAnswerIndex ? 'correct-option' : ''}">
                        <span class="option-letter">${String.fromCharCode(65 + idx)}.</span>
                        <span class="option-text">${this.escapeHtml(option)}</span>
                        ${idx === correctAnswerIndex ? '<span class="correct-badge"><i class="fas fa-check-circle"></i> Correct</span>' : ''}
                    </div>
                `).join('')}
            </div>
        `;
    }
    
    getCorrectAnswerText(question) {
        if (!question.options || question.answer === undefined) return 'Not available';
        const letter = String.fromCharCode(65 + question.answer);
        return `${letter}. ${question.options[question.answer]}`;
    }
    
    escapeHtml(str) {
        if (!str) return '';
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }
    
    escapeString(str) {
        return str.replace(/'/g, "\\'").replace(/"/g, '&quot;');
    }
    
    removeFlag(flagId) {
        this.storage.removeFlag(flagId);
        this.showToast('Flag removed!', 'success');
        const sortSelect = document.getElementById('flag-sort');
        const currentSort = sortSelect ? sortSelect.value : 'date';
        this.renderFlaggedQuestions(currentSort);
        this.updateHomeStats();
    }
    
    reviewFlaggedQuestion(topicId, questionText) {
        const topicIndex = topicId - 1;
        if (topicIndex >= 0 && topicIndex < this.topics.length) {
            const topic = this.topics[topicIndex];
            const dataSource = this.getTopicData(topic.id);
            const questionIndex = dataSource.findIndex(q => q.question === questionText);
            
            if (questionIndex !== -1) {
                this.selectedTopicIndex = topicIndex;
                this.quizStarted = true;
                this.questionType = 'sequential';
                this.currentBatch = 1;
                this.totalBatches = 1;
                this.questionsAnsweredSoFar = 0;
                
                let questionsPerBatch = dataSource.length;
                if (this.selectedQuestionCount && this.selectedQuestionCount > 0) questionsPerBatch = this.selectedQuestionCount;
                
                const startIndex = (this.currentBatch - 1) * questionsPerBatch;
                const endIndex = Math.min(startIndex + questionsPerBatch, dataSource.length);
                this.quizAnswers = new Array(endIndex - startIndex).fill(null);
                this.currentQuestions = dataSource.slice(startIndex, endIndex);
                this.currentQuestionIndex = questionIndex - startIndex;
                if (this.currentQuestionIndex < 0) this.currentQuestionIndex = 0;
                this.currentSelectedAnswer = null;
                
                this.closeModal('flagged-modal');
                this.showScreen('test');
                this.renderQuestion();
                this.showToast(`Reviewing flagged question`, 'success');
            }
        }
    }
    
    toggleFlag() {
        if (this.selectedTopicIndex === null) {
            this.showToast('Please select a topic first!', 'warning');
            return;
        }
        const question = this.currentQuestions[this.currentQuestionIndex];
        const topicName = this.topics[this.selectedTopicIndex].name;
        const topicId = this.selectedTopicIndex + 1;
        const globalQuestionNumber = this.questionsAnsweredSoFar + this.currentQuestionIndex;
        
        if (this.storage.isFlagged(question.question, topicId)) {
            this.storage.removeFlagByQuestion(question.question, topicId);
            this.showToast('Question unflagged!', 'info');
        } else {
            this.storage.saveFlag(question, topicName, topicId);
            this.showToast(`Question ${globalQuestionNumber + 1} flagged!`, 'success');
        }
        this.updateFlagButton();
        this.updateHomeStats();
        this.renderCompactGrid();
    }
    
    updateFlagButton() {
        const flagBtn = document.getElementById('flag-question-btn');
        if (!flagBtn || this.selectedTopicIndex === null) return;
        const question = this.currentQuestions[this.currentQuestionIndex];
        const isFlagged = this.storage.isFlagged(question.question, this.selectedTopicIndex + 1);
        flagBtn.innerHTML = isFlagged ? '<i class="fas fa-flag"></i>' : '<i class="far fa-flag"></i>';
        flagBtn.style.color = isFlagged ? 'var(--secondary-color)' : 'var(--light-color)';
    }
    
    toggleBookmark() {
        if (this.selectedTopicIndex === null) {
            this.showToast('Please select a topic first!', 'warning');
            return;
        }
        
        const topicId = this.selectedTopicIndex + 1;
        const globalQuestionNumber = this.questionsAnsweredSoFar + this.currentQuestionIndex;
        const currentBookmark = this.storage.getBookmark(topicId);
        const topic = this.topics[this.selectedTopicIndex];
        const totalQuestions = topic.data.length;
        const questionsPerBatch = this.selectedQuestionCount || totalQuestions;
        
        if (currentBookmark && currentBookmark.questionNumber === globalQuestionNumber) {
            this.storage.removeBookmark(topicId);
            this.showToast('Bookmark removed!', 'info');
        } else {
            this.storage.saveBookmark(topicId, globalQuestionNumber, topic.name, questionsPerBatch);
            this.showToast(`Question ${globalQuestionNumber + 1} bookmarked!`, 'success');
        }
        this.updateBookmarkButton();
        this.updateHomeStats();
        this.renderCompactGrid();
    }
    
    renderBookmarks() {
        const modalBody = document.querySelector('#bookmarks-modal .modal-body');
        if (!modalBody) return;
        const bookmarks = this.storage.getBookmarks();
        const bookmarkEntries = Object.entries(bookmarks);
        
        if (bookmarkEntries.length === 0) {
            modalBody.innerHTML = `<div class="empty-state"><i class="fas fa-bookmark"></i><h4>No Bookmarks</h4><p>Bookmark questions during tests to save them here</p></div>`;
            return;
        }
        
        let html = `<div class="bookmarks-list"><div class="bookmarks-count"><span>${bookmarkEntries.length} Bookmarks</span></div>`;
        
        for (const [topicId, bookmark] of bookmarkEntries) {
            const topicIndex = parseInt(topicId) - 1;
            const topicName = topicIndex >= 0 && topicIndex < this.topics.length ? this.topics[topicIndex].name : `Topic ${topicId}`;
            const topic = this.topics[topicIndex];
            const totalQuestions = topic ? topic.data.length : 0;
            const questionNumber = bookmark.questionNumber + 1;
            const questionsPerBatch = bookmark.questionsPerBatch || this.selectedQuestionCount || 10;
            const batchNumber = Math.ceil(questionNumber / questionsPerBatch);
            const totalBatches = Math.ceil(totalQuestions / questionsPerBatch);
            
            html += `
                <div class="bookmark-item">
                    <div class="bookmark-content">
                        <div class="bookmark-header">
                            <span class="bookmark-topic">${this.escapeHtml(topicName)}</span>
                            <span class="bookmark-date">${new Date(bookmark.date).toLocaleDateString()}</span>
                        </div>
                        <div class="bookmark-details">
                            <div class="bookmark-position"><i class="fas fa-question-circle"></i> Question ${questionNumber} of ${totalQuestions}</div>
                            <div class="bookmark-batch-info"><i class="fas fa-layer-group"></i> ${questionsPerBatch} questions per batch</div>
                            <div class="bookmark-batch-position"><i class="fas fa-stream"></i> Batch ${batchNumber}/${totalBatches}</div>
                        </div>
                        <div class="bookmark-actions">
                            <button class="btn small primary" onclick="app.goToBookmark(${topicId}, ${bookmark.questionNumber})">
                                <i class="fas fa-play"></i> Go To
                            </button>
                            <button class="btn small danger" onclick="app.removeBookmark(${topicId})">
                                <i class="fas fa-trash"></i> Remove
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }
        html += `</div>`;
        modalBody.innerHTML = html;
    }
    
    goToBookmark(topicId, questionNumber) {
        const topicIndex = topicId - 1;
        if (topicIndex >= 0 && topicIndex < this.topics.length) {
            const topic = this.topics[topicIndex];
            const dataSource = this.getTopicData(topic.id);
            const totalQuestions = dataSource.length;
            const bookmark = this.storage.getBookmark(topicId);
            const questionsPerBatch = bookmark?.questionsPerBatch || this.selectedQuestionCount || totalQuestions;
            
            this.selectedQuestionCount = questionsPerBatch;
            this.selectedTopicIndex = topicIndex;
            this.quizStarted = true;
            this.questionType = 'sequential';
            this.currentBatch = Math.floor(questionNumber / questionsPerBatch) + 1;
            this.totalBatches = Math.ceil(totalQuestions / questionsPerBatch);
            this.questionsAnsweredSoFar = (this.currentBatch - 1) * questionsPerBatch;
            
            const startIndex = (this.currentBatch - 1) * questionsPerBatch;
            const endIndex = Math.min(startIndex + questionsPerBatch, totalQuestions);
            this.quizAnswers = new Array(endIndex - startIndex).fill(null);
            this.currentQuestions = dataSource.slice(startIndex, endIndex);
            this.currentQuestionIndex = questionNumber - startIndex;
            
            if (this.currentQuestionIndex < 0) this.currentQuestionIndex = 0;
            if (this.currentQuestionIndex >= this.currentQuestions.length) this.currentQuestionIndex = this.currentQuestions.length - 1;
            this.currentSelectedAnswer = null;
            
            this.closeModal('bookmarks-modal');
            this.showScreen('test');
            this.renderQuestion();
            this.showToast(`Resuming from question ${questionNumber + 1}`, 'success');
        }
    }
    
    updateBookmarkButton() {
        const bookmarkBtn = document.getElementById('bookmark-question-btn');
        if (!bookmarkBtn || this.selectedTopicIndex === null) return;
        const topicId = this.selectedTopicIndex + 1;
        const currentBookmark = this.storage.getBookmark(topicId);
        const globalQuestionNumber = this.questionsAnsweredSoFar + this.currentQuestionIndex;
        const isBookmarked = currentBookmark && currentBookmark.questionNumber === globalQuestionNumber;
        bookmarkBtn.innerHTML = isBookmarked ? '<i class="fas fa-bookmark"></i>' : '<i class="far fa-bookmark"></i>';
        bookmarkBtn.style.color = isBookmarked ? 'var(--warning-color)' : 'var(--light-color)';
    }
    
    loadQuestionGroups() {
        const saved = localStorage.getItem('module07_question_groups');
        return saved ? JSON.parse(saved) : {};
    }
    
    saveQuestionGroups() {
        localStorage.setItem('module07_question_groups', JSON.stringify(this.questionGroups));
    }
    
    showGroupModal() {
        if (!this.quizStarted || this.currentQuestions.length === 0) {
            this.showToast('Please start a test first to use groups!', 'warning');
            return;
        }
        
        this.renderGroupsModal();
        this.showModal('group-modal');
    }
    
    renderGroupsModal() {
        const modalBody = document.getElementById('group-modal-body');
        if (!modalBody) return;
        
        const groups = this.questionGroups;
        const groupNames = Object.keys(groups);
        const currentQuestion = this.currentQuestions[this.currentQuestionIndex];
        const questionPreview = currentQuestion ? 
            `<div class="current-question-preview">
                <i class="fas fa-question-circle"></i> 
                <span>Current: ${this.escapeHtml(currentQuestion.question.substring(0, 60))}...</span>
            </div>` : '';
        
        let html = `
            <div class="groups-container">
                ${groupNames.length === 0 ? `
                    <div class="empty-state">
                        <i class="fas fa-layer-group"></i>
                        <h4>No Groups Created</h4>
                        <p>Create your first group below to start saving questions</p>
                    </div>
                ` : `
                    <div class="groups-list">
                        ${groupNames.map(groupName => `
                            <div class="group-card">
                                <div class="group-header">
                                    <span class="group-name">📁 ${this.escapeHtml(groupName)}</span>
                                    <div class="group-stats">
                                        <i class="fas fa-question-circle"></i> ${groups[groupName].length} questions
                                    </div>
                                    <div class="group-actions">
                                        <button class="btn small outline" onclick="app.renameGroup('${this.escapeString(groupName)}')">
                                            <i class="fas fa-pencil-alt"></i>
                                        </button>
                                        <button class="btn small danger" onclick="app.deleteGroup('${this.escapeString(groupName)}')">
                                            <i class="fas fa-trash"></i>
                                        </button>
                                    </div>
                                </div>
                                <div class="group-questions-list">
                                    ${groups[groupName].map((q, idx) => `
                                        <div class="group-question-item" onclick="app.reviewGroupQuestion('${this.escapeString(groupName)}', ${idx})">
                                            <span class="group-question-text">${idx + 1}. ${this.escapeHtml(q.question.substring(0, 80))}${q.question.length > 80 ? '...' : ''}</span>
                                            <button class="remove-from-group" onclick="event.stopPropagation(); app.removeFromGroup('${this.escapeString(groupName)}', ${idx})">
                                                <i class="fas fa-times"></i>
                                            </button>
                                        </div>
                                    `).join('')}
                                </div>
                                <div class="group-practice-btn">
                                    <button class="btn primary small" onclick="app.practiceGroup('${this.escapeString(groupName)}')">
                                        <i class="fas fa-play"></i> Practice This Group
                                    </button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `}
                
                <div class="add-group-panel">
                    <h4><i class="fas fa-plus-circle"></i> Save Current Question to Group</h4>
                    ${questionPreview}
                    <div class="group-input-group">
                        <select id="add-to-group-select" class="existing-groups-select">
                            <option value="">-- Select existing group --</option>
                            ${groupNames.map(name => `<option value="${this.escapeString(name)}">${this.escapeHtml(name)}</option>`).join('')}
                        </select>
                    </div>
                    <div class="group-input-group">
                        <input type="text" id="new-group-name" placeholder="Or create new group name...">
                        <button class="btn primary small" onclick="app.addCurrentToGroup()">
                            <i class="fas fa-save"></i> Save to Group
                        </button>
                    </div>
                </div>
                
                ${groupNames.length > 0 ? `
                <div class="add-group-panel">
                    <h4><i class="fas fa-play-circle"></i> Practice Group Questions</h4>
                    <div class="group-input-group">
                        <select id="practice-group-select" class="existing-groups-select">
                            <option value="">-- Select a group to practice --</option>
                            ${groupNames.map(name => `<option value="${this.escapeString(name)}">${this.escapeHtml(name)} (${groups[name].length} questions)</option>`).join('')}
                        </select>
                        <button class="btn primary" onclick="app.practiceSelectedGroup()">
                            <i class="fas fa-play"></i> Practice
                        </button>
                    </div>
                </div>
                ` : ''}
            </div>
        `;
        
        modalBody.innerHTML = html;
    }
    
    addCurrentToGroup() {
        const currentQ = this.currentQuestions[this.currentQuestionIndex];
        if (!currentQ) {
            this.showToast('No question selected!', 'warning');
            return;
        }
        
        const select = document.getElementById('add-to-group-select');
        const newGroupName = document.getElementById('new-group-name')?.value.trim();
        
        let groupName = select?.value;
        if (newGroupName && !groupName) {
            groupName = newGroupName;
        }
        
        if (!groupName) {
            this.showToast('Please select or enter a group name!', 'warning');
            return;
        }
        
        if (!this.questionGroups[groupName]) {
            this.questionGroups[groupName] = [];
        }
        
        const questionExists = this.questionGroups[groupName].some(q => 
            q.question === currentQ.question
        );
        
        if (questionExists) {
            this.showToast('Question already in this group!', 'warning');
            return;
        }
        
        this.questionGroups[groupName].push({
            question: currentQ.question,
            options: [...currentQ.options],
            answer: currentQ.answer,
            sourceTopic: currentQ.sourceTopic || this.topics[this.selectedTopicIndex]?.name,
            topicId: currentQ.topicId,
            addedDate: new Date().toISOString()
        });
        
        this.saveQuestionGroups();
        this.showToast(`Added to group: ${groupName}`, 'success');
        this.renderGroupsModal();
        
        if (document.getElementById('new-group-name')) {
            document.getElementById('new-group-name').value = '';
        }
    }
    
    renameGroup(oldName) {
        const newName = prompt('Enter new group name:', oldName);
        if (newName && newName !== oldName) {
            this.questionGroups[newName] = this.questionGroups[oldName];
            delete this.questionGroups[oldName];
            this.saveQuestionGroups();
            this.renderGroupsModal();
            this.showToast(`Group renamed to: ${newName}`, 'success');
        }
    }
    
    deleteGroup(groupName) {
        if (confirm(`Delete group "${groupName}" and all its questions?`)) {
            delete this.questionGroups[groupName];
            this.saveQuestionGroups();
            this.renderGroupsModal();
            this.showToast('Group deleted!', 'success');
        }
    }
    
    removeFromGroup(groupName, questionIndex) {
        if (this.questionGroups[groupName]) {
            this.questionGroups[groupName].splice(questionIndex, 1);
            if (this.questionGroups[groupName].length === 0) {
                delete this.questionGroups[groupName];
            }
            this.saveQuestionGroups();
            this.renderGroupsModal();
            this.showToast('Question removed from group!', 'success');
        }
    }
    
    practiceGroup(groupName) {
        const groupQuestions = this.questionGroups[groupName];
        
        if (!groupQuestions || groupQuestions.length === 0) {
            this.showToast('No questions in this group!', 'warning');
            return;
        }
        
        this.startGroupPractice(groupQuestions, groupName);
    }
    
    practiceSelectedGroup() {
        const select = document.getElementById('practice-group-select');
        const groupName = select?.value;
        
        if (!groupName) {
            this.showToast('Please select a group!', 'warning');
            return;
        }
        
        const groupQuestions = this.questionGroups[groupName];
        
        if (!groupQuestions || groupQuestions.length === 0) {
            this.showToast('No questions in this group!', 'warning');
            return;
        }
        
        this.startGroupPractice(groupQuestions, groupName);
    }
    
    startGroupPractice(questions, groupName) {
        this.currentQuestions = questions.map(q => ({
            question: q.question,
            options: [...q.options],
            answer: q.answer,
            sourceTopic: q.sourceTopic,
            topicId: q.topicId
        }));
        
        this.selectedTopicIndex = null;
        this.questionType = 'group';
        this.quizAnswers = new Array(this.currentQuestions.length).fill(null);
        this.currentQuestionIndex = 0;
        this.currentSelectedAnswer = null;
        this.quizStarted = true;
        this.questionsAnsweredSoFar = 0;
        this.totalQuestionsInTopic = this.currentQuestions.length;
        this.currentBatch = 1;
        this.totalBatches = 1;
        
        this.closeModal('group-modal');
        this.showScreen('test');
        this.renderQuestion();
        this.showToast(`Practicing group: ${groupName} (${this.currentQuestions.length} questions)`, 'success');
    }
    
    reviewGroupQuestion(groupName, questionIndex) {
        if (!this.questionGroups[groupName] || !this.questionGroups[groupName][questionIndex]) return;
        
        const question = this.questionGroups[groupName][questionIndex];
        
        this.currentQuestions = [{
            question: question.question,
            options: [...question.options],
            answer: question.answer,
            sourceTopic: question.sourceTopic,
            topicId: question.topicId
        }];
        this.selectedTopicIndex = null;
        this.questionType = 'group';
        this.quizAnswers = new Array(1).fill(null);
        this.currentQuestionIndex = 0;
        this.currentSelectedAnswer = null;
        this.quizStarted = true;
        
        this.closeModal('group-modal');
        this.showScreen('test');
        this.renderQuestion();
        this.showToast(`Reviewing question from group: ${groupName}`, 'success');
    }
    
    updateHomeStats() {
        let totalQuestions = 0;
        let loadedTopics = 0;
        this.topics.forEach(topic => {
            if (topic.data && topic.data.length > 0) {
                totalQuestions += topic.data.length;
                loadedTopics++;
            }
        });
        
        const totalQuestionsEl = document.getElementById('total-questions');
        const totalTopicsEl = document.getElementById('total-topics');
        const progressPercentEl = document.getElementById('progress-percent');
        const passRateEl = document.getElementById('pass-rate');
        const overallProgressEl = document.getElementById('overall-progress');
        const progressFillEl = document.getElementById('progress-fill');
        const flagCountBadge = document.getElementById('flag-count-badge');
        const bookmarkCountBadge = document.getElementById('bookmark-count-badge');
        const flagCountHeader = document.getElementById('flag-count-header');
        const bookmarkCountHeader = document.getElementById('bookmark-count-header');
        
        if (totalQuestionsEl) totalQuestionsEl.textContent = totalQuestions;
        if (totalTopicsEl) totalTopicsEl.textContent = loadedTopics;
        if (progressPercentEl) progressPercentEl.textContent = `${this.storage.calculateOverallProgress()}%`;
        if (passRateEl) passRateEl.textContent = `${this.storage.calculatePassRate()}%`;
        if (overallProgressEl) overallProgressEl.textContent = `${this.storage.calculateOverallProgress()}% Complete`;
        if (progressFillEl) progressFillEl.style.width = `${this.storage.calculateOverallProgress()}%`;
        if (flagCountBadge) flagCountBadge.textContent = this.storage.getFlags().length;
        if (bookmarkCountBadge) bookmarkCountBadge.textContent = Object.keys(this.storage.getBookmarks()).length;
        if (flagCountHeader) flagCountHeader.textContent = this.storage.getFlags().length;
        if (bookmarkCountHeader) bookmarkCountHeader.textContent = Object.keys(this.storage.getBookmarks()).length;
    }
    
    setupEventListeners() {
        const btnSyllabus = document.getElementById('btn-syllabus');
        const btnContents = document.getElementById('btn-contents');
        const btnFlagQuestions = document.getElementById('btn-flag-questions');
        const btnBookmarks = document.getElementById('btn-bookmarks');
        const btnContinue = document.getElementById('btn-continue');
        const btnRandomTest = document.getElementById('btn-random-test');
        const btnResetRandom = document.getElementById('btn-reset-random');
        const btnStartRandomBatch = document.getElementById('btn-start-random-batch');
        const startTestBtn = document.getElementById('start-test-btn');
        const groupModeBtn = document.getElementById('group-mode-btn');
        
        if (btnSyllabus) btnSyllabus.addEventListener('click', () => this.showModal('syllabus-modal'));
        if (btnContents) btnContents.addEventListener('click', () => this.showScreen('topics'));
        if (btnFlagQuestions) btnFlagQuestions.addEventListener('click', () => this.showModal('flagged-modal'));
        if (btnBookmarks) btnBookmarks.addEventListener('click', () => this.showModal('bookmarks-modal'));
        if (btnContinue) btnContinue.addEventListener('click', () => this.continueLastSession());
        if (btnRandomTest) btnRandomTest.addEventListener('click', () => this.startRandomTest());
        if (btnResetRandom) btnResetRandom.addEventListener('click', () => this.resetRandomTest());
        if (btnStartRandomBatch) btnStartRandomBatch.addEventListener('click', () => this.startRandomBatch());
        if (startTestBtn) startTestBtn.addEventListener('click', () => this.startTest());
        if (groupModeBtn) groupModeBtn.addEventListener('click', () => this.showGroupModal());
        
        document.querySelectorAll('[data-type]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('[data-type]').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.questionType = e.target.dataset.type;
                if (this.selectedTopicIndex !== null) {
                    if (this.questionType === 'sequential') this.showQuestionCountSelection();
                    else {
                        const countSelector = document.getElementById('question-count-selector');
                        if (countSelector) countSelector.remove();
                        document.getElementById('selected-count').textContent = `${this.topics[this.selectedTopicIndex].data.length} questions`;
                    }
                }
            });
        });
        
        const flagQuestionBtn = document.getElementById('flag-question-btn');
        const addNoteBtn = document.getElementById('add-note-btn');
        const bookmarkQuestionBtn = document.getElementById('bookmark-question-btn');
        const editQuestionBtn = document.getElementById('edit-question-btn');
        const restoreQuestionBtn = document.getElementById('restore-question-btn');
        
        if (flagQuestionBtn) flagQuestionBtn.addEventListener('click', () => this.toggleFlag());
        if (addNoteBtn) addNoteBtn.addEventListener('click', () => this.showModal('notes-modal'));
        if (bookmarkQuestionBtn) bookmarkQuestionBtn.addEventListener('click', () => this.toggleBookmark());
        if (editQuestionBtn) editQuestionBtn.addEventListener('click', () => this.enterEditMode());
        if (restoreQuestionBtn) restoreQuestionBtn.addEventListener('click', () => this.restoreOriginalQuestion());
        
        const flagSort = document.getElementById('flag-sort');
        const clearAllFlags = document.getElementById('clear-all-flags');
        const resetAllBookmarks = document.getElementById('reset-all-bookmarks');
        const compactGridToggle = document.querySelector('.compact-grid-toggle');
        
        if (flagSort) flagSort.addEventListener('change', (e) => this.renderFlaggedQuestions(e.target.value));
        if (clearAllFlags) {
            clearAllFlags.addEventListener('click', () => {
                if (confirm('Clear all flagged questions?')) {
                    this.storage.clearAllFlags();
                    this.showToast('All flags cleared!', 'success');
                    this.updateHomeStats();
                    this.renderFlaggedQuestions();
                }
            });
        }
        
        if (resetAllBookmarks) {
            resetAllBookmarks.addEventListener('click', () => {
                if (confirm('Reset all bookmarks?')) {
                    this.storage.resetAllBookmarks();
                    this.showToast('All bookmarks reset!', 'success');
                    this.updateHomeStats();
                    this.renderBookmarks();
                }
            });
        }
        
        if (compactGridToggle) compactGridToggle.addEventListener('click', () => this.toggleCompactGrid());
        
        document.querySelectorAll('.close-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                if (modal) this.closeModal(modal.id);
            });
        });
        
        window.addEventListener('online', () => this.checkOnlineStatus());
        window.addEventListener('offline', () => this.checkOnlineStatus());
        
        document.addEventListener('click', (e) => {
            const modeBtn = e.target.closest('.mode-btn');
            if (modeBtn) this.setMode(modeBtn.dataset.mode);
        });
        
        setTimeout(() => {
            this.setupDraggableModeSwitcher();
        }, 100);
    }
    
    continueLastSession() {
        const bookmarks = this.storage.getBookmarks();
        const lastBookmark = Object.entries(bookmarks)[0];
        if (lastBookmark) {
            const [topicId, bookmark] = lastBookmark;
            this.goToBookmark(parseInt(topicId), bookmark.questionNumber);
        } else {
            this.showToast('No bookmarks found!', 'warning');
        }
    }
    
    showToast(message, type = 'info') {
        document.querySelectorAll('.toast').forEach(toast => toast.remove());
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    }
}

class StorageManager {
    constructor() {
        this.keys = { bookmarks: 'module07_bookmarks', flags: 'module07_flags', notes: 'module07_notes', progress: 'module07_progress' };
    }
    
    init() {
        const defaultFlags = [];
        const defaultBookmarks = {};
        const defaultNotes = {};
        const defaultProgress = this.getDefaultProgress();
        
        if (!localStorage.getItem(this.keys.flags)) localStorage.setItem(this.keys.flags, JSON.stringify(defaultFlags));
        if (!localStorage.getItem(this.keys.bookmarks)) localStorage.setItem(this.keys.bookmarks, JSON.stringify(defaultBookmarks));
        if (!localStorage.getItem(this.keys.notes)) localStorage.setItem(this.keys.notes, JSON.stringify(defaultNotes));
        if (!localStorage.getItem(this.keys.progress)) localStorage.setItem(this.keys.progress, JSON.stringify(defaultProgress));
    }
    
    migrateOldNotes() {
        try {
            const notes = this.getNotes();
            let migrated = 0;
            Object.keys(notes).forEach(key => {
                if (key.match(/^\d+_\d+$/)) { notes[key].legacy = true; migrated++; }
            });
            if (migrated > 0) localStorage.setItem(this.keys.notes, JSON.stringify(notes));
        } catch (e) { console.error('Error migrating notes:', e); }
    }
    
    getDefaultProgress() {
        return { totalAttempts: 0, correctAnswers: 0, totalQuestions: 0, loadedTopics: 0, quizHistory: [] };
    }
    
    getBookmarks() { return JSON.parse(localStorage.getItem(this.keys.bookmarks)) || {}; }
    
    saveBookmark(topicId, questionNumber, topicName, questionsPerBatch) {
        const bookmarks = this.getBookmarks();
        bookmarks[topicId] = { questionNumber, topicName, questionsPerBatch: questionsPerBatch || 10, date: new Date().toISOString() };
        localStorage.setItem(this.keys.bookmarks, JSON.stringify(bookmarks));
    }
    
    getBookmark(topicId) { return this.getBookmarks()[topicId] || null; }
    
    removeBookmark(topicId) {
        const bookmarks = this.getBookmarks();
        delete bookmarks[topicId];
        localStorage.setItem(this.keys.bookmarks, JSON.stringify(bookmarks));
    }
    
    resetAllBookmarks() { localStorage.setItem(this.keys.bookmarks, JSON.stringify({})); }
    
    getFlags() {
        try {
            const flags = JSON.parse(localStorage.getItem(this.keys.flags));
            return Array.isArray(flags) ? flags : [];
        } catch (e) { return []; }
    }
    
    saveFlag(question, topicName, topicId) {
        const flags = this.getFlags();
        flags.push({ id: Date.now(), question: question.question, topicName, topicId, date: new Date().toISOString() });
        localStorage.setItem(this.keys.flags, JSON.stringify(flags));
    }
    
    removeFlag(flagId) {
        let flags = this.getFlags();
        flags = flags.filter(f => f.id !== flagId);
        localStorage.setItem(this.keys.flags, JSON.stringify(flags));
    }
    
    removeFlagByQuestion(questionText, topicId) {
        let flags = this.getFlags();
        flags = flags.filter(f => !(f.question === questionText && f.topicId === topicId));
        localStorage.setItem(this.keys.flags, JSON.stringify(flags));
    }
    
    isFlagged(questionText, topicId) {
        return this.getFlags().some(f => f.question === questionText && f.topicId === topicId);
    }
    
    clearAllFlags() { localStorage.setItem(this.keys.flags, JSON.stringify([])); }
    
    getNotes() {
        try {
            const notes = JSON.parse(localStorage.getItem(this.keys.notes));
            return notes || {};
        } catch (e) { return {}; }
    }
    
    saveNote(questionId, noteText) {
        const notes = this.getNotes();
        notes[questionId] = { text: noteText, date: new Date().toISOString(), questionId };
        localStorage.setItem(this.keys.notes, JSON.stringify(notes));
    }
    
    deleteNote(questionId) {
        const notes = this.getNotes();
        delete notes[questionId];
        localStorage.setItem(this.keys.notes, JSON.stringify(notes));
    }
    
    getNote(questionId) {
        const notes = this.getNotes();
        return notes[questionId] || null;
    }
    
    getProgress() { return JSON.parse(localStorage.getItem(this.keys.progress)) || this.getDefaultProgress(); }
    
    updateProgress(correct) {
        const progress = this.getProgress();
        progress.totalAttempts++;
        if (correct) progress.correctAnswers++;
        localStorage.setItem(this.keys.progress, JSON.stringify(progress));
    }
    
    saveQuizResult(topicName, score, total, percentage) {
        const progress = this.getProgress();
        progress.quizHistory = progress.quizHistory || [];
        progress.quizHistory.push({ topic: topicName, score, total, percentage, passed: percentage >= 75, date: new Date().toISOString() });
        if (progress.quizHistory.length > 10) progress.quizHistory = progress.quizHistory.slice(-10);
        localStorage.setItem(this.keys.progress, JSON.stringify(progress));
    }
    
    calculateOverallProgress() {
        const progress = this.getProgress();
        if (progress.totalAttempts > 0) return Math.round((progress.correctAnswers / progress.totalAttempts) * 100);
        return 0;
    }
    
    calculatePassRate() {
        const progress = this.getProgress();
        if (progress.quizHistory && progress.quizHistory.length > 0) {
            const passed = progress.quizHistory.filter(q => q.passed).length;
            return Math.round((passed / progress.quizHistory.length) * 100);
        }
        return 0;
    }
}

let app;

document.addEventListener('DOMContentLoaded', () => {
    app = new MaintenancePracticeApp();
});

window.showScreen = (screen) => app?.showScreen(screen);
window.prevQuestion = () => app?.prevQuestion();
window.nextQuestion = () => app?.nextQuestion();
window.retakeTest = () => app?.retakeTest();
window.closeModal = (modalId) => app?.closeModal(modalId);
window.saveNote = () => app?.saveNote();
window.retakeCurrentBatch = () => app?.retakeCurrentBatch();
window.retakeFromBeginning = () => app?.retakeFromBeginning();
window.reviewResults = () => app?.reviewResults();
window.continueTest = () => app?.continueTest();
window.removeFlag = (flagId) => { app?.storage.removeFlag(flagId); app?.showToast('Flag removed!', 'success'); app?.renderFlaggedQuestions(); app?.updateHomeStats(); };
window.removeBookmark = (topicId) => { app?.storage.removeBookmark(topicId); app?.showToast('Bookmark removed!', 'success'); app?.renderBookmarks(); app?.updateHomeStats(); };
window.goToBookmark = (topicId, questionNumber) => { app?.goToBookmark(topicId, questionNumber); };
window.reviewFlaggedQuestion = (topicId, questionText) => { app?.reviewFlaggedQuestion(topicId, questionText); };
window.editNote = () => app?.editNote();

window.addCurrentToGroup = () => app?.addCurrentToGroup();
window.renameGroup = (name) => app?.renameGroup(name);
window.deleteGroup = (name) => app?.deleteGroup(name);
window.removeFromGroup = (groupName, idx) => app?.removeFromGroup(groupName, idx);
window.practiceGroup = (groupName) => app?.practiceGroup(groupName);
window.practiceSelectedGroup = () => app?.practiceSelectedGroup();
window.reviewGroupQuestion = (groupName, idx) => app?.reviewGroupQuestion(groupName, idx);