import * as XLSX from 'xlsx';

export const exportarTodoAExcel = (productos, clientes, pedidos) => {
  try {
    console.log('Iniciando exportación a Excel...');
    
    // Hoja 1: Productos
    const productosData = productos.map(p => ({
      'Nombre': p.nombre,
      'Categoría': p.categoria,
      'Costo': p.costo,
      'Precios Mayorista': p.preciosPorCantidad?.map(pr => 
        `${pr.cantidadMinima}-${pr.cantidadMaxima || '+'}: $${pr.precioMayorista}`
      ).join(' | '),
      'Precios Detal': p.preciosPorCantidad?.map(pr => 
        `${pr.cantidadMinima}-${pr.cantidadMaxima || '+'}: $${pr.precioDetal}`
      ).join(' | ')
    }));

    // Hoja 2: Clientes
    const clientesData = clientes.map(c => ({
      'Nombre': c.nombre,
      'Cédula':c.cedula,
      'Ciudad': c.ciudad,
      'Teléfono': c.telefono,
      'Tipo': c.tipo
    }));

    // Hoja 3: Pedidos
    const pedidosData = pedidos.map(p => ({
      'Fecha': new Date(p.fecha).toLocaleDateString('es-ES'),
      'Cliente': p.nombreCliente,
      'Cédula':p.cedula,
      'Ciudad': p.ciudadCliente,
      'Tipo': p.tipoCliente,
      'Productos': p.items.map(i => `${i.cantidad}x ${i.nombreProducto}`).join(', '),
      'Unidades': p.items.reduce((sum, item) => sum + item.cantidad, 0),
      'Total Costo': p.totalCosto?.toFixed(2),
      'Total Venta': p.totalVenta?.toFixed(2),
      'Ganancia': p.totalGanancia?.toFixed(2),
      'Notas': p.notas || ''
    }));

    // Crear libro de trabajo
    const wb = XLSX.utils.book_new();
    
    // Agregar hojas
    const wsProductos = XLSX.utils.json_to_sheet(productosData);
    const wsClientes = XLSX.utils.json_to_sheet(clientesData);
    const wsPedidos = XLSX.utils.json_to_sheet(pedidosData);
    
    XLSX.utils.book_append_sheet(wb, wsProductos, 'Productos');
    XLSX.utils.book_append_sheet(wb, wsClientes, 'Clientes');
    XLSX.utils.book_append_sheet(wb, wsPedidos, 'Pedidos');

    // Descargar archivo
    XLSX.writeFile(wb, `datos_completos_${new Date().getTime()}.xlsx`);
    console.log('Excel generado correctamente');
  } catch (error) {
    console.error('Error al exportar Excel:', error);
    alert('Error al generar Excel: ' + error.message);
  }
};

export const exportarPedidosAExcel = (pedidos) => {
  try {
    console.log('Iniciando exportación de pedidos a Excel...');
    
    const pedidosData = pedidos.map(p => ({
      'Fecha': new Date(p.fecha).toLocaleDateString('es-ES'),
      'Cliente': p.nombreCliente,
      'Ciudad': p.ciudadCliente,
      'Cédula': p.cedulaCliente,
      'Tipo Cliente': p.tipoCliente,
      'Productos': p.items.map(i => `${i.cantidad}x ${i.nombreProducto}`).join(', '),
      'Total Unidades': p.items.reduce((sum, item) => sum + item.cantidad, 0),
      'Total Costo': `$${p.totalCosto?.toFixed(2)}`,
      'Total Venta': `$${p.totalVenta?.toFixed(2)}`,
      'Ganancia': `$${p.totalGanancia?.toFixed(2)}`,
      'Notas': p.notas || ''
    }));

    const ws = XLSX.utils.json_to_sheet(pedidosData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Pedidos');

    XLSX.writeFile(wb, `pedidos_${new Date().getTime()}.xlsx`);
    console.log('Excel de pedidos generado correctamente');
  } catch (error) {
    console.error('Error al exportar pedidos a Excel:', error);
    alert('Error al generar Excel de pedidos: ' + error.message);
  }
};