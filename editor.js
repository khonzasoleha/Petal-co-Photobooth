document.addEventListener("DOMContentLoaded", () => {
    const thumbTray = document.getElementById('thumb-tray');
    const displayContainer = document.getElementById('display-container');
    const brightnessSlider = document.getElementById('brightness');
    const brightnessNum = document.getElementById('brightness-number');
    const contrastSlider = document.getElementById('contrast');
    const contrastNum = document.getElementById('contrast-number');
    
    // 1. Ambil foto dari localStorage
    const savedPhotos = JSON.parse(localStorage.getItem('photoPreview')) || [];

    // 2. Render Foto ke Tray (Galeri Bawah)
    if (savedPhotos.length > 0) {
        thumbTray.innerHTML = '';
        savedPhotos.forEach((src, index) => {
            const img = document.createElement('img');
            img.src = src;
            img.className = 'thumb-item';
            if (index === 0) img.classList.add('active'); // Foto pertama aktif
            
            img.onclick = () => {
                // Ganti foto utama yang diedit
                document.querySelectorAll('.thumb-item').forEach(t => t.classList.remove('active'));
                img.classList.add('active');
                displayContainer.innerHTML = `<img src="${src}" id="main-edit-photo">`;
                resetSliders();
            };
            thumbTray.appendChild(img);
        });

        // Set foto pertama di display area saat start
        displayContainer.innerHTML = `<img src="${savedPhotos[0]}" id="main-edit-photo">`;
    }

    // 3. Fungsi Reset Slider saat ganti foto
    function resetSliders() {
        brightnessSlider.value = 100;
        brightnessNum.value = 100;
        contrastSlider.value = 100;
        contrastNum.value = 100;
    }

    // 4. Logika Sinkronisasi Slider Real-Time
    function applyFilters() {
        const mainPhoto = document.getElementById('main-edit-photo');
        const b = brightnessSlider.value;
        const c = contrastSlider.value;

        // Update angka di kotak input
        brightnessNum.value = b;
        contrastNum.value = c;

        if (mainPhoto) {
            mainPhoto.style.filter = `brightness(${b}%) contrast(${c}%)`;
        }
    }

    // Event saat slider digeser
    brightnessSlider.oninput = applyFilters;
    contrastSlider.oninput = applyFilters;

    // Event saat angka diketik manual
    brightnessNum.oninput = () => {
        brightnessSlider.value = brightnessNum.value;
        applyFilters();
    };
    contrastNum.oninput = () => {
        contrastSlider.value = contrastNum.value;
        applyFilters();
    };

    // 5. Tombol Next (SOLUSI BYPASS: Lewati proses gabung gambar yang diblokir browser)
const nextBtn = document.getElementById('btn-done-edit');
if (nextBtn) {
    nextBtn.onclick = () => {
        // Ubah teks tombol
        nextBtn.innerText = "SAVING ALL EDITS...";
        nextBtn.disabled = true;

        try {
            // 1. Ambil nilai filter saat ini
            const b = brightnessSlider.value;
            const c = contrastSlider.value;

            // 2. Simpan pengaturan filter ke localStorage agar bisa dibaca di halaman sendemail.html
            localStorage.setItem('appliedBrightness', b);
            localStorage.setItem('appliedContrast', c);
            
            // Mengambil foto utama yang sedang aktif (opsional jika ingin mencatat foto terakhir)
            const mainPhoto = document.getElementById('main-edit-photo');
            if (mainPhoto) {
                localStorage.setItem('lastEditedPhotoSrc', mainPhoto.src);
            }

            console.log("Filter berhasil disimpan! Brightness:", b, "Contrast:", c);

            // 3. Langsung lompat ke halaman sendemail.html tanpa html2canvas
            window.location.href = "sendemail.html";

        } catch (err) {
            console.error("Gagal menyimpan data filter:", err);
            alert("Terjadi kesalahan saat menyimpan pengaturan edit.");
            
            // Reset tombol jika gagal
            nextBtn.innerText = "CONTINUE";
            nextBtn.disabled = false;
        }
    };
}

// Fungsi pembantu untuk upload ke ImgBB jika digunakan di projekmu
async function uploadToImgBB(base64Data) {
    const apiKey = "eb85fdeeb663759c4e938d31069ff982"; 
    const base64Image = base64Data.split(',')[1];
    const formData = new FormData();
    formData.append('image', base64Image);

    const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
        method: 'POST',
        body: formData
    });
    const result = await response.json();
    return result.data.url;
}
});