import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import nodemailer from 'nodemailer';

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // API Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Real WhatsApp Gateway Proxy API Route
  app.post('/api/notifications/whatsapp', async (req, res) => {
    try {
      const { to, message, settings } = req.body || {};

      if (!settings || !settings.waApiKey || !settings.waGatewayUrl) {
        return res.status(400).json({
          success: false,
          error: 'Gateway WhatsApp belum dikonfigurasi. Silakan lengkapi API Key dan URL Gateway di Pengaturan > Notifikasi.'
        });
      }

      if (!to || !message) {
        return res.status(400).json({
          success: false,
          error: 'Nomor tujuan (to) dan isi pesan (message) wajib diisi.'
        });
      }

      const gatewayUrl = settings.waGatewayUrl.trim();
      const apiKey = settings.waApiKey.trim();
      const provider = (settings.waGatewayProvider || 'Fonnte').toLowerCase();

      let fetchHeaders: Record<string, string> = {
        'Content-Type': 'application/json'
      };

      let fetchBody: any = {};

      if (provider.includes('fonnte') || gatewayUrl.includes('fonnte')) {
        fetchHeaders['Authorization'] = apiKey;
        fetchBody = {
          target: to,
          message: message,
          countryCode: '62'
        };
      } else if (provider.includes('wablas') || gatewayUrl.includes('wablas')) {
        fetchHeaders['Authorization'] = apiKey;
        fetchBody = {
          phone: to,
          message: message
        };
      } else if (provider.includes('ultramsg') || gatewayUrl.includes('ultramsg')) {
        fetchBody = {
          token: apiKey,
          to: to,
          body: message
        };
      } else {
        // Generic REST Gateway fallback
        fetchHeaders['Authorization'] = apiKey.startsWith('Bearer ') ? apiKey : `Bearer ${apiKey}`;
        fetchBody = {
          target: to,
          to: to,
          phone: to,
          message: message,
          text: message,
          deviceId: settings.waDeviceId || undefined
        };
      }

      console.log(`[WhatsApp API] Sending message to ${to} via ${gatewayUrl} (${provider})...`);

      const gatewayResponse = await fetch(gatewayUrl, {
        method: 'POST',
        headers: fetchHeaders,
        body: JSON.stringify(fetchBody)
      });

      const responseText = await gatewayResponse.text();
      let responseData: any;
      try {
        responseData = JSON.parse(responseText);
      } catch (e) {
        responseData = { raw: responseText };
      }

      if (gatewayResponse.ok) {
        // Check if gateway returned explicit status field
        if (responseData && (responseData.status === false || responseData.status === 'error' || responseData.success === false)) {
          return res.status(400).json({
            success: false,
            error: responseData.reason || responseData.message || responseData.detail || 'Gateway menolak pengiriman pesan.',
            response: responseData
          });
        }

        return res.json({
          success: true,
          message: 'WhatsApp berhasil dikirim.',
          response: responseData
        });
      } else {
        return res.status(gatewayResponse.status).json({
          success: false,
          error: responseData.reason || responseData.message || `Gagal dari API Gateway (HTTP ${gatewayResponse.status})`,
          response: responseData
        });
      }
    } catch (err: any) {
      console.error('[WhatsApp API Error]:', err);
      return res.status(500).json({
        success: false,
        error: err.message || 'Terjadi kesalahan sistem saat menghubungi gateway WhatsApp.'
      });
    }
  });

  // Real SMTP Email Sender API Route
  app.post('/api/notifications/email', async (req, res) => {
    try {
      const { to, subject, html, settings } = req.body || {};

      if (!settings || !settings.smtpHost || !settings.smtpUsername || !settings.smtpPassword) {
        return res.status(400).json({
          success: false,
          error: 'SMTP Email belum dikonfigurasi. Silakan isi SMTP Host, Username, dan Password di Pengaturan > Notifikasi.'
        });
      }

      if (!to || !subject || !html) {
        return res.status(400).json({
          success: false,
          error: 'Penerima email (to), subjek (subject), dan konten HTML wajib diisi.'
        });
      }

      const smtpPort = Number(settings.smtpPort) || 587;
      const isSecure = smtpPort === 465;

      console.log(`[Email API] Sending email to ${to} via SMTP ${settings.smtpHost}:${smtpPort}...`);

      const transporter = nodemailer.createTransport({
        host: settings.smtpHost,
        port: smtpPort,
        secure: isSecure,
        auth: {
          user: settings.smtpUsername,
          pass: settings.smtpPassword
        },
        tls: {
          rejectUnauthorized: false // allow self-signed / custom TLS certs safely
        }
      });

      const senderName = settings.smtpSenderName || 'SALUT Cahaya Merapi UT';
      const senderEmail = settings.smtpSenderEmail || settings.smtpUsername;

      const mailOptions = {
        from: `"${senderName}" <${senderEmail}>`,
        to: to,
        subject: subject,
        html: html
      };

      const info = await transporter.sendMail(mailOptions);
      console.log('[Email API Success]: Message sent ID:', info.messageId);

      return res.json({
        success: true,
        message: 'Email berhasil dikirim.',
        messageId: info.messageId,
        response: info.response || 'Accepted by SMTP server'
      });
    } catch (err: any) {
      console.error('[Email API Error]:', err);
      return res.status(500).json({
        success: false,
        error: err.message || 'Gagal mengirim email via SMTP.'
      });
    }
  });

  // Check if built dist directory exists or if in production mode
  const distPath = path.join(process.cwd(), 'dist');
  const hasDist = fs.existsSync(path.join(distPath, 'index.html'));

  if (process.env.NODE_ENV === 'production' || hasDist) {
    console.log('[Server] Operating in Production Mode - Serving static assets from dist/');
    app.use(express.static(distPath));
    app.use('*', (req, res, next) => {
      if (req.originalUrl.startsWith('/api')) {
        return next();
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    console.log('[Server] Operating in Development Mode - Mounting Vite Middleware');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api')) {
        return next();
      }
      try {
        const url = req.originalUrl;
        let template = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e: any) {
        vite.ssrFixStacktrace(e);
        next(e);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`production server started - server listening on 0.0.0.0:${PORT}`);
  });
}

startServer();
