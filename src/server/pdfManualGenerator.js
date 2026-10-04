// src/server/pdfManualGenerator.js
import PDFDocument from 'pdfkit';

/**
 * PDF Document Generator for AI Election Campaign OS User Manuals
 * Consumes authoritative manual sections from PostgreSQL / userManualRoutes
 */

// Colors
const COLORS = {
  headerBg: '#0f172a',      // slate-900
  headerText: '#f8fafc',    // slate-50
  primary: '#1d4ed8',       // blue-700
  secondary: '#4f46e5',     // indigo-600
  textDark: '#1e293b',      // slate-800
  textMuted: '#64748b',     // slate-500
  border: '#e2e8f0',        // slate-200
  bgLight: '#f8fafc',       // slate-50
  tipBg: '#f0fdf4',         // emerald-50
  tipBorder: '#10b981',     // emerald-500
  tipText: '#065f46',       // emerald-800
  noteBg: '#eff6ff',        // blue-50
  noteBorder: '#3b82f6',    // blue-500
  noteText: '#1e40af',      // blue-800
  warnBg: '#fffbeb',        // amber-50
  warnBorder: '#f59e0b',    // amber-500
  warnText: '#92400e'       // amber-800
};

/**
 * Helper to add standard document header / cover banner
 */
function renderDocumentHeader(doc, title, subtitle) {
  // Brand Header Banner
  doc.rect(40, 40, doc.page.width - 80, 56).fill(COLORS.headerBg);
  doc.fillColor(COLORS.headerText).fontSize(16).font('Helvetica-Bold')
     .text('AI ELECTION CAMPAIGN OS', 55, 50);
  doc.fontSize(9).font('Helvetica')
     .fillColor('#cbd5e1')
     .text('Authoritative Operational User Manual & Role Guidance System', 55, 72);

  doc.moveDown(2);
  doc.y = 110;

  doc.fillColor(COLORS.textDark).fontSize(18).font('Helvetica-Bold')
     .text(title, 40, doc.y, { width: doc.page.width - 80 });
  
  if (subtitle) {
    doc.moveDown(0.3);
    doc.fillColor(COLORS.textMuted).fontSize(10).font('Helvetica-Oblique')
       .text(subtitle, 40, doc.y, { width: doc.page.width - 80 });
  }

  doc.moveDown(0.8);
  // Divider
  doc.strokeColor(COLORS.border).lineWidth(1)
     .moveTo(40, doc.y).lineTo(doc.page.width - 40, doc.y).stroke();
  doc.moveDown(0.8);
}

/**
 * Render a Callout Box (Important Notes, Tips, Warnings)
 */
function renderCalloutBox(doc, title, items, bg, border, textColor) {
  if (!Array.isArray(items) || items.length === 0) return;

  const startY = doc.y;
  const boxWidth = doc.page.width - 80;

  // Check if we need a new page
  if (startY + 60 > doc.page.height - 50) {
    doc.addPage();
  }

  doc.save();
  // Draw colored box with left border
  doc.fontSize(10).font('Helvetica-Bold');
  
  // Measure text height to adjust box size dynamically
  let contentHeight = 24; // title space
  items.forEach(item => {
    contentHeight += doc.heightOfString(`• ${item}`, { width: boxWidth - 30 }) + 4;
  });

  if (doc.y + contentHeight > doc.page.height - 50) {
    doc.addPage();
  }

  const currentY = doc.y;
  doc.rect(40, currentY, boxWidth, contentHeight).fill(bg);
  doc.rect(40, currentY, 4, contentHeight).fill(border);

  // Render Title
  doc.fillColor(textColor).fontSize(10).font('Helvetica-Bold')
     .text(title, 55, currentY + 8, { width: boxWidth - 25 });

  // Render Bullet Points
  let itemY = currentY + 24;
  items.forEach(item => {
    doc.fillColor(textColor).fontSize(9).font('Helvetica')
       .text(`• ${item}`, 55, itemY, { width: boxWidth - 30 });
    itemY += doc.heightOfString(`• ${item}`, { width: boxWidth - 30 }) + 4;
  });

  doc.restore();
  doc.y = currentY + contentHeight + 12;
}

/**
 * Render single User Manual Section into PDF
 */
function renderSectionContent(doc, section, isFirstSection = false) {
  const boxWidth = doc.page.width - 80;

  if (!isFirstSection) {
    doc.addPage();
  }

  // Section Header Card
  const categoryText = (section.category || 'General Operations').toUpperCase();
  const rolesText = (section.roles || ['all']).map(r => r.replace('_', ' ')).join(', ');

  doc.fillColor(COLORS.primary).fontSize(9).font('Helvetica-Bold')
     .text(`CATEGORY: ${categoryText}  |  ROLES: ${rolesText.toUpperCase()}`, 40, doc.y);
  
  doc.moveDown(0.3);
  doc.fillColor(COLORS.textDark).fontSize(16).font('Helvetica-Bold')
     .text(section.title, 40, doc.y, { width: boxWidth });

  if (section.short_description) {
    doc.moveDown(0.4);
    doc.fillColor(COLORS.textMuted).fontSize(10).font('Helvetica-Oblique')
       .text(section.short_description, 40, doc.y, { width: boxWidth });
  }

  doc.moveDown(0.8);
  doc.strokeColor(COLORS.border).lineWidth(1)
     .moveTo(40, doc.y).lineTo(doc.page.width - 40, doc.y).stroke();
  doc.moveDown(1);

  // Callout Boxes
  if (Array.isArray(section.important_notes) && section.important_notes.length > 0) {
    renderCalloutBox(doc, 'IMPORTANT NOTICES & PERMISSION BOUNDARIES', section.important_notes, COLORS.noteBg, COLORS.noteBorder, COLORS.noteText);
  }

  if (Array.isArray(section.tips) && section.tips.length > 0) {
    renderCalloutBox(doc, 'OPERATIONAL RECOMMENDATIONS & STRATEGIC TIPS', section.tips, COLORS.tipBg, COLORS.tipBorder, COLORS.tipText);
  }

  if (Array.isArray(section.warnings) && section.warnings.length > 0) {
    renderCalloutBox(doc, 'STATUTORY COMPLIANCE & SECURITY WARNINGS', section.warnings, COLORS.warnBg, COLORS.warnBorder, COLORS.warnText);
  }

  // Steps Header
  if (Array.isArray(section.steps) && section.steps.length > 0) {
    if (doc.y + 40 > doc.page.height - 50) {
      doc.addPage();
    }

    doc.fillColor(COLORS.headerBg).fontSize(13).font('Helvetica-Bold')
       .text('STEP-BY-STEP OPERATIONAL PROCEDURES', 40, doc.y);
    doc.moveDown(0.5);

    section.steps.forEach((step, idx) => {
      const stepNum = step.stepNumber || (idx + 1);
      const stepTitle = `${stepNum}. ${step.title || 'Procedure'}`;

      // Calculate approximate height needed for this step
      let stepHeight = 35;
      if (step.action) stepHeight += doc.heightOfString(`Action: ${step.action}`, { width: boxWidth - 15 }) + 4;
      if (step.detail) stepHeight += doc.heightOfString(`Detail: ${step.detail}`, { width: boxWidth - 15 }) + 4;
      if (Array.isArray(step.subSteps)) {
        step.subSteps.forEach(s => {
          stepHeight += doc.heightOfString(`- ${s}`, { width: boxWidth - 25 }) + 3;
        });
      }

      if (doc.y + 50 > doc.page.height - 50) {
        doc.addPage();
      }

      // Step title
      doc.fillColor(COLORS.primary).fontSize(11).font('Helvetica-Bold')
         .text(stepTitle, 40, doc.y, { width: boxWidth });
      doc.moveDown(0.3);

      if (step.action) {
        doc.fillColor(COLORS.textDark).fontSize(9.5).font('Helvetica-Bold')
           .text(`Action: `, 50, doc.y, { continued: true })
           .font('Helvetica')
           .text(step.action, { width: boxWidth - 10 });
        doc.moveDown(0.25);
      }

      if (step.detail) {
        doc.fillColor(COLORS.textDark).fontSize(9.5).font('Helvetica-Bold')
           .text(`Detail: `, 50, doc.y, { continued: true })
           .font('Helvetica')
           .text(step.detail, { width: boxWidth - 10 });
        doc.moveDown(0.25);
      }

      if (Array.isArray(step.subSteps) && step.subSteps.length > 0) {
        doc.moveDown(0.2);
        step.subSteps.forEach(sub => {
          if (doc.y + 20 > doc.page.height - 50) {
            doc.addPage();
          }
          doc.fillColor(COLORS.textDark).fontSize(9).font('Helvetica')
             .text(`•  ${sub}`, 60, doc.y, { width: boxWidth - 20 });
          doc.moveDown(0.2);
        });
      }

      if (Array.isArray(step.tips) && step.tips.length > 0) {
        doc.moveDown(0.2);
        step.tips.forEach(tp => {
          if (doc.y + 20 > doc.page.height - 50) {
            doc.addPage();
          }
          doc.fillColor(COLORS.tipText).fontSize(8.5).font('Helvetica-Oblique')
             .text(`Tip: ${tp}`, 60, doc.y, { width: boxWidth - 20 });
          doc.moveDown(0.2);
        });
      }

      doc.moveDown(0.6);
    });
  }

  // Related Modules
  if (Array.isArray(section.related_modules) && section.related_modules.length > 0) {
    if (doc.y + 40 > doc.page.height - 50) {
      doc.addPage();
    }
    doc.fillColor(COLORS.textDark).fontSize(10).font('Helvetica-Bold')
       .text('ASSOCIATED CAMPAIGN OS MODULES:', 40, doc.y);
    doc.moveDown(0.2);
    const modulesText = section.related_modules.map(m => m.label || m.id).join('  •  ');
    doc.fillColor(COLORS.primary).fontSize(9).font('Helvetica')
       .text(modulesText, 40, doc.y, { width: boxWidth });
    doc.moveDown(0.8);
  }
}

/**
 * Stream Single Manual PDF directly to Response
 */
export function buildSingleManualPdf(section, res) {
  const doc = new PDFDocument({ margin: 40, bufferPages: true, autoFirstPage: true });

  const safeFilename = (section.title || 'User_Manual').replace(/[^a-zA-Z0-9_-]/g, '_');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}.pdf"`);

  doc.pipe(res);

  // Document Header
  renderDocumentHeader(doc, section.title, `Category: ${section.category || 'Campaign Manual'} | Generated: ${new Date().toLocaleDateString()}`);

  // Section Content
  renderSectionContent(doc, section, true);

  // Add Page Numbers
  const pages = doc.bufferedPageRange();
  for (let i = 0; i < pages.count; i++) {
    doc.switchToPage(i);
    doc.fontSize(8).font('Helvetica').fillColor(COLORS.textMuted);
    doc.text(
      `AI Election Campaign OS • ${section.title} • Page ${i + 1} of ${pages.count}`,
      40,
      doc.page.height - 25,
      { align: 'center', width: doc.page.width - 80 }
    );
  }

  doc.end();
}

/**
 * Stream All Accessible Manuals PDF directly to Response
 */
export function buildAllManualsPdf(sections, userRole, res) {
  const doc = new PDFDocument({ margin: 40, bufferPages: true, autoFirstPage: true });

  const roleLabel = (userRole || 'All Roles').replace('_', ' ').toUpperCase();
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="AI_Election_Campaign_OS_User_Manuals_${userRole || 'All'}.pdf"`);

  doc.pipe(res);

  // Cover & Master Title Header
  renderDocumentHeader(
    doc,
    'AI Election Campaign OS — Complete Operational User Manual Directory',
    `Role Scope: ${roleLabel} | Accessible Guides: ${sections.length} | Generated: ${new Date().toLocaleDateString()}`
  );

  // Master Table of Contents Page
  doc.fillColor(COLORS.headerBg).fontSize(13).font('Helvetica-Bold')
     .text('MASTER TABLE OF CONTENTS', 40, doc.y);
  doc.moveDown(0.5);

  const boxWidth = doc.page.width - 80;

  sections.forEach((s, idx) => {
    if (doc.y + 25 > doc.page.height - 50) {
      doc.addPage();
    }
    const cat = (s.category || 'General').toUpperCase();
    doc.fillColor(COLORS.primary).fontSize(9.5).font('Helvetica-Bold')
       .text(`${idx + 1}. ${s.title}`, 45, doc.y, { width: boxWidth - 100, continued: true })
       .font('Helvetica').fillColor(COLORS.textMuted)
       .text(` [${cat}]`, { align: 'right' });
    doc.moveDown(0.35);
  });

  doc.moveDown(1);

  // Render each section sequentially
  sections.forEach((section, idx) => {
    renderSectionContent(doc, section, false);
  });

  // Add Page Numbers
  const pages = doc.bufferedPageRange();
  for (let i = 0; i < pages.count; i++) {
    doc.switchToPage(i);
    doc.fontSize(8).font('Helvetica').fillColor(COLORS.textMuted);
    doc.text(
      `AI Election Campaign OS • Operational Manual Directory • Page ${i + 1} of ${pages.count}`,
      40,
      doc.page.height - 25,
      { align: 'center', width: doc.page.width - 80 }
    );
  }

  doc.end();
}
