// ======================================
// AUDIO SOUND EFFECTS (SFX) CONFIGURATION
// ======================================
// Pastikan file audio kamu sudah di-rename menjadi tanpa spasi jika sensitif, contoh: photobooth.mp3
const photoBoothSfx = new Audio('assets/macOS Photo Booth Sound Effect.mp3'); 

// ======================================
// PENGATURAN BATASAN JEPRET (TIDAK DIBATASI)
// ======================================
const sessionTitle = document.getElementById('session-title');

function updateSessionTitle() {
    if (sessionTitle) {
        const currentCount = document.querySelectorAll('.captured-photo').length;
        sessionTitle.innerText = `CAMERA PREVIEW (${currentCount} SHOTS)`;
    }
}

// ======================================
// UPLOAD TO IMGBB (OPSIONAL)
// ======================================
async function uploadToImgBB(base64Data) {
    const apiKey = "eb85fdeeb663759c4e938d31069ff982";
    const base64Image = base64Data.split(',')[1];
    const formData = new FormData();
    formData.append('image', base64Image);

    try {
        const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
            method: 'POST',
            body: formData
        });
        const result = await response.json();
        return result.data.url;
    } catch (error) {
        console.error("Gagal upload ke ImgBB:", error);
        return null;
    }
}

// ======================================
// SIMPAN FOTO DARI PREVIEW KE GALLERY PERMANEN
// ======================================
async function simpanFoto(e) {
    if (e) e.preventDefault();

    // 1. Ambil semua elemen foto yang ada di gallery preview halaman kamera
    const photos = document.querySelectorAll('.captured-photo');
    if (photos.length === 0) {
        alert("Ambil foto dulu ay!");
        return;
    }

    const btn = document.getElementById('btn-save');
    if (btn) {
        btn.innerText = "PROCESSING...";
        btn.disabled = true;
    }

    // 2. Map element menjadi array string Base64 urutan jepretan asli
    const imageArray = Array.from(photos).reverse().map(img => img.src);

    // 3. Simpan data sementara untuk kebutuhan editor.html
    localStorage.setItem('photoPreview', JSON.stringify(imageArray));

    // 4. 🔥 PROSES SIMPAN LANGSUNG KE GALLERY PERMANEN (photoboothHistory)
    let historyGallery = JSON.parse(localStorage.getItem("photoboothHistory")) || [];
    
    // Masukkan semua foto dari preview saat ini ke dalam history gallery di urutan paling depan
    imageArray.forEach(photoData => {
        historyGallery.unshift(photoData); 
    });
    
    // Simpan kembali ke localStorage database utama galeri
    localStorage.setItem("photoboothHistory", JSON.stringify(historyGallery));

    // 5. Upload ke ImgBB (jika sistem kamu membutuhkan URL online untuk email)
    const onlineUrl = await uploadToImgBB(imageArray[0]);
    if (onlineUrl) {
        localStorage.setItem('lastOnlinePhoto', onlineUrl);
    }

    // 6. NAVIGASI ALUR HALAMAN
    // Jika kamu ingin setelah klik simpan langsung lompat ke gallery.html, ganti menjadi "gallery.html"
    // Jika ingin lewat proses edit frame dulu, biarkan tetap "editor.html"
    window.location.href = "editor.html"; 
}

// ======================================
// LOGIKA UTAMA (KAMERA & CAPTURE)
// ======================================
document.addEventListener("DOMContentLoaded", () => {
    const video = document.getElementById('video');
    const canvas = document.getElementById('canvas');
    const gallery = document.getElementById('gallery');
    const countdownEl = document.getElementById('countdown');
    const btnCapture = document.getElementById('btn-capture');
    const btnRetake = document.getElementById('btn-retake');

    updateSessionTitle();

    // INIT JALANKAN KAMERA
    const initCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 1280, height: 720 }
            });
            video.srcObject = stream;
        } catch (err) {
            console.error("Kamera tidak bisa diakses:", err);
        }
    };

    // EKSEKUSI JEP RET FOTO
    const executeCapture = () => {
        const ctx = canvas.getContext('2d');

        const vw = video.videoWidth;
        const vh = video.videoHeight;
        const size = Math.min(vw, vh);
        const sx = (vw - size) / 2;
        const sy = (vh - size) / 2;

        canvas.width = size;
        canvas.height = size;

        ctx.save();

        // Efek Mirroring Kamera
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);

        // Ambil filter CSS aktif dari video preview
        ctx.filter = getComputedStyle(video).filter;

        // Gambar ke canvas kotak tengah
        ctx.drawImage(
            video,
            sx, sy, size, size,
            0, 0, canvas.width, canvas.height
        );

        ctx.restore();

        // Convert hasil jepretan menjadi string gambar Base64
        const imgData = canvas.toDataURL('image/jpeg', 0.8);

        // Tampilkan langsung secara instan ke Gallery Preview Sidebar
        const img = document.createElement('img');
        img.src = imgData;
        img.className = 'captured-photo';
        img.style.width = "120px";
        img.style.height = "auto";
        img.style.borderRadius = "8px";

        const empty = gallery.querySelector('.empty-state');
        if (empty) empty.remove();
        gallery.prepend(img);
        
        updateSessionTitle();
    };

    // ======================================
    // AUTO 6-SHOT SESSION
    // Alur: Countdown 3 detik → 📸 Jepret → Jeda 3 detik → (ulang 6x)
    // ======================================
    const TOTAL_SHOTS = 6;
    const COUNTDOWN_SEC = 3;
    const GAP_SEC = 3;

    const runAutoSession = () => {
        let shotsTaken = 0;

        // Disable semua kontrol selama sesi berjalan
        btnCapture.disabled = true;
        btnRetake.disabled = true;
        btnCapture.innerText = `SHOT 1 / ${TOTAL_SHOTS}`;

        // Bersihkan gallery sebelum sesi baru dimulai
        gallery.innerHTML = `<div class="empty-state">No photos yet</div>`;
        updateSessionTitle();

        const doCountdown = () => {
            let count = COUNTDOWN_SEC;
            countdownEl.innerText = count;

            // Play SFX tiap countdown dimulai
            photoBoothSfx.currentTime = 0;
            photoBoothSfx.play().catch(err => console.log("Audio play terblokir:", err));

            const timer = setInterval(() => {
                count--;
                if (count > 0) {
                    countdownEl.innerText = count;
                } else {
                    clearInterval(timer);
                    countdownEl.innerText = "";

                    // Jepret!
                    executeCapture();
                    shotsTaken++;

                    if (shotsTaken < TOTAL_SHOTS) {
                        // Tampilkan label shot berikutnya
                        btnCapture.innerText = `SHOT ${shotsTaken + 1} / ${TOTAL_SHOTS}`;

                        // Tampilkan layar jeda sebelum countdown berikutnya
                        let gap = GAP_SEC;
                        countdownEl.innerHTML = `<span style="font-size:1.1rem;letter-spacing:3px;opacity:0.85;">NEXT SHOT IN</span><br>${gap}`;
                        const gapTimer = setInterval(() => {
                            gap--;
                            if (gap > 0) {
                                countdownEl.innerHTML = `<span style="font-size:1.1rem;letter-spacing:3px;opacity:0.85;">NEXT SHOT IN</span><br>${gap}`;
                            } else {
                                clearInterval(gapTimer);
                                countdownEl.innerText = "";
                                doCountdown(); // mulai countdown shot berikutnya
                            }
                        }, 1000);
                    } else {
                        // Semua 6 shot selesai
                        countdownEl.innerText = "";
                        btnCapture.disabled = false;
                        btnRetake.disabled = false;
                        btnCapture.innerText = "RETAKE SESSION";

                        // Ganti onclick jadi restart session
                        btnCapture.onclick = () => {
                            runAutoSession();
                        };
                    }
                }
            }, 1000);
        };

        doCountdown();
    };

    // TOMBOL CAPTURE memulai auto session
    if (btnCapture) {
        btnCapture.onclick = () => {
            runAutoSession();
        };
    }

    // RETAKE (Reset seluruh sesi, mulai dari awal)
    if (btnRetake) {
        btnRetake.onclick = () => {
            const photos = gallery.querySelectorAll('.captured-photo');
            
            if (photos.length > 0) {
                gallery.innerHTML = `<div class="empty-state">No photos yet</div>`;
                countdownEl.innerText = "";
                btnCapture.disabled = false;
                btnRetake.disabled = false;
                btnCapture.innerText = "CAPTURE FRAME";
                btnCapture.onclick = () => { runAutoSession(); };
                updateSessionTitle();
            } else {
                alert("Belum ada foto yang diambil untuk di-retake, ay!");
            }
        };
    }

    // PILIHAN FILTER KAMERA REAL-TIME
    window.changeFilter = (element, type) => {
        document.querySelectorAll('.f-opt').forEach(btn => btn.classList.remove('active'));
        element.classList.add('active');

        const filters = {
            'none': 'none',
            'grayscale': 'grayscale(100%)',
            'sepia': 'sepia(100%)',
            'vintage': 'contrast(120%) brightness(90%) sepia(30%)',
            'warm': 'sepia(40%) saturate(160%) contrast(95%) brightness(105%)',
            'chrome': 'contrast(160%) saturate(120%) brightness(95%)',
            'invert': 'invert(100%)'
        };
        video.style.filter = filters[type] || 'none';
    };

    initCamera();
});

// Bind fungsi simpan agar bisa diakses global oleh tombol di HTML
window.simpanFoto = simpanFoto;