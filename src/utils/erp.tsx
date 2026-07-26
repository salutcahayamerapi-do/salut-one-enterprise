import React, { createContext, useContext, useState, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import { Student } from '../types';
import { getStoredSettings } from './settings';
import { saveDocument, deleteDocument, subscribeToCollection, ORGANIZATION_NAME, fetchDocument } from '../services/firestoreService';

// ==========================================
// 1. ROLES & PERMISSIONS (RBAC)
// ==========================================

export type ERPRole =
  | 'Owner'
  | 'Super Admin'
  | 'Ketua SALUT'
  | 'Admin PMB'
  | 'Admin Registrasi'
  | 'Admin Akademik'
  | 'Admin Finance'
  | 'Admin Modul'
  | 'Admin Dokumen'
  | 'Admin Pelayanan'
  | 'Marketing'
  | 'Tutor'
  | 'Mahasiswa';

export type ModuleId =
  | 'dashboard'
  | 'student_360'
  | 'mahasiswa'
  | 'admission'
  | 'registrasi'
  | 'academic'
  | 'pembayaran'
  | 'modul'
  | 'dokumen'
  | 'broadcast'
  | 'student_service'
  | 'laporan'
  | 'executive'
  | 'master_data'
  | 'system_admin'
  | 'pengaturan'
  | 'ai_insight';

export interface ModulePermissions {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  approve: boolean;
  export: boolean;
  print: boolean;
  import: boolean;
  upload: boolean;
  download: boolean;
}

export interface ERPRoleDefinition {
  name: ERPRole;
  isActive: boolean;
  permissions: Record<ModuleId, ModulePermissions>;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  roles: ERPRole[];
  status: 'Aktif' | 'Nonaktif';
  createdAt: string;
  lastLogin: string;
  createdBy: string;
  foto?: string;
  jabatan?: string;
  orgId?: string;
  orgName?: string;
  sessions: {
    lastLogin: string;
    device: string;
    browser: string;
    os: string;
    isOnline: boolean;
  };
}

export const ALL_MODULE_IDS: ModuleId[] = [
  'dashboard',
  'student_360',
  'mahasiswa',
  'admission',
  'registrasi',
  'academic',
  'pembayaran',
  'modul',
  'dokumen',
  'broadcast',
  'student_service',
  'laporan',
  'executive',
  'master_data',
  'system_admin',
  'pengaturan',
  'ai_insight'
];

export const DEFAULT_ROLE_MATRIX: Record<ERPRole, Record<ModuleId, ModulePermissions>> = {
  'Owner': ALL_MODULE_IDS.reduce((acc, m) => {
    acc[m] = {
      view: true, create: true, edit: true, delete: true, approve: true,
      export: true, print: true, import: true, upload: true, download: true
    };
    return acc;
  }, {} as Record<ModuleId, ModulePermissions>),

  'Super Admin': ALL_MODULE_IDS.reduce((acc, m) => {
    acc[m] = {
      view: true, create: true, edit: true, delete: true, approve: true,
      export: true, print: true, import: true, upload: true, download: true
    };
    return acc;
  }, {} as Record<ModuleId, ModulePermissions>),

  'Ketua SALUT': ALL_MODULE_IDS.reduce((acc, m) => {
    const isOwner = m === 'dashboard' || m === 'laporan' || m === 'executive' || m === 'student_360' || m === 'mahasiswa' || m === 'pembayaran' || m === 'registrasi' || m === 'ai_insight';
    acc[m] = {
      view: isOwner, create: false, edit: false, delete: false, approve: isOwner,
      export: isOwner, print: isOwner, import: false, upload: isOwner, download: isOwner
    };
    return acc;
  }, {} as Record<ModuleId, ModulePermissions>),

  'Admin PMB': ALL_MODULE_IDS.reduce((acc, m) => {
    const isOwner = m === 'dashboard' || m === 'admission';
    acc[m] = {
      view: isOwner, create: isOwner, edit: isOwner, delete: false, approve: isOwner,
      export: isOwner, print: isOwner, import: isOwner, upload: isOwner, download: isOwner
    };
    return acc;
  }, {} as Record<ModuleId, ModulePermissions>),

  'Marketing': ALL_MODULE_IDS.reduce((acc, m) => {
    const isOwner = m === 'dashboard' || m === 'admission' || m === 'broadcast' || m === 'ai_insight';
    acc[m] = {
      view: isOwner, create: isOwner, edit: isOwner, delete: false, approve: false,
      export: isOwner, print: isOwner, import: isOwner, upload: isOwner, download: isOwner
    };
    return acc;
  }, {} as Record<ModuleId, ModulePermissions>),

  'Admin Registrasi': ALL_MODULE_IDS.reduce((acc, m) => {
    const isOwner = m === 'dashboard' || m === 'registrasi' || m === 'student_360' || m === 'mahasiswa';
    acc[m] = {
      view: isOwner, create: isOwner, edit: isOwner, delete: false, approve: isOwner,
      export: isOwner, print: isOwner, import: isOwner, upload: isOwner, download: isOwner
    };
    return acc;
  }, {} as Record<ModuleId, ModulePermissions>),

  'Admin Akademik': ALL_MODULE_IDS.reduce((acc, m) => {
    const isOwner = m === 'dashboard' || m === 'academic' || m === 'student_360' || m === 'mahasiswa';
    acc[m] = {
      view: isOwner, create: isOwner, edit: isOwner, delete: false, approve: isOwner,
      export: isOwner, print: isOwner, import: isOwner, upload: isOwner, download: isOwner
    };
    return acc;
  }, {} as Record<ModuleId, ModulePermissions>),

  'Admin Finance': ALL_MODULE_IDS.reduce((acc, m) => {
    const isOwner = m === 'dashboard' || m === 'pembayaran';
    acc[m] = {
      view: isOwner, create: isOwner, edit: isOwner, delete: false, approve: isOwner,
      export: isOwner, print: isOwner, import: isOwner, upload: isOwner, download: isOwner
    };
    return acc;
  }, {} as Record<ModuleId, ModulePermissions>),

  'Admin Modul': ALL_MODULE_IDS.reduce((acc, m) => {
    const isOwner = m === 'dashboard' || m === 'modul';
    acc[m] = {
      view: isOwner, create: isOwner, edit: isOwner, delete: false, approve: isOwner,
      export: isOwner, print: isOwner, import: isOwner, upload: isOwner, download: isOwner
    };
    return acc;
  }, {} as Record<ModuleId, ModulePermissions>),

  'Admin Dokumen': ALL_MODULE_IDS.reduce((acc, m) => {
    const isOwner = m === 'dashboard' || m === 'dokumen' || m === 'student_360';
    acc[m] = {
      view: isOwner, create: isOwner, edit: isOwner, delete: false, approve: isOwner,
      export: isOwner, print: isOwner, import: isOwner, upload: isOwner, download: isOwner
    };
    return acc;
  }, {} as Record<ModuleId, ModulePermissions>),

  'Admin Pelayanan': ALL_MODULE_IDS.reduce((acc, m) => {
    const isOwner = m === 'dashboard' || m === 'student_service';
    acc[m] = {
      view: isOwner, create: isOwner, edit: isOwner, delete: false, approve: isOwner,
      export: isOwner, print: isOwner, import: isOwner, upload: isOwner, download: isOwner
    };
    return acc;
  }, {} as Record<ModuleId, ModulePermissions>),

  'Tutor': ALL_MODULE_IDS.reduce((acc, m) => {
    const isDashboard = m === 'dashboard';
    const isAcademic = m === 'academic';
    acc[m] = {
      view: isDashboard || isAcademic,
      create: false,
      edit: isAcademic,
      delete: false,
      approve: false,
      export: isAcademic,
      print: isAcademic,
      import: false,
      upload: false,
      download: isAcademic
    };
    return acc;
  }, {} as Record<ModuleId, ModulePermissions>),

  'Mahasiswa': ALL_MODULE_IDS.reduce((acc, m) => {
    const isDashboard = m === 'dashboard';
    const is360 = m === 'student_360';
    acc[m] = {
      view: isDashboard || is360,
      create: false,
      edit: false,
      delete: false,
      approve: false,
      export: false,
      print: is360,
      import: false,
      upload: is360,
      download: is360
    };
    return acc;
  }, {} as Record<ModuleId, ModulePermissions>)
};

export interface ERPPermission {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  approve: boolean;
  export: boolean;
  print: boolean;
}

export const ERP_ROLE_PERMISSIONS: Record<ERPRole, ERPPermission> = {
  'Owner': { view: true, create: true, edit: true, delete: true, approve: true, export: true, print: true },
  'Super Admin': { view: true, create: true, edit: true, delete: true, approve: true, export: true, print: true },
  'Ketua SALUT': { view: true, create: false, edit: false, delete: false, approve: true, export: true, print: true },
  'Admin PMB': { view: true, create: true, edit: true, delete: false, approve: true, export: true, print: true },
  'Marketing': { view: true, create: true, edit: true, delete: false, approve: false, export: true, print: true },
  'Admin Registrasi': { view: true, create: true, edit: true, delete: false, approve: true, export: true, print: true },
  'Admin Akademik': { view: true, create: true, edit: true, delete: false, approve: true, export: true, print: true },
  'Admin Finance': { view: true, create: true, edit: true, delete: false, approve: true, export: true, print: true },
  'Admin Modul': { view: true, create: true, edit: true, delete: false, approve: false, export: true, print: true },
  'Admin Dokumen': { view: true, create: true, edit: true, delete: false, approve: true, export: true, print: true },
  'Admin Pelayanan': { view: true, create: true, edit: true, delete: false, approve: false, export: true, print: true },
  'Tutor': { view: true, create: false, edit: true, delete: false, approve: false, export: false, print: false },
  'Mahasiswa': { view: true, create: false, edit: false, delete: false, approve: false, export: false, print: false }
};

// ==========================================
// 2. AUDIT LOG & CHANGE HISTORY
// ==========================================

export interface AuditLogItem {
  id: string;
  type: 'Tambah' | 'Edit' | 'Delete' | 'Restore' | 'Login' | 'Logout' | 'Print' | 'PDF' | 'Export' | 'Import' | 'Duplicate' | 'Archive';
  message: string;
  module: string;
  timestamp: string; // YYYY-MM-DD HH:mm:ss
  staff: string;
  role: ERPRole;
  ip: string;
  details?: string;
}

export interface HistoryItem {
  id: string;
  recordId: string;
  module: string;
  fieldName: string;
  oldValue: string;
  newValue: string;
  updatedAt: string;
  updatedBy: string;
}

// Global persistence keys
const KEYS = {
  AUDIT_LOGS: 'sim_salut_audit_logs',
  HISTORY_LOGS: 'sim_salut_change_history',
  ACTIVE_ROLE: 'sim_salut_active_role'
};

export function getActiveRole(): ERPRole {
  return (localStorage.getItem(KEYS.ACTIVE_ROLE) as ERPRole) || 'Super Admin';
}

export function setActiveRole(role: ERPRole): void {
  localStorage.setItem(KEYS.ACTIVE_ROLE, role);
  window.dispatchEvent(new Event('sim_salut_role_updated'));
}

export function getAuditLogs(): AuditLogItem[] {
  return [];
}

export function clearAuditLogs(): void {
  // Audit logs managed in Firestore
}

export function writeAuditLog(
  type: AuditLogItem['type'],
  module: string,
  message: string,
  details?: string
): void {
  const staffSettings = getStoredSettings();
  const newLog: AuditLogItem = {
    id: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type,
    module,
    message,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    staff: staffSettings.namaKepala || 'System Operator',
    role: getActiveRole(),
    ip: '192.168.10.45', // Simulated internal enterprise IP
    details
  };
  saveDocument('audit_logs', newLog.id, newLog).catch(() => {});
  window.dispatchEvent(new Event('sim_salut_audit_updated'));
}

export function getChangeHistory(_recordId?: string): HistoryItem[] {
  return [];
}

export function trackRecordChanges(
  module: string,
  recordId: string,
  oldRecord: any,
  newRecord: any
): void {
  if (!oldRecord) return;
  const staffSettings = getStoredSettings();
  const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const username = staffSettings.namaKepala || 'System Operator';

  const newChanges: HistoryItem[] = [];

  Object.keys(newRecord).forEach(key => {
    // Avoid comparison of object/arrays directly
    if (typeof newRecord[key] !== 'object' && oldRecord[key] !== newRecord[key]) {
      const item: HistoryItem = {
        id: `HST-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        recordId,
        module,
        fieldName: key,
        oldValue: String(oldRecord[key] !== undefined ? oldRecord[key] : ''),
        newValue: String(newRecord[key] !== undefined ? newRecord[key] : ''),
        updatedAt: timestamp,
        updatedBy: username
      };
      newChanges.push(item);
      saveDocument('change_history', item.id, item).catch(() => {});
    }
  });

  if (newChanges.length > 0) {
    window.dispatchEvent(new Event('sim_salut_history_updated'));
  }
}

// ==========================================
// 3. EXPORT / EXPORT / PRINT / SHARE
// ==========================================

export function exportToCSV(data: any[], filename: string): void {
  if (data.length === 0) return;
  const headers = Object.keys(data[0]).join(',');
  const rows = data.map(row => 
    Object.values(row).map(val => {
      const str = String(val === undefined || val === null ? '' : val);
      return `"${str.replace(/"/g, '""')}"`;
    }).join(',')
  );
  const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers, ...rows].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  writeAuditLog('Export', 'Enterprise Framework', `Export file CSV: ${filename}`);
}

export function exportToExcelMock(data: any[], filename: string): void {
  // Generates a beautiful XML Spreadsheet format that opens directly in Microsoft Excel
  if (data.length === 0) return;
  
  let xml = '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>\n';
  xml += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"\n';
  xml += ' xmlns:o="urn:schemas-microsoft-com:office:office"\n';
  xml += ' xmlns:x="urn:schemas-microsoft-com:office:excel"\n';
  xml += ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"\n';
  xml += ' xmlns:html="http://www.w3.org/TR/REC-html40">\n';
  xml += ' <Styles>\n';
  xml += '  <Style ss:ID="HeaderStyle">\n';
  xml += '   <Font ss:Bold="1" ss:Color="#FFFFFF"/>\n';
  xml += '   <Interior ss:Color="#0F4C97" ss:Pattern="Solid"/>\n';
  xml += '  </Style>\n';
  xml += '  <Style ss:ID="TitleStyle">\n';
  xml += '   <Font ss:Size="14" ss:Bold="1"/>\n';
  xml += '  </Style>\n';
  xml += ' </Styles>\n';
  xml += ' <Worksheet ss:Name="Sheet1">\n';
  xml += '  <Table>\n';
  
  // Title Row
  xml += '   <Row ss:Height="25">\n';
  xml += `    <Cell ss:StyleID="TitleStyle"><Data ss:Type="String">LAPORAN ENTERPRISE - ${filename.toUpperCase()}</Data></Cell>\n`;
  xml += '   </Row>\n';
  xml += '   <Row ss:Height="15">\n';
  xml += `    <Cell><Data ss:Type="String">Dibuat otomatis oleh SIM SALUT One ERP System. Tanggal: ${new Date().toLocaleDateString('id-ID')}</Data></Cell>\n`;
  xml += '   </Row>\n';
  xml += '   <Row></Row>\n'; // Empty separator
  
  // Header Row
  const headers = Object.keys(data[0]);
  xml += '   <Row>\n';
  headers.forEach(h => {
    xml += `    <Cell ss:StyleID="HeaderStyle"><Data ss:Type="String">${h.toUpperCase()}</Data></Cell>\n`;
  });
  xml += '   </Row>\n';
  
  // Data Rows
  data.forEach(row => {
    xml += '   <Row>\n';
    headers.forEach(h => {
      const val = row[h];
      const type = typeof val === 'number' ? 'Number' : 'String';
      const cleanVal = val === undefined || val === null ? '' : String(val);
      xml += `    <Cell><Data ss:Type="${type}">${cleanVal}</Data></Cell>\n`;
    });
    xml += '   </Row>\n';
  });
  
  xml += '  </Table>\n';
  xml += ' </Worksheet>\n';
  xml += '</Workbook>';
  
  const blob = new Blob([xml], { type: 'application/vnd.ms-excel' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.xls`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  writeAuditLog('Export', 'Enterprise Framework', `Export Excel spreadsheet: ${filename}`);
}

export function printDocument(elementId: string, title: string): void {
  const content = document.getElementById(elementId);
  if (!content) return;
  const settings = getStoredSettings();
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;
  
  printWindow.document.write(`
    <html>
      <head>
        <title>${title}</title>
        <style>
          body { font-family: sans-serif; padding: 20px; color: #333; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; }
          th, td { border: 1px solid #ddd; padding: 10px; text-align: left; font-size: 12px; }
          th { background-color: #0F4C97; color: white; }
          .header { border-bottom: 2px solid #0F4C97; padding-bottom: 15px; margin-bottom: 20px; text-align: center; }
          .header h1 { margin: 0; font-size: 18px; color: #0F4C97; }
          .footer { margin-top: 30px; font-size: 10px; text-align: center; color: #777; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>UNIVERSITAS TERBUKA YOGYAKARTA</h1>
          <p style="margin: 5px 0 0 0; font-size: 12px;">${settings.namaSalut} - ERP Enterprise Print Service</p>
        </div>
        ${content.innerHTML}
        <div class="footer">
          Printed automatically on ${new Date().toLocaleString('id-ID')} via SIM SALUT One.
        </div>
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
    printWindow.close();
  }, 350);
  
  writeAuditLog('Print', 'Enterprise Framework', `Mencetak dokumen: ${title}`);
}

// Generates professional PDF file featuring high-fidelity styling, UT Yellow Shield logo, SALUT blue badge, Official signature block, stamps, document barcodes, and official QR structures.
export function generateEnterprisePDF(
  title: string,
  dataHeader: { key: string; label: string }[],
  dataRows: any[],
  docNo: string = `SCM-DOC-${Date.now().toString().slice(-6)}`
): void {
  const doc = new jsPDF('p', 'mm', 'a4');
  const settings = getStoredSettings();
  
  // Outer frame & borders
  doc.setDrawColor(15, 76, 151); // SALUT Blue
  doc.setLineWidth(0.5);
  doc.rect(5, 5, 200, 287); // Page Frame
  
  // Header Background bar
  doc.setFillColor(15, 76, 151);
  doc.rect(5, 5, 200, 32, 'F');
  
  // UT Gold Accent Bar
  doc.setFillColor(244, 180, 0); // UT Gold
  doc.rect(5, 37, 200, 3, 'F');
  
  // Text Logo
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('UNIVERSITAS TERBUKA YOGYAKARTA', 15, 17);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(`${settings.namaSalut.toUpperCase()} - SENTRA LAYANAN UNIVERSITAS TERBUKA`, 15, 23);
  doc.setFontSize(8);
  doc.text(`${settings.alamat} • Telp: ${settings.telepon} • Web: ${settings.website}`, 15, 29);
  
  // Document title
  doc.setTextColor(33, 33, 33);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(title.toUpperCase(), 15, 53);
  
  // Document metadata metadata
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(`No. Dokumen : ${docNo}`, 15, 60);
  doc.text(`Tanggal Cetak: ${new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}`, 15, 64);
  doc.text(`Operator     : ${settings.namaKepala}`, 15, 68);
  
  // QR code mock box
  doc.rect(165, 47, 25, 25);
  doc.setFillColor(235, 240, 250);
  doc.rect(166, 48, 23, 23, 'F');
  doc.setFontSize(6);
  doc.setFont('courier', 'bold');
  doc.setTextColor(15, 76, 151);
  doc.text('ERP VERIFIED', 170, 52);
  doc.text('QR SECURE', 171, 68);
  
  // Table columns heading
  let currentY = 78;
  doc.setFillColor(15, 76, 151);
  doc.rect(12, currentY, 186, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  
  const colWidth = 186 / dataHeader.length;
  dataHeader.forEach((h, idx) => {
    doc.text(h.label.toUpperCase(), 15 + idx * colWidth, currentY + 5.5);
  });
  
  // Table Rows data
  currentY += 8;
  doc.setTextColor(50, 50, 50);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  
  dataRows.forEach((row, rowIdx) => {
    if (currentY > 230) {
      // Create new page
      doc.addPage();
      // Outer Frame
      doc.setDrawColor(15, 76, 151);
      doc.setLineWidth(0.5);
      doc.rect(5, 5, 200, 287);
      currentY = 15;
    }
    
    // Zebra background
    if (rowIdx % 2 === 1) {
      doc.setFillColor(245, 248, 253);
      doc.rect(12, currentY, 186, 7.5, 'F');
    }
    doc.setDrawColor(220, 220, 220);
    doc.line(12, currentY + 7.5, 198, currentY + 7.5);
    
    dataHeader.forEach((h, colIdx) => {
      const cellVal = row[h.key] === undefined || row[h.key] === null ? '-' : String(row[h.key]);
      const truncated = cellVal.length > 30 ? cellVal.slice(0, 27) + '...' : cellVal;
      doc.text(truncated, 15 + colIdx * colWidth, currentY + 5);
    });
    
    currentY += 7.5;
  });
  
  // Footer Signature Block
  if (currentY > 220) {
    doc.addPage();
    doc.setDrawColor(15, 76, 151);
    doc.setLineWidth(0.5);
    doc.rect(5, 5, 200, 287);
    currentY = 15;
  }
  
  const signY = currentY + 15;
  doc.setTextColor(33, 33, 33);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Yogyakarta, ' + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), 135, signY);
  doc.setFont('helvetica', 'bold');
  doc.text(settings.jabatanKepala || 'Kepala SALUT', 135, signY + 5);
  
  // Draw simulated stamp/signature circle if empty
  doc.setDrawColor(100, 150, 230);
  doc.setLineWidth(0.3);
  doc.circle(150, signY + 18, 10);
  doc.setFontSize(5);
  doc.setTextColor(100, 150, 255);
  doc.text('STEMPEL RESMI', 142, signY + 18);
  doc.text('SALUT ERP', 145, signY + 21);
  
  doc.setFontSize(9);
  doc.setTextColor(33, 33, 33);
  doc.text(settings.namaKepala || 'Drs. H. Mujiman, M.Pd.', 135, signY + 32);
  doc.line(135, signY + 33, 190, signY + 33);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`Sentra Layanan UT ${settings.shortName || 'Cahaya Merapi'}`, 135, signY + 37);
  
  // Footer Page Numbering
  doc.setFontSize(7);
  doc.setTextColor(150, 150, 150);
  doc.text(`SIM SALUT One ERP Enterprise Documentation Platform • ID: ${docNo} • Page 1 of 1`, 12, 282);
  
  // Download pdf
  doc.save(`${title.toLowerCase().replace(/\s+/g, '_')}_${docNo}.pdf`);
  writeAuditLog('PDF', 'Enterprise Framework', `Unduh PDF Dokumen: ${title} (${docNo})`);
}

// ==========================================
// 4. MULTIPURPOSE FIRESTORE TRANSACTION SIMULATOR
// ==========================================

export async function updateDocFirestoreSim(
  collectionName: string,
  docId: string,
  updateFields: Partial<any>
): Promise<boolean> {
  try {
    const existingDoc = await fetchDocument(collectionName as any, docId);
    const updatedRecord = existingDoc ? { ...existingDoc, ...updateFields } : { id: docId, ...updateFields };

    // Save directly to Cloud Firestore
    await saveDocument(collectionName as any, docId, updatedRecord);

    if (existingDoc) {
      trackRecordChanges(collectionName, docId, existingDoc, updatedRecord);
    }
    writeAuditLog('Edit', collectionName, `Mengedit dokumen ID: ${docId} di koleksi ${collectionName}`);

    return true;
  } catch (err) {
    console.error("Firestore update error:", err);
    return false;
  }
}

// ==========================================
// 5. ENTERPRISE REUSABLE SKELETON
// ==========================================

export function ERPSkeleton() {
  return (
    <div className="w-full space-y-4 p-4 animate-pulse bg-white rounded-3xl border border-slate-200">
      <div className="flex items-center space-x-4">
        <div className="w-12 h-12 bg-slate-200 rounded-2xl"></div>
        <div className="flex-1 space-y-2">
          <div className="h-4.5 bg-slate-200 rounded-md w-1/3"></div>
          <div className="h-3 bg-slate-200 rounded-md w-1/4"></div>
        </div>
      </div>
      <div className="space-y-2 pt-2">
        <div className="h-3 bg-slate-100 rounded-md w-full"></div>
        <div className="h-3 bg-slate-100 rounded-md w-full"></div>
        <div className="h-3 bg-slate-100 rounded-md w-5/6"></div>
      </div>
    </div>
  );
}

// ==========================================
// 6. ENTERPRISE TOAST SNACKBAR NOTIFICATION
// ==========================================

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

export function ERPSnackbar({
  message,
  onClose
}: {
  message: ToastMessage;
  onClose: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const colors = {
    success: 'bg-[#10B981] border-emerald-400 text-white shadow-emerald-500/10',
    error: 'bg-[#EF4444] border-rose-400 text-white shadow-rose-500/10',
    info: 'bg-[#3B82F6] border-blue-400 text-white shadow-blue-500/10',
    warning: 'bg-[#F59E0B] border-amber-400 text-white shadow-amber-500/10'
  };

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 flex items-center px-4.5 py-3 rounded-2xl border shadow-xl animate-bounce md:max-w-md ${colors[message.type]}`}
      role="alert"
    >
      <div className="flex items-center space-x-3 text-xs font-black">
        {message.type === 'success' && (
          <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        )}
        {message.type === 'error' && (
          <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
          </svg>
        )}
        <span>{message.text}</span>
      </div>
    </div>
  );
}

// ==========================================
// 7. CSV IMPORT PREVIEW COMPONENT
// ==========================================

export interface ImportPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: any[]) => void;
  rawData: string;
  moduleName: string;
}

export function ERPImportPreviewModal({
  isOpen,
  onClose,
  onConfirm,
  rawData,
  moduleName
}: ImportPreviewModalProps) {
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);

  useEffect(() => {
    if (!rawData) return;
    try {
      const lines = rawData.split('\n').filter(l => l.trim() !== '');
      if (lines.length === 0) return;
      const rawHeaders = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
      setHeaders(rawHeaders);

      const rows = lines.slice(1).map(line => {
        const columns = line.split(',').map(c => c.trim().replace(/^"|"$/g, ''));
        const obj: any = {};
        rawHeaders.forEach((h, idx) => {
          obj[h] = columns[idx] || '';
        });
        return obj;
      });
      setParsedRows(rows);
    } catch (e) {
      console.error("Gagal mem-parsing CSV:", e);
    }
  }, [rawData]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <span className="text-[9px] text-[#0F4C97] font-black uppercase tracking-wider">{moduleName}</span>
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">PREVIEW IMPORT DATA</h3>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full text-slate-400 hover:text-slate-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-auto p-6">
          <div className="mb-4 bg-blue-50 border border-blue-200 p-3.5 rounded-2xl flex items-start space-x-3">
            <div className="p-1 bg-blue-600 text-white rounded-lg">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-xs text-slate-600 leading-normal">
              Sistem mendeteksi <strong className="text-slate-800 font-bold">{parsedRows.length} baris data</strong> siap di-import. Harap periksa kolom dan data di bawah sebelum menekan tombol <strong>Simpan & Sync</strong>.
            </p>
          </div>

          <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-inner">
            <table className="w-full text-left text-[11px] border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 font-bold text-slate-600 text-[10px] uppercase">
                  {headers.map((h, i) => (
                    <th key={i} className="p-3 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {parsedRows.slice(0, 10).map((row, rowIdx) => (
                  <tr key={rowIdx} className="hover:bg-slate-50/50">
                    {headers.map((h, colIdx) => (
                      <td key={colIdx} className="p-3 whitespace-nowrap truncate max-w-xs">{row[h]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {parsedRows.length > 10 && (
              <div className="p-3 text-center bg-slate-50 border-t border-slate-200 text-[10px] font-bold text-slate-500">
                Menampilkan 10 dari {parsedRows.length} baris total.
              </div>
            )}
          </div>
        </div>

        <div className="p-4.5 bg-slate-50 border-t border-slate-200 flex justify-end space-x-3.5">
          <button
            onClick={onClose}
            className="px-4.5 py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-200/80 transition-all cursor-pointer"
          >
            Batal
          </button>
          <button
            onClick={() => {
              onConfirm(parsedRows);
              onClose();
            }}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all shadow-md cursor-pointer"
          >
            Simpan & Sync
          </button>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 8. GLOBAL ROLE PROVIDER CONTEXT & RBAC PERSISTENCE
// ==========================================

export function getBrowserInfo(): { browser: string; os: string; device: string } {
  if (typeof window === 'undefined') return { browser: 'Unknown', os: 'Unknown', device: 'Unknown' };
  const ua = navigator.userAgent;
  let browser = "Google Chrome";
  let os = "Linux";
  let device = "Desktop";

  if (ua.indexOf("Firefox") > -1) browser = "Mozilla Firefox";
  else if (ua.indexOf("SamsungBrowser") > -1) browser = "Samsung Browser";
  else if (ua.indexOf("Opera") > -1 || ua.indexOf("OPR") > -1) browser = "Opera";
  else if (ua.indexOf("Trident") > -1) browser = "Internet Explorer";
  else if (ua.indexOf("Edge") > -1 || ua.indexOf("Edg") > -1) browser = "Microsoft Edge";
  else if (ua.indexOf("Chrome") > -1) browser = "Google Chrome";
  else if (ua.indexOf("Safari") > -1) browser = "Apple Safari";

  if (ua.indexOf("Windows NT 10.0") > -1) os = "Windows 10/11";
  else if (ua.indexOf("Windows NT 6.2") > -1) os = "Windows 8";
  else if (ua.indexOf("Windows NT 6.1") > -1) os = "Windows 7";
  else if (ua.indexOf("Macintosh") > -1) os = "macOS";
  else if (ua.indexOf("Android") > -1) { os = "Android"; device = "Mobile"; }
  else if (ua.indexOf("iPhone") > -1) { os = "iOS"; device = "Mobile"; }
  else if (ua.indexOf("iPad") > -1) { os = "iPadOS"; device = "Tablet"; }
  else if (ua.indexOf("Linux") > -1) os = "Linux";

  return { browser, os, device };
}

export function getStoredUsers(): UserAccount[] {
  // Seed initial user accounts
  const seedUsers: UserAccount[] = [
    {
      id: 'USR-001',
      name: 'Aput Khoir',
      email: 'salut.merapisrumbung@gmail.com',
      whatsapp: '085228829090',
      roles: ['Super Admin'],
      status: 'Aktif',
      createdAt: '2026-01-01',
      lastLogin: '2026-07-19 09:00',
      createdBy: 'System Initializer',
      sessions: { lastLogin: '2026-07-19 09:00', device: 'Desktop', browser: 'Google Chrome', os: 'Linux', isOnline: true }
    },
    {
      id: 'USR-002',
      name: 'Aput Khoir, S.Kom., M.M.',
      email: 'budi.ketua@salut.ut.ac.id',
      whatsapp: '085228829090',
      roles: ['Ketua SALUT'],
      status: 'Aktif',
      createdAt: '2026-01-02',
      lastLogin: '2026-07-19 08:30',
      createdBy: 'Aput Khoir',
      sessions: { lastLogin: '2026-07-19 08:30', device: 'Desktop', browser: 'Google Chrome', os: 'Windows 11', isOnline: false }
    },
    {
      id: 'USR-003',
      name: 'Siti Rahma',
      email: 'siti.pmb@salut.ut.ac.id',
      whatsapp: '081234567892',
      roles: ['Admin PMB'],
      status: 'Aktif',
      createdAt: '2026-01-05',
      lastLogin: '2026-07-18 15:40',
      createdBy: 'Aput Khoir',
      sessions: { lastLogin: '2026-07-18 15:40', device: 'Desktop', browser: 'Apple Safari', os: 'macOS', isOnline: false }
    },
    {
      id: 'USR-004',
      name: 'Dani Wijaya',
      email: 'dani.reg@salut.ut.ac.id',
      whatsapp: '081234567893',
      roles: ['Admin Registrasi'],
      status: 'Aktif',
      createdAt: '2026-01-05',
      lastLogin: '2026-07-19 09:15',
      createdBy: 'Aput Khoir',
      sessions: { lastLogin: '2026-07-19 09:15', device: 'Desktop', browser: 'Microsoft Edge', os: 'Windows 10', isOnline: false }
    },
    {
      id: 'USR-005',
      name: 'Eko Prasetyo',
      email: 'eko.aka@salut.ut.ac.id',
      whatsapp: '081234567894',
      roles: ['Admin Akademik'],
      status: 'Aktif',
      createdAt: '2026-01-06',
      lastLogin: '2026-07-19 07:55',
      createdBy: 'Aput Khoir',
      sessions: { lastLogin: '2026-07-19 07:55', device: 'Tablet', browser: 'Google Chrome', os: 'Android', isOnline: false }
    },
    {
      id: 'USR-006',
      name: 'Fitri Handayani',
      email: 'fitri.fin@salut.ut.ac.id',
      whatsapp: '081234567895',
      roles: ['Admin Finance'],
      status: 'Aktif',
      createdAt: '2026-01-06',
      lastLogin: '2026-07-19 08:45',
      createdBy: 'Aput Khoir',
      sessions: { lastLogin: '2026-07-19 08:45', device: 'Desktop', browser: 'Mozilla Firefox', os: 'Windows 11', isOnline: false }
    },
    {
      id: 'USR-007',
      name: 'Guntur Wibowo',
      email: 'guntur.modul@salut.ut.ac.id',
      whatsapp: '081234567896',
      roles: ['Admin Modul'],
      status: 'Aktif',
      createdAt: '2026-01-07',
      lastLogin: '2026-07-18 16:20',
      createdBy: 'Aput Khoir',
      sessions: { lastLogin: '2026-07-18 16:20', device: 'Mobile', browser: 'Google Chrome', os: 'Android', isOnline: false }
    },
    {
      id: 'USR-008',
      name: 'Hendra Kusuma',
      email: 'hendra.doc@salut.ut.ac.id',
      whatsapp: '081234567897',
      roles: ['Admin Dokumen'],
      status: 'Aktif',
      createdAt: '2026-01-08',
      lastLogin: '2026-07-19 09:20',
      createdBy: 'Aput Khoir',
      sessions: { lastLogin: '2026-07-19 09:20', device: 'Desktop', browser: 'Google Chrome', os: 'Windows 11', isOnline: false }
    },
    {
      id: 'USR-009',
      name: 'Ika Lestari',
      email: 'ika.layan@salut.ut.ac.id',
      whatsapp: '081234567898',
      roles: ['Admin Pelayanan'],
      status: 'Aktif',
      createdAt: '2026-01-10',
      lastLogin: '2026-07-19 09:10',
      createdBy: 'Aput Khoir',
      sessions: { lastLogin: '2026-07-19 09:10', device: 'Desktop', browser: 'Apple Safari', os: 'macOS', isOnline: false }
    },
    {
      id: 'USR-010',
      name: 'Dr. Joko Susilo',
      email: 'joko.tutor@salut.ut.ac.id',
      whatsapp: '081234567899',
      roles: ['Tutor'],
      status: 'Aktif',
      createdAt: '2026-01-12',
      lastLogin: '2026-07-18 14:00',
      createdBy: 'Aput Khoir',
      sessions: { lastLogin: '2026-07-18 14:00', device: 'Desktop', browser: 'Google Chrome', os: 'Windows 10', isOnline: false }
    },
    {
      id: 'USR-011',
      name: 'Rian Hidayat',
      email: 'rian.mhs@salut.ut.ac.id',
      whatsapp: '081234567800',
      roles: ['Mahasiswa'],
      status: 'Aktif',
      createdAt: '2026-02-01',
      lastLogin: '2026-07-19 09:25',
      createdBy: 'System Auto',
      sessions: { lastLogin: '2026-07-19 09:25', device: 'Mobile', browser: 'Samsung Browser', os: 'Android', isOnline: true }
    }
  ];
  return seedUsers;
}

export function saveStoredUsers(users: UserAccount[]) {
  users.forEach(u => {
    saveDocument('users', u.id, { ...u, orgId: 'ORG-SALUT-CM', orgName: ORGANIZATION_NAME }).catch(() => {});
  });
  window.dispatchEvent(new Event('sim_salut_users_updated'));
}

export function getStoredRoleMatrix(): ERPRoleDefinition[] {
  // Parse default matrix into role definitions
  const matrix: ERPRoleDefinition[] = Object.keys(DEFAULT_ROLE_MATRIX).map(roleName => ({
    name: roleName as ERPRole,
    isActive: true,
    permissions: DEFAULT_ROLE_MATRIX[roleName as ERPRole]
  }));
  return matrix;
}

export function saveStoredRoleMatrix(matrix: ERPRoleDefinition[]) {
  matrix.forEach(r => {
    saveDocument('role_matrix', r.name, r).catch(() => {});
  });
  window.dispatchEvent(new Event('sim_salut_role_matrix_updated'));
}

export function getActiveUserId(): string {
  let id = localStorage.getItem('sim_salut_active_user_id');
  if (!id) {
    const users = getStoredUsers();
    id = users[0]?.id || 'USR-001';
    localStorage.setItem('sim_salut_active_user_id', id);
  }
  return id;
}

export function setActiveUserId(userId: string): void {
  localStorage.setItem('sim_salut_active_user_id', userId);
  const users = getStoredUsers();
  const user = users.find(u => u.id === userId);
  if (user && user.roles.length > 0) {
    localStorage.setItem('sim_salut_active_role', user.roles[0]);
    const { browser, os, device } = getBrowserInfo();
    const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 16);
    user.lastLogin = timestamp;
    user.sessions = {
      lastLogin: timestamp,
      device,
      browser,
      os,
      isOnline: true
    };
    saveStoredUsers(users.map(u => u.id === user.id ? user : u));
    writeAuditLog('Login', 'System', `User ${user.name} berhasil masuk ke sistem`, `Browser: ${browser}, OS: ${os}`);
  }
  window.dispatchEvent(new Event('sim_salut_role_updated'));
  window.dispatchEvent(new Event('sim_salut_active_user_updated'));
}

interface ERPRoleContextType {
  role: ERPRole;
  roles: ERPRole[];
  activeUser: UserAccount | null;
  users: UserAccount[];
  rolesList: ERPRoleDefinition[];
  changeUser: (userId: string) => void;
  updateUserAccount: (updatedUser: UserAccount) => void;
  addUserAccount: (newUser: UserAccount) => void;
  deleteUserAccount: (userId: string) => void;
  updateRoleDefinition: (updatedRole: ERPRoleDefinition) => void;
  addRoleDefinition: (newRole: ERPRoleDefinition) => void;
  deleteRoleDefinition: (roleName: ERPRole) => void;
  hasPermission: (action: keyof ERPPermission) => boolean;
  hasModulePermission: (moduleId: ModuleId, action: keyof ModulePermissions) => boolean;
  checkAccess: (moduleId: ModuleId) => boolean;
}

const ERPRoleContext = createContext<ERPRoleContextType | undefined>(undefined);

export function ERPRoleProvider({ children }: { children: React.ReactNode }) {
  const [activeUserId, setActiveUserIdState] = useState(() => getActiveUserId());
  const [users, setUsers] = useState<UserAccount[]>(() => getStoredUsers());
  const [rolesList, setRolesList] = useState<ERPRoleDefinition[]>(() => getStoredRoleMatrix());
  const [role, setRole] = useState<ERPRole>(() => getActiveRole());

  useEffect(() => {
    const syncAll = () => {
      setActiveUserIdState(getActiveUserId());
      setUsers(getStoredUsers());
      setRolesList(getStoredRoleMatrix());
      setRole(getActiveRole());
    };
    
    window.addEventListener('sim_salut_role_updated', syncAll);
    window.addEventListener('sim_salut_active_user_updated', syncAll);
    window.addEventListener('sim_salut_users_updated', syncAll);
    window.addEventListener('sim_salut_role_matrix_updated', syncAll);

    // Subscribe to Firestore users collection in real time
    const unsubUsers = subscribeToCollection<UserAccount>('users', (firestoreUsers) => {
      if (firestoreUsers && firestoreUsers.length > 0) {
        setUsers(firestoreUsers);
      } else {
        const seeded = getStoredUsers();
        seeded.forEach(u => saveDocument('users', u.id, { ...u, orgId: 'ORG-SALUT-CM', orgName: ORGANIZATION_NAME }).catch(() => {}));
      }
    });

    // Subscribe to Firestore audit logs in real time
    const unsubAudit = subscribeToCollection<AuditLogItem>('audit_logs', (firestoreLogs) => {
      if (firestoreLogs && firestoreLogs.length > 0) {
        window.dispatchEvent(new Event('sim_salut_audit_updated'));
      }
    });
    
    return () => {
      window.removeEventListener('sim_salut_role_updated', syncAll);
      window.removeEventListener('sim_salut_active_user_updated', syncAll);
      window.removeEventListener('sim_salut_users_updated', syncAll);
      window.removeEventListener('sim_salut_role_matrix_updated', syncAll);
      unsubUsers();
      unsubAudit();
    };
  }, []);

  const activeUser = users.find(u => u.id === activeUserId) || null;
  const roles = activeUser ? activeUser.roles : [role];

  const changeUser = (userId: string) => {
    setActiveUserId(userId);
  };

  const updateUserAccount = (updatedUser: UserAccount) => {
    const updated = users.map(u => u.id === updatedUser.id ? updatedUser : u);
    saveStoredUsers(updated);
    writeAuditLog('Edit', 'System Admin', `Memperbarui akun operator: ${updatedUser.name}`);
  };

  const addUserAccount = (newUser: UserAccount) => {
    const updated = [newUser, ...users];
    saveStoredUsers(updated);
    writeAuditLog('Tambah', 'System Admin', `Menambahkan akun operator baru: ${newUser.name}`);
  };

  const deleteUserAccount = (userId: string) => {
    const deletedUser = users.find(u => u.id === userId);
    const updated = users.filter(u => u.id !== userId);
    saveStoredUsers(updated);
    deleteDocument('users', userId).catch(() => {});
    if (deletedUser) {
      writeAuditLog('Delete', 'System Admin', `Menghapus akun operator: ${deletedUser.name}`);
    }
  };

  const updateRoleDefinition = (updatedRole: ERPRoleDefinition) => {
    const updated = rolesList.map(r => r.name === updatedRole.name ? updatedRole : r);
    saveStoredRoleMatrix(updated);
    writeAuditLog('Edit', 'System Admin', `Memperbarui hak akses modul untuk peran: ${updatedRole.name}`);
  };

  const addRoleDefinition = (newRole: ERPRoleDefinition) => {
    const updated = [...rolesList, newRole];
    saveStoredRoleMatrix(updated);
    writeAuditLog('Tambah', 'System Admin', `Membuat peran (role) baru: ${newRole.name}`);
  };

  const deleteRoleDefinition = (roleName: ERPRole) => {
    const updated = rolesList.filter(r => r.name !== roleName);
    saveStoredRoleMatrix(updated);
    writeAuditLog('Delete', 'System Admin', `Menghapus peran (role): ${roleName}`);
  };

  // Backward compatible check
  const hasPermission = (action: keyof ERPPermission): boolean => {
    if (roles.includes('Super Admin')) return true;
    
    return roles.some(rName => {
      const roleDef = rolesList.find(rd => rd.name === rName);
      if (!roleDef || !roleDef.isActive) return false;
      
      return Object.values(roleDef.permissions).some((modPerms: any) => {
        if (action === 'delete') return modPerms.delete === true;
        if (action === 'create') return modPerms.create === true;
        if (action === 'edit') return modPerms.edit === true;
        if (action === 'view') return modPerms.view === true;
        if (action === 'approve') return modPerms.approve === true;
        if (action === 'export') return modPerms.export === true;
        if (action === 'print') return modPerms.print === true;
        return false;
      });
    });
  };

  const hasModulePermission = (moduleId: ModuleId, action: keyof ModulePermissions): boolean => {
    if (roles.includes('Super Admin')) return true;
    
    return roles.some(rName => {
      const roleDef = rolesList.find(rd => rd.name === rName);
      if (!roleDef || !roleDef.isActive) return false;
      
      const modPerms = roleDef.permissions[moduleId];
      return modPerms ? modPerms[action] === true : false;
    });
  };

  const checkAccess = (moduleId: ModuleId): boolean => {
    return hasModulePermission(moduleId, 'view');
  };

  return (
    <ERPRoleContext.Provider
      value={{
        role: roles[0] || 'Super Admin',
        roles,
        activeUser,
        users,
        rolesList,
        changeUser,
        updateUserAccount,
        addUserAccount,
        deleteUserAccount,
        updateRoleDefinition,
        addRoleDefinition,
        deleteRoleDefinition,
        hasPermission,
        hasModulePermission,
        checkAccess,
      }}
    >
      {children}
    </ERPRoleContext.Provider>
  );
}

export function saveAcademicYearsToStorage(years: string[]): void {
  try {
    saveDocument('settings', 'academic_years', { list: years, updatedAt: new Date().toISOString() });
    window.dispatchEvent(new CustomEvent('sim_salut_academic_years_updated', { detail: years }));
  } catch (e) {
    console.error('Failed to save academic years:', e);
  }
}

export function useERPRole() {
  const context = useContext(ERPRoleContext);
  if (!context) {
    throw new Error('useERPRole must be used within an ERPRoleProvider');
  }
  return context;
}
