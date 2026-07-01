const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const QRCode = require('qrcode-terminal');
const http = require('http');

// Membuat web server mini (wajib agar bisa dipasang di Render + UptimeRobot)
const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Bot WA is active!\n');
});
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Web server berjalan di port ${PORT}`);
});

async function startBot() {
    // Menyimpan sesi login agar tidak perlu scan ulang setiap restart
    const { state, saveCreds } = await useMultiFileAuthState('session_wa');

    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: true // Menampilkan QR di terminal
    });

    sock.ev.on('creds.update', saveCreds);

    // Mengatur koneksi (Auto Reconnect jika terputus)
    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Koneksi terputus karena:', lastDisconnect?.error, ', mencoba menghubungkan kembali:', shouldReconnect);
            if (shouldReconnect) {
                startBot();
            }
        } else if (connection === 'open') {
            console.log('Bot WhatsApp berhasil terhubung!');
        }
    });

    // Logika merespons pesan masuk
    sock.ev.on('messages.upsert', async (m) => {
        const msg = m.messages[0];
        if (!msg.message || msg.key.fromMe) return;

        const from = msg.key.remoteJid;
        // Mengambil teks dari chat masuk
        const body = msg.message.conversation || msg.message.extendedTextMessage?.text || "";

        console.log(`Pesan masuk dari ${from}: ${body}`);

        // Perintah / Command Bot
        if (body.toLowerCase() === 'ping') {
            await sock.sendMessage(from, { text: 'pong! 🏓' });
        } else if (body.toLowerCase() === 'halo') {
            await sock.sendMessage(from, { text: 'Halo juga! Ada yang bisa saya bantu?' });
        }
    });
}

startBot();
