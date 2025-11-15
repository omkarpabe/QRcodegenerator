// QR Code Library with Free API Fallback
class QRLibraryManager {
    constructor() {
        this.qrLibraryLoaded = false;
        this.useAPI = false;
        this.initializeLibrary();
    }

    async initializeLibrary() {
        this.updateStatus('loading', '📦 Loading QR Code library...');
        
        try {
            // Try to load external library first
            await this.loadExternalLibrary();
        } catch (error) {
            console.warn('External QR library failed, using free API:', error);
            this.initializeAPIFallback();
        }
    }

    loadExternalLibrary() {
        return new Promise((resolve, reject) => {
            // Try primary CDN with timeout
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js';
            script.async = true;
            
            let timeoutId = setTimeout(() => {
                script.remove();
                reject(new Error('Primary CDN timeout'));
            }, 8000); // 8 second timeout
            
            script.onload = () => {
                clearTimeout(timeoutId);
                if (typeof QRCode !== 'undefined') {
                    this.qrLibraryLoaded = true;
                    this.useAPI = false;
                    this.updateStatus('loaded', '✅ QR Code library loaded successfully!');
                    resolve();
                } else {
                    reject(new Error('QRCode not available after load'));
                }
            };
            
            script.onerror = () => {
                clearTimeout(timeoutId);
                reject(new Error('Primary CDN failed'));
            };
            
            document.head.appendChild(script);
        });
    }

    initializeAPIFallback() {
        // Use free QR code APIs as fallback
        this.qrLibraryLoaded = true;
        this.useAPI = true;
        this.updateStatus('loaded', '✅ Using free QR API service!');
    }

    async generateQRWithAPI(text, options = {}) {
        const size = options.width || 400;
        const margin = options.margin || 2;
        const darkColor = (options.color?.dark || '#000000').replace('#', '');
        const lightColor = (options.color?.light || '#FFFFFF').replace('#', '');
        
        // QR Server API - completely free, no registration required
        const apiUrl = `https://api.qrserver.com/v1/create-qr-code/?` +
            `size=${size}x${size}&` +
            `data=${encodeURIComponent(text)}&` +
            `color=${darkColor}&` +
            `bgcolor=${lightColor}&` +
            `margin=${margin}&` +
            `ecc=H`; // High error correction for logo overlay
        
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            
            img.onload = () => {
                resolve(img);
            };
            
            img.onerror = () => {
                // Fallback to alternative API
                this.tryAlternativeAPI(text, options)
                    .then(resolve)
                    .catch(reject);
            };
            
            img.src = apiUrl;
        });
    }

    async tryAlternativeAPI(text, options = {}) {
        const size = options.width || 400;
        
        // Alternative free API (QRCode Monkey style)
        const apiUrl = `https://quickchart.io/qr?` +
            `text=${encodeURIComponent(text)}&` +
            `size=${size}&` +
            `margin=2&` +
            `ecLevel=H`;
        
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error('All QR APIs failed'));
            
            img.src = apiUrl;
        });
    }

    updateStatus(status, message) {
        const statusElement = document.getElementById('libraryStatus');
        const generateBtn = document.getElementById('generateBtn');
        
        if (statusElement) {
            statusElement.className = `library-status ${status}`;
            statusElement.textContent = message;
            
            if (status === 'loaded') {
                if (generateBtn) generateBtn.disabled = false;
                setTimeout(() => {
                    statusElement.style.display = 'none';
                }, 3000);
            } else if (status === 'error') {
                if (generateBtn) generateBtn.disabled = true;
            }
        }
    }

    async generateQR(canvas, text, options) {
        if (!this.qrLibraryLoaded) {
            throw new Error('QR library not ready');
        }

        if (!this.useAPI && typeof QRCode !== 'undefined') {
            // Use the loaded QRCode library
            return await QRCode.toCanvas(canvas, text, options);
        } else {
            // Use free API
            try {
                const qrImage = await this.generateQRWithAPI(text, options);
                
                // Draw the API-generated QR code to canvas
                const ctx = canvas.getContext('2d');
                canvas.width = options.width || 400;
                canvas.height = options.height || 400;
                
                // Clear canvas
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                
                // Draw QR code image
                ctx.drawImage(qrImage, 0, 0, canvas.width, canvas.height);
                
                return Promise.resolve();
            } catch (error) {
                throw new Error(`QR generation failed: ${error.message}`);
            }
        }
    }

    isReady() {
        return this.qrLibraryLoaded;
    }
}

// Initialize QR Library Manager
window.qrManager = new QRLibraryManager();