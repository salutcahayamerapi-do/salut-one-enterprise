import { NotificationLog, InstitutionSettings } from '../types';
import { getStoredSettings } from './settings';
import { db, isFirestoreActive } from './firebase';
import { collection, addDoc, doc, setDoc, getDocs, query, orderBy, limit } from 'firebase/firestore';

const NOTIFICATION_LOGS_KEY = 'sim_salut_notification_logs';

export interface NotificationPayloadData {
  mahasiswaId: string;
  mahasiswaNama: string;
  invoiceId: string;
  invoiceNumber: string;
  totalBill: number;
  dueDate: string;
  pdfLink?: string;
  recipientPhone?: string;
  recipientEmail?: string;
  operator?: string;
  customMessage?: string;
  customSubject?: string;
}

export function getStoredNotificationLogs(): NotificationLog[] {
  return [];
}

export function saveNotificationLogLocal(newLog: NotificationLog): void {
  window.dispatchEvent(new Event('sim_salut_notification_logs_updated'));

  // Sync to Firestore if active
  if (isFirestoreActive() && db) {
    const docRef = doc(db, 'notification_logs', newLog.id);
    setDoc(docRef, newLog, { merge: true }).catch(err => {
      console.warn('Failed to sync notification log to Firestore:', err);
    });
  }
}

export async function syncNotificationLogsFromFirestore(): Promise<NotificationLog[]> {
  if (!isFirestoreActive() || !db) {
    return [];
  }
  try {
    const q = query(collection(db, 'notification_logs'), orderBy('sentAt', 'desc'), limit(100));
    const querySnapshot = await getDocs(q);
    const remoteLogs: NotificationLog[] = [];
    querySnapshot.forEach((d) => {
      remoteLogs.push({ id: d.id, ...d.data() } as NotificationLog);
    });
    if (remoteLogs.length > 0) {
      window.dispatchEvent(new Event('sim_salut_notification_logs_updated'));
      return remoteLogs;
    }
  } catch (e) {
    console.warn('Error fetching notification logs from Firestore:', e);
  }
  return [];
}

/**
 * Replaces placeholders in notification templates
 */
export function buildNotificationTemplate(data: NotificationPayloadData): { subject: string; message: string; html: string } {
  const formattedAmount = `Rp ${(data.totalBill || 0).toLocaleString('id-ID')}`;
  const pdfUrl = data.pdfLink || `${window.location.origin}/invoice/${data.invoiceNumber || data.invoiceId}`;

  const defaultWA = `Halo ${data.mahasiswaNama} (NIM: ${data.mahasiswaId}),\n\n` +
    `Mengingatkan bahwa tagihan resmi Universitas Terbuka SALUT Cahaya Merapi No. Invoice *${data.invoiceNumber || data.invoiceId}* ` +
    `sebesar *${formattedAmount}* akan jatuh tempo pada *${data.dueDate}*.\n\n` +
    `Silakan selesaikan pembayaran via Virtual Account / QRIS / Kasir Loket SALUT.\n` +
    `Cek invoice PDF Anda: ${pdfUrl}\n\n` +
    `Terima kasih.\n*SALUT Cahaya Merapi - Universitas Terbuka*`;

  const subject = data.customSubject || `[Tagihan UT SALUT] Notice Tagihan ${data.invoiceNumber || data.invoiceId} - ${data.mahasiswaNama}`;

  const message = data.customMessage || defaultWA;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; rounded: 12px; padding: 24px; background-color: #ffffff;">
      <div style="border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 20px;">
        <h2 style="color: #0369a1; margin: 0; font-size: 20px;">SALUT CAHAYA MERAPI</h2>
        <p style="color: #64748b; font-size: 12px; margin: 4px 0 0 0;">Sentra Layanan Universitas Terbuka Kabupaten Magelang</p>
      </div>
      <p style="color: #334155; font-size: 14px;">Yth. <strong>${data.mahasiswaNama}</strong> (NIM: ${data.mahasiswaId}),</p>
      <p style="color: #334155; font-size: 14px; line-height: 1.6;">
        Berikut kami sampaikan rincian tagihan resmi layanan perkuliahan Universitas Terbuka yang perlu diselesaikan:
      </p>
      <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; margin: 20px 0;">
        <table style="width: 100%; font-size: 13px; color: #334155; border-collapse: collapse;">
          <tr><td style="padding: 4px 0; color: #64748b;">Nomor Invoice:</td><td style="font-weight: bold; text-align: right;">${data.invoiceNumber || data.invoiceId}</td></tr>
          <tr><td style="padding: 4px 0; color: #64748b;">Total Tagihan:</td><td style="font-weight: bold; color: #0284c7; text-align: right; font-size: 15px;">${formattedAmount}</td></tr>
          <tr><td style="padding: 4px 0; color: #64748b;">Jatuh Tempo:</td><td style="font-weight: bold; color: #dc2626; text-align: right;">${data.dueDate}</td></tr>
        </table>
      </div>
      <p style="color: #334155; font-size: 13px; line-height: 1.5;">
        Pembayaran dapat dilakukan melalui Virtual Account Multi-Bank (BRI, Mandiri, BNI, BCA, BSI), QRIS, atau langsung di Loket Keuangan SALUT Cahaya Merapi.
      </p>
      <div style="text-align: center; margin: 28px 0;">
        <a href="${pdfUrl}" style="background-color: #0284c7; color: #ffffff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 14px; display: inline-block;">Lihat & Download Invoice PDF</a>
      </div>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
      <p style="color: #94a3b8; font-size: 11px; text-align: center;">
        Pesan ini dikirimkan secara otomatis oleh Sistem Manajemen SALUT Cahaya Merapi. Jika Anda telah melakukan pembayaran, abaikan notifikasi ini.
      </p>
    </div>
  `;

  return { subject, message, html };
}

/**
 * Formats phone number to international 62xx format
 */
export function formatPhoneNumber(phone: string): string {
  if (!phone) return '';
  let cleaned = phone.replace(/[^0-9]/g, '');
  if (cleaned.startsWith('08')) {
    cleaned = '62' + cleaned.slice(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '62' + cleaned;
  }
  return cleaned;
}

/**
 * Sends real WhatsApp via backend API endpoint /api/notifications/whatsapp
 */
export async function sendWhatsAppNotification(
  payload: NotificationPayloadData,
  settingsOverride?: InstitutionSettings
): Promise<{ success: boolean; message: string; log: NotificationLog }> {
  const settings = settingsOverride || getStoredSettings();

  // Check if WA Gateway is configured
  if (!settings.waApiKey || !settings.waGatewayUrl) {
    const errorMsg = 'Gateway WhatsApp belum dikonfigurasi. Silakan atur Provider, API URL, dan API Key pada menu Pengaturan > Notifikasi.';
    const failedLog: NotificationLog = {
      id: 'log-wa-' + Date.now(),
      mahasiswaId: payload.mahasiswaId,
      mahasiswaNama: payload.mahasiswaNama,
      invoiceId: payload.invoiceId || payload.invoiceNumber,
      channel: 'WhatsApp',
      recipient: payload.recipientPhone || 'Unspecified',
      status: 'Failed',
      response: errorMsg,
      sentAt: new Date().toISOString(),
      operator: payload.operator || 'Admin Finance',
      message: payload.customMessage
    };
    saveNotificationLogLocal(failedLog);
    return { success: false, message: errorMsg, log: failedLog };
  }

  const rawPhone = payload.recipientPhone;
  const formattedPhone = formatPhoneNumber(rawPhone || '');
  if (!formattedPhone || formattedPhone.length < 9) {
    const errorMsg = `Nomor WhatsApp (${rawPhone || 'Kosong'}) tidak valid. Pastikan format nomor diawali 08/62.`;
    const failedLog: NotificationLog = {
      id: 'log-wa-' + Date.now(),
      mahasiswaId: payload.mahasiswaId,
      mahasiswaNama: payload.mahasiswaNama,
      invoiceId: payload.invoiceId || payload.invoiceNumber,
      channel: 'WhatsApp',
      recipient: rawPhone || 'Invalid',
      status: 'Failed',
      response: errorMsg,
      sentAt: new Date().toISOString(),
      operator: payload.operator || 'Admin Finance',
      message: payload.customMessage
    };
    saveNotificationLogLocal(failedLog);
    return { success: false, message: errorMsg, log: failedLog };
  }

  const { message } = buildNotificationTemplate(payload);

  const initialLog: NotificationLog = {
    id: 'log-wa-' + Date.now(),
    mahasiswaId: payload.mahasiswaId,
    mahasiswaNama: payload.mahasiswaNama,
    invoiceId: payload.invoiceId || payload.invoiceNumber,
    channel: 'WhatsApp',
    recipient: formattedPhone,
    status: 'Sending',
    response: 'Sedang menghubungkan ke API WhatsApp Gateway...',
    sentAt: new Date().toISOString(),
    operator: payload.operator || 'Admin Finance',
    message
  };
  saveNotificationLogLocal(initialLog);

  try {
    const res = await fetch('/api/notifications/whatsapp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: formattedPhone,
        message,
        settings: {
          waGatewayProvider: settings.waGatewayProvider,
          waGatewayUrl: settings.waGatewayUrl,
          waApiKey: settings.waApiKey,
          waDeviceId: settings.waDeviceId
        }
      })
    });

    const resData = await res.json().catch(() => ({ success: false, error: 'Respons server tidak valid' }));

    if (res.ok && resData.success) {
      const successLog: NotificationLog = {
        ...initialLog,
        status: 'Sent',
        response: typeof resData.response === 'object' ? JSON.stringify(resData.response) : (resData.response || 'Pesan WhatsApp berhasil dikirim ke gateway')
      };
      saveNotificationLogLocal(successLog);
      return { success: true, message: 'WhatsApp berhasil dikirim.', log: successLog };
    } else {
      const errorReason = resData.error || resData.message || `Gagal mengirim WhatsApp (Status HTTP ${res.status})`;
      const failedLog: NotificationLog = {
        ...initialLog,
        status: 'Failed',
        response: typeof errorReason === 'object' ? JSON.stringify(errorReason) : String(errorReason)
      };
      saveNotificationLogLocal(failedLog);
      return { success: false, message: errorReason, log: failedLog };
    }
  } catch (err: any) {
    const errorMsg = err.message || 'Gagal menghubungi server WhatsApp Gateway';
    const failedLog: NotificationLog = {
      ...initialLog,
      status: 'Failed',
      response: errorMsg
    };
    saveNotificationLogLocal(failedLog);
    return { success: false, message: errorMsg, log: failedLog };
  }
}

/**
 * Sends real Email via backend API endpoint /api/notifications/email
 */
export async function sendEmailNotification(
  payload: NotificationPayloadData,
  settingsOverride?: InstitutionSettings
): Promise<{ success: boolean; message: string; log: NotificationLog }> {
  const settings = settingsOverride || getStoredSettings();

  // Check if SMTP is configured
  if (!settings.smtpHost || !settings.smtpUsername || !settings.smtpPassword) {
    const errorMsg = 'SMTP Email belum dikonfigurasi. Silakan isi SMTP Host, Username, dan Password pada menu Pengaturan > Notifikasi.';
    const failedLog: NotificationLog = {
      id: 'log-em-' + Date.now(),
      mahasiswaId: payload.mahasiswaId,
      mahasiswaNama: payload.mahasiswaNama,
      invoiceId: payload.invoiceId || payload.invoiceNumber,
      channel: 'Email',
      recipient: payload.recipientEmail || 'Unspecified',
      status: 'Failed',
      response: errorMsg,
      sentAt: new Date().toISOString(),
      operator: payload.operator || 'Admin Finance',
      subject: payload.customSubject,
      message: payload.customMessage
    };
    saveNotificationLogLocal(failedLog);
    return { success: false, message: errorMsg, log: failedLog };
  }

  const emailRecipient = payload.recipientEmail;
  if (!emailRecipient || !emailRecipient.includes('@')) {
    const errorMsg = `Alamat Email (${emailRecipient || 'Kosong'}) tidak valid.`;
    const failedLog: NotificationLog = {
      id: 'log-em-' + Date.now(),
      mahasiswaId: payload.mahasiswaId,
      mahasiswaNama: payload.mahasiswaNama,
      invoiceId: payload.invoiceId || payload.invoiceNumber,
      channel: 'Email',
      recipient: emailRecipient || 'Invalid',
      status: 'Failed',
      response: errorMsg,
      sentAt: new Date().toISOString(),
      operator: payload.operator || 'Admin Finance',
      subject: payload.customSubject
    };
    saveNotificationLogLocal(failedLog);
    return { success: false, message: errorMsg, log: failedLog };
  }

  const { subject, html, message } = buildNotificationTemplate(payload);

  const initialLog: NotificationLog = {
    id: 'log-em-' + Date.now(),
    mahasiswaId: payload.mahasiswaId,
    mahasiswaNama: payload.mahasiswaNama,
    invoiceId: payload.invoiceId || payload.invoiceNumber,
    channel: 'Email',
    recipient: emailRecipient,
    status: 'Sending',
    response: 'Sedang memproses pengiriman email melalui server SMTP...',
    sentAt: new Date().toISOString(),
    operator: payload.operator || 'Admin Finance',
    subject,
    message
  };
  saveNotificationLogLocal(initialLog);

  try {
    const res = await fetch('/api/notifications/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: emailRecipient,
        subject,
        html,
        settings: {
          smtpHost: settings.smtpHost,
          smtpPort: settings.smtpPort,
          smtpUsername: settings.smtpUsername,
          smtpPassword: settings.smtpPassword,
          smtpSenderName: settings.smtpSenderName,
          smtpSenderEmail: settings.smtpSenderEmail
        }
      })
    });

    const resData = await res.json().catch(() => ({ success: false, error: 'Respons server tidak valid' }));

    if (res.ok && resData.success) {
      const successLog: NotificationLog = {
        ...initialLog,
        status: 'Sent',
        response: resData.response || `Email berhasil terkirim via ${settings.smtpHost} (ID: ${resData.messageId || 'OK'})`
      };
      saveNotificationLogLocal(successLog);
      return { success: true, message: 'Email berhasil dikirim.', log: successLog };
    } else {
      const errorReason = resData.error || resData.message || `Gagal mengirim Email (Status HTTP ${res.status})`;
      const failedLog: NotificationLog = {
        ...initialLog,
        status: 'Failed',
        response: typeof errorReason === 'object' ? JSON.stringify(errorReason) : String(errorReason)
      };
      saveNotificationLogLocal(failedLog);
      return { success: false, message: errorReason, log: failedLog };
    }
  } catch (err: any) {
    const errorMsg = err.message || 'Gagal menghubungi server SMTP Email';
    const failedLog: NotificationLog = {
      ...initialLog,
      status: 'Failed',
      response: errorMsg
    };
    saveNotificationLogLocal(failedLog);
    return { success: false, message: errorMsg, log: failedLog };
  }
}

/**
 * Retry sending a failed notification log
 */
export async function retryNotification(logItem: NotificationLog): Promise<{ success: boolean; message: string; log: NotificationLog }> {
  const payload: NotificationPayloadData = {
    mahasiswaId: logItem.mahasiswaId,
    mahasiswaNama: logItem.mahasiswaNama || 'Mahasiswa',
    invoiceId: logItem.invoiceId,
    invoiceNumber: logItem.invoiceId,
    totalBill: 0,
    dueDate: new Date().toISOString().slice(0, 10),
    recipientPhone: logItem.channel === 'WhatsApp' ? logItem.recipient : undefined,
    recipientEmail: logItem.channel === 'Email' ? logItem.recipient : undefined,
    operator: logItem.operator || 'Admin Finance',
    customMessage: logItem.message,
    customSubject: logItem.subject
  };

  if (logItem.channel === 'WhatsApp') {
    return sendWhatsAppNotification(payload);
  } else {
    return sendEmailNotification(payload);
  }
}
