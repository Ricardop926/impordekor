import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

const formatCOP = (val) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0
  }).format(val || 0);

const formatFecha = (fecha) =>
  new Date(fecha).toLocaleDateString('es-CO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

// ─────────────────────────────────────────────────────────────────────────────
// RECIBO DE VENTA — se genera automático al confirmar cada venta
// ─────────────────────────────────────────────────────────────────────────────
export const generarReciboPDF = (pedido) => {
  try {
    const doc = new jsPDF({ unit: 'mm', format: 'a5' });
    const ancho = doc.internal.pageSize.getWidth();

    // ── Encabezado naranja ──────────────────────────────────────────────────
    doc.setFillColor(249, 115, 22);
    doc.rect(0, 0, ancho, 28, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(17);
    doc.setFont('helvetica', 'bold');
    doc.text('CocoToons', ancho / 2, 12, { align: 'center' });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('Recibo de Venta', ancho / 2, 21, { align: 'center' });

    // ── Datos del recibo ────────────────────────────────────────────────────
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');

    const recibo = pedido._id?.slice(-6).toUpperCase() || '------';
    doc.text(`Recibo #: ${recibo}`,                    12, 36);
    doc.text(`Fecha:    ${formatFecha(pedido.fecha)}`, 12, 42);
    doc.text(`Cliente:  ${pedido.nombreCliente || 'Cliente General'}`, 12, 48);
    if (pedido.telefonoCliente) {
      doc.text(`Tel:      ${pedido.telefonoCliente}`, 12, 54);
    }

    doc.setFont('helvetica', 'bold');
    doc.text(`Pago: ${pedido.metodoPago}`, ancho - 12, 42, { align: 'right' });

    // ── Línea separadora ────────────────────────────────────────────────────
    doc.setDrawColor(249, 115, 22);
    doc.setLineWidth(0.4);
    const startY = pedido.telefonoCliente ? 58 : 52;
    doc.line(12, startY, ancho - 12, startY);

    // ── Tabla de productos ──────────────────────────────────────────────────
    const filas = pedido.items.map(i => {
      let descText = '—';
      if (i.descuentoTipo === 'porcentaje' && i.descuentoValor > 0) {
        descText = `${i.descuentoValor}%`;
      } else if (i.descuentoTipo === 'monto' && i.descuentoValor > 0) {
        descText = formatCOP(i.descuentoValor);
      }
      return [
        `${i.nombreProducto}${i.color ? ` (${i.color})` : ''}`,
        `T.${i.talla}`,
        i.cantidad,
        formatCOP(i.precioUnitario),
        descText,
        formatCOP(i.subtotal)
      ];
    });

    autoTable(doc, {
      startY: startY + 4,
      head: [['Producto', 'Talla', 'Cant.', 'Precio', 'Desc.', 'Total']],
      body: filas,
      headStyles: {
        fillColor: [249, 115, 22],
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 8
      },
      bodyStyles: { fontSize: 8 },
      columnStyles: {
        0: { cellWidth: 42 },
        1: { cellWidth: 16, halign: 'center' },
        2: { cellWidth: 12, halign: 'center' },
        3: { cellWidth: 24, halign: 'right' },
        4: { cellWidth: 18, halign: 'right' },
        5: { cellWidth: 24, halign: 'right' }
      },
      margin: { left: 12, right: 12 }
    });

    let y = doc.lastAutoTable.finalY + 5;

    // ── Descuento global ────────────────────────────────────────────────────
    if (pedido.descuentoGlobalMonto > 0) {
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text('Subtotal:', ancho - 50, y);
      doc.text(formatCOP(pedido.subtotalBruto), ancho - 12, y, { align: 'right' });
      y += 6;

      doc.setTextColor(200, 50, 50);
      doc.text('Descuento:', ancho - 50, y);
      doc.text(`− ${formatCOP(pedido.descuentoGlobalMonto)}`, ancho - 12, y, { align: 'right' });
      y += 6;
    }

    // ── Total final ─────────────────────────────────────────────────────────
    doc.setFillColor(249, 115, 22);
    doc.rect(12, y, ancho - 24, 11, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('TOTAL:', 16, y + 7.5);
    doc.text(formatCOP(pedido.totalFinal), ancho - 14, y + 7.5, { align: 'right' });

    y += 18;

    // ── Notas ───────────────────────────────────────────────────────────────
    if (pedido.notas) {
      doc.setTextColor(100, 100, 100);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(`Nota: ${pedido.notas}`, 12, y, { maxWidth: ancho - 24 });
      y += 8;
    }

    // ── Pie de página ───────────────────────────────────────────────────────
    doc.setFontSize(8);
    doc.setTextColor(180, 180, 180);
    doc.text('¡Gracias por tu compra!', ancho / 2, y + 6, { align: 'center' });

    // ── Guardar ─────────────────────────────────────────────────────────────
    doc.save(`recibo-${recibo}.pdf`);
  } catch (error) {
    console.error('Error al generar recibo PDF:', error);
    alert('Error al generar el recibo: ' + error.message);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// EXPORTAR A EXCEL — desde el historial de ventas
// ─────────────────────────────────────────────────────────────────────────────
export const exportarReporteExcel = (pedidos) => {
  try {
    // Hoja 1: Resumen por venta
    const resumen = pedidos.map(p => ({
      'Fecha':           new Date(p.fecha).toLocaleDateString('es-CO'),
      'Recibo':          p._id?.slice(-6).toUpperCase(),
      'Cliente':         p.nombreCliente || 'Cliente General',
      'Teléfono':        p.telefonoCliente || '',
      'Método de pago':  p.metodoPago,
      'Pares vendidos':  p.items.reduce((s, i) => s + i.cantidad, 0),
      'Subtotal':        p.subtotalBruto,
      'Descuento':       p.descuentoGlobalMonto || 0,
      'Total':           p.totalFinal,
      'Costo total':     p.totalCosto,
      'Ganancia':        p.totalGanancia,
      'Estado':          p.estado,
      'Notas':           p.notas || ''
    }));

    // Hoja 2: Detalle por ítem
    const detalle = [];
    pedidos.forEach(p => {
      p.items.forEach(i => {
        detalle.push({
          'Fecha':          new Date(p.fecha).toLocaleDateString('es-CO'),
          'Recibo':         p._id?.slice(-6).toUpperCase(),
          'Cliente':        p.nombreCliente || 'Cliente General',
          'Producto':       i.nombreProducto,
          'Talla':          i.talla,
          'Color':          i.color || '',
          'Categoría':      i.categoria,
          'Cantidad':       i.cantidad,
          'Precio unitario': i.precioUnitario,
          'Desc. tipo':     i.descuentoTipo,
          'Desc. valor':    i.descuentoValor,
          'Precio final':   i.precioFinal,
          'Subtotal':       i.subtotal,
          'Costo unitario': i.costoUnitario,
          'Ganancia ítem':  i.gananciaItem,
          'Método pago':    p.metodoPago,
          'Estado venta':   p.estado
        });
      });
    });

    const wb = XLSX.utils.book_new();

    const wsResumen = XLSX.utils.json_to_sheet(resumen);
    const wsDetalle = XLSX.utils.json_to_sheet(detalle);

    // Ancho de columnas automático
    wsResumen['!cols'] = Object.keys(resumen[0] || {}).map(() => ({ wch: 18 }));
    wsDetalle['!cols'] = Object.keys(detalle[0] || {}).map(() => ({ wch: 18 }));

    XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen ventas');
    XLSX.utils.book_append_sheet(wb, wsDetalle, 'Detalle por ítem');

    const fecha = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `ventas-zapatos-${fecha}.xlsx`);
  } catch (error) {
    console.error('Error al exportar Excel:', error);
    alert('Error al generar el Excel: ' + error.message);
  }
};