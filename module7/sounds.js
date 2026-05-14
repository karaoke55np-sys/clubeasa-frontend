/* ================= SOUND MANAGER ================= */
class SoundManager {
    constructor() {
        this.enabled = true;
        this.volume = 0.3; // 30% volume
        this.sounds = {};
        this.init();
    }
    
    init() {
        // Check user preference
        const soundPref = localStorage.getItem('sound_enabled');
        if (soundPref !== null) {
            this.enabled = soundPref === 'true';
        }
        
        // Load volume preference
        const volumePref = localStorage.getItem('sound_volume');
        if (volumePref !== null) {
            this.volume = parseFloat(volumePref);
        }
        
        // Create audio context for better performance
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        
        // Preload sounds
        this.preloadSounds();
    }
    
    preloadSounds() {
        // Create simple sounds using Web Audio API (no external files needed)
        this.createBeepSound('correct', 800, 0.3);     // High pitch for correct
        this.createBeepSound('incorrect', 400, 0.2);   // Low pitch for incorrect
        this.createBeepSound('click', 600, 0.1);       // Middle pitch for clicks
        this.createBeepSound('success', [800, 1000], 0.4); // Two tones for success
        this.createBeepSound('warning', 300, 0.3);     // Low pitch for warnings
        this.createBeepSound('page', 500, 0.15);       // Page transitions
        this.createBeepSound('select', 700, 0.2);      // Selection sounds
        this.createBeepSound('start', [600, 800, 1000], 0.5); // Startup sound
        this.createBeepSound('complete', [1000, 800, 600], 0.6); // Completion sound
    }
    
    createBeepSound(name, frequency, duration) {
        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            // Handle single frequency or array of frequencies (for chords)
            if (Array.isArray(frequency)) {
                oscillator.frequency.setValueAtTime(frequency[0], this.audioContext.currentTime);
                for (let i = 1; i < frequency.length; i++) {
                    oscillator.frequency.setValueAtTime(frequency[i], this.audioContext.currentTime + (i * 0.1));
                }
            } else {
                oscillator.frequency.value = frequency;
            }
            
            oscillator.type = 'sine'; // 'sine', 'square', 'sawtooth', 'triangle'
            
            gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
            gainNode.gain.linearRampToValueAtTime(this.volume, this.audioContext.currentTime + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + duration);
            
        } catch (error) {
            console.warn('Could not create sound:', name, error);
        }
    }
    
    play(soundName) {
        if (!this.enabled || !this.audioContext) return;
        
        try {
            // Resume audio context if suspended (browser policy)
            if (this.audioContext.state === 'suspended') {
                this.audioContext.resume();
            }
            
            // Play the sound
            this.createBeepSound(soundName, 
                this.getFrequency(soundName), 
                this.getDuration(soundName)
            );
            
        } catch (error) {
            console.warn('Could not play sound:', soundName, error);
        }
    }
    
    getFrequency(soundName) {
        const frequencies = {
            'correct': 800,
            'incorrect': 400,
            'click': 600,
            'success': [800, 1000],
            'warning': 300,
            'page': 500,
            'select': 700,
            'start': [600, 800, 1000],
            'complete': [1000, 800, 600]
        };
        return frequencies[soundName] || 600;
    }
    
    getDuration(soundName) {
        const durations = {
            'correct': 0.3,
            'incorrect': 0.2,
            'click': 0.1,
            'success': 0.4,
            'warning': 0.3,
            'page': 0.15,
            'select': 0.2,
            'start': 0.5,
            'complete': 0.6
        };
        return durations[soundName] || 0.2;
    }
    
    toggle() {
        this.enabled = !this.enabled;
        localStorage.setItem('sound_enabled', this.enabled);
        
        // Play a test sound when enabling
        if (this.enabled) {
            this.play('click');
        }
        
        return this.enabled;
    }
    
    setVolume(volume) {
        this.volume = Math.max(0, Math.min(1, volume));
        localStorage.setItem('sound_volume', this.volume);
    }
    
    getVolume() {
        return this.volume;
    }
    
    isEnabled() {
        return this.enabled;
    }
}