class QRCodeGenerator {
    constructor() {
        this.canvas = document.getElementById("qrCanvas");
        this.ctx = this.canvas.getContext("2d");

        this.logoImage = null;
        this.originalQR = null;
        this.qrContent = null;

        this.pdfObjectUrl = null;

        this.waitForQRLibrary();
    }

    //-----------------------------------------
    // 🔰 Wait for QR library to load
    //-----------------------------------------
    waitForQRLibrary() {
        const check = () => {
            if (window.qrManager && window.qrManager.isReady()) {
                this.initEvents();
            } else {
                setTimeout(check, 150);
            }
        };
        check();
    }

    //-----------------------------------------
    // 📌 Init Event Listeners
    //-----------------------------------------
    initEvents() {
        document.getElementById("qrForm")
            .addEventListener("submit", (e) => this.onSubmit(e));

        document.getElementById("logoUpload")
            .addEventListener("change", (e) => this.onLogoUpload(e));

        document.getElementById("pdfUpload")
            ?.addEventListener("change", (e) => this.onPdfUpload(e));

        document.getElementById("pdfUrlInput")
            ?.addEventListener("input", () => this.onPdfUrlChange());

        document.getElementById("downloadBtn")
            .addEventListener("click", () => this.downloadPNG());
    }

    //-----------------------------------------
    // 📄 PDF Upload
    //-----------------------------------------
    onPdfUpload(e) {
        const file = e.target.files[0];
        const pdfPreview = document.getElementById("pdfPreview");
        pdfPreview.innerHTML = "";

        if (!file || file.type !== "application/pdf") return;

        if (this.pdfObjectUrl) URL.revokeObjectURL(this.pdfObjectUrl);
        this.pdfObjectUrl = URL.createObjectURL(file);

        const link = document.createElement("a");
        link.href = this.pdfObjectUrl;
        link.target = "_blank";
        link.textContent = "Open uploaded PDF";
        pdfPreview.appendChild(link);

        if (this.qrContent) {
            this.generateQR(this.pdfObjectUrl);
        }
    }

    //-----------------------------------------
    // 🌐 Manual PDF URL
    //-----------------------------------------
    onPdfUrlChange() {
        const url = document.getElementById("pdfUrlInput").value.trim();
        const pdfPreview = document.getElementById("pdfPreview");
        pdfPreview.innerHTML = "";

        if (url) {
            const a = document.createElement("a");
            a.href = url;
            a.target = "_blank";
            a.textContent = "Open PDF link";
            pdfPreview.appendChild(a);

            if (this.pdfObjectUrl) {
                URL.revokeObjectURL(this.pdfObjectUrl);
                this.pdfObjectUrl = null;
            }
        }
    }

    //-----------------------------------------
    // 🎨 Logo Upload
    //-----------------------------------------
    async onLogoUpload(e) {
        const file = e.target.files[0];
        const preview = document.getElementById("logoPreview");
        preview.innerHTML = "";

        if (!file || !file.type.startsWith("image/")) {
            this.logoImage = null;
            this.restoreOriginalQR();
            return;
        }

        const imgURL = await this.readFile(file);
        const img = await this.loadImage(imgURL);

        this.logoImage = img;

        // preview
        const tag = document.createElement("img");
        tag.src = imgURL;
        preview.appendChild(tag);

        if (this.qrContent) this.drawLogo();
    }

    //-----------------------------------------
    // 📝 Read Form + Generate QR
    //-----------------------------------------
    async onSubmit(e) {
        e.preventDefault();

        const text = document.getElementById("textInput").value.trim();
        const pdfURL = this.getActivePdfURL();

        const finalContent = pdfURL || text;
        if (!finalContent) return alert("Enter text or upload a PDF.");

        await this.generateQR(finalContent);
        document.getElementById("resultSection").style.display = "block";
    }

    //-----------------------------------------
    // 🎯 Determine active PDF source 
    //-----------------------------------------
    getActivePdfURL() {
        const manual = document.getElementById("pdfUrlInput")?.value.trim();
        if (manual) return manual;
        return this.pdfObjectUrl;
    }

    //-----------------------------------------
    // 🔲 Generate QR Code
    //-----------------------------------------
    async generateQR(text) {
        const size = 400;

        this.canvas.width = size;
        this.canvas.height = size;

        await window.qrManager.generateQR(this.canvas, text, {
            width: size,
            height: size,
            margin: 2,
            errorCorrectionLevel: "H",
            color: {
                dark: "#000",
                light: "#FFF"
            }
        });

        this.qrContent = text;
        this.originalQR = this.ctx.getImageData(0, 0, size, size);

        if (this.logoImage) this.drawLogo();
    }

    //-----------------------------------------
    // ♻ Restore QR before adding logo
    //-----------------------------------------
    restoreOriginalQR() {
        if (this.originalQR) {
            this.ctx.putImageData(this.originalQR, 0, 0);
        }
    }

    //-----------------------------------------
    // ⭐ GET LOGO SIZE (Perfect values)
    //-----------------------------------------
    getLogoScale() {
        const val = document.querySelector("input[name='logoSize']:checked")?.value;
        switch (val) {
            case "small": return 0.23;
            case "medium": return 0.28;
            case "large": return 0.33;
            default: return 0.28;
        }
    }

    //-----------------------------------------
    // 🎯 Draw logo (centered + perfect scaling)
    //-----------------------------------------
    drawLogo() {
        if (!this.logoImage) return;

        this.restoreOriginalQR();

        const size = this.canvas.width;
        const scale = this.getLogoScale();

        const logoW = size * scale;
        const logoH = (this.logoImage.height / this.logoImage.width) * logoW;

        const x = (size - logoW) / 2;
        const y = (size - logoH) / 2;

        // white box background
        this.ctx.fillStyle = "white";
        this.ctx.fillRect(x, y, logoW, logoH);

        // draw image
        this.ctx.drawImage(this.logoImage, x, y, logoW, logoH);
    }

    //-----------------------------------------
    // 📥 File to DataURL
    //-----------------------------------------
    readFile(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.readAsDataURL(file);
        });
    }

    //-----------------------------------------
    // 🖼 Load image element
    //-----------------------------------------
    loadImage(src) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = src;
        });
    }

    //-----------------------------------------
    // 💾 Download PNG
    //-----------------------------------------
    downloadPNG() {
        const url = this.canvas.toDataURL("image/png");
        const a = document.createElement("a");
        const now = new Date().toISOString().replace(/:/g, "-");
        a.download = `qr-${now}.png`;
        a.href = url;
        a.click();
    }
}

//-----------------------------------------
// 🚀 Initialize App
//-----------------------------------------
document.addEventListener("DOMContentLoaded", () => new QRCodeGenerator());
