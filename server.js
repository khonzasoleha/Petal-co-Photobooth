const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');
const app = express();

app.use(express.json({ limit: '50mb' }));
app.use(cors());

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'petalco.photobooth@gmail.com',
        pass: 'huegijnwpzbkhmaf' 
    }
});

// Fungsi pembantu agar tidak error saat memproses data
const formatBase64 = (data) => (data && data.includes("base64,") ? data.split("base64,")[1] : data);

app.post('/kirim-email', (req, res) => {
    const { to, image, rawPhotos, gif } = req.body;

    // 1. Menyiapkan daftar lampiran
    let attachments = [];
    
    if (image) {
        attachments.push({ filename: 'final-frame.png', content: formatBase64(image), encoding: 'base64' });
    }
    
    if (gif) {
        attachments.push({ filename: 'animation.gif', content: formatBase64(gif), encoding: 'base64' });
    }

    // 2. Menambahkan semua foto raw ke lampiran
    if (rawPhotos && Array.isArray(rawPhotos)) {
        rawPhotos.forEach((photo, index) => {
            attachments.push({
                filename: `raw-photo-${index + 1}.jpg`,
                content: formatBase64(photo),
                encoding: 'base64'
            });
        });
    }

    // 3. Konfigurasi Email
    const mailOptions = {
        from: 'petalco.photobooth@gmail.com',
        to: to,
        subject: 'Your Photobooth Moments - Petal Co. 📸✨',
        html: `
            <div style="font-family: 'Helvetica', Arial, sans-serif; padding: 30px; line-height: 1.6; color: #333; max-width: 600px; margin: auto; border: 1px solid #f0f0f0; border-radius: 20px;">
                <h2 style="color: #ff4b64; text-align: center;">Halo, Petal Mates! 🌸</h2>
                <p>Terima kasih sudah mampir dan mengabadikan momen berharga di <b>Petal Co. Photobooth</b> hari ini!</p>
                <p>Ini dia hasil foto frame, kumpulan foto asli, dan animasi GIF kamu. Selamat menikmati! 🥰</p>
                <br>
                <p style="text-align: center; border-top: 1px solid #eee; padding-top: 20px;">
                    <b style="color: #ff4b64;">— Petal Co. Team 🌸</b>
                </p>
            </div>
        `,
        attachments: attachments
    };

    // 4. Kirim Email (Hanya satu kali di sini)
    transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
            console.error('Error saat kirim email:', error);
            return res.status(500).json({ success: false, error: error.message });
        }
        console.log('Email berhasil terkirim ke:', to);
        res.json({ success: true });
    });
});

app.listen(3000, () => {
    console.log('Server Petal Co. siap! Jalankan di http://localhost:3000');
});