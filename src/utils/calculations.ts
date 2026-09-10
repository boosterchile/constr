import * as XLSX from 'xlsx';
import { SupplierQuote, EvaluationWeights, HistoricalPrice, RFQ } from '../types';

export function formatCurrency(amount: number, currency = 'CLP'): string {
  if (currency === 'CLP') {
    return `$${Math.round(amount).toLocaleString('es-CL')}`;
  }
  if (currency === 'UF') {
    return `${amount.toFixed(2)} UF`;
  }
  return `$${amount.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}

export function formatDate(dateString: string): string {
  if (!dateString) return '-';
  const parts = dateString.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
  }
  return dateString;
}

export function calculateRemainingDays(validUntilDate: string): {
  daysRemaining: number;
  status: 'vigente' | 'por_vencer' | 'vencida';
  badgeText: string;
} {
  if (!validUntilDate) {
    return { daysRemaining: 99, status: 'vigente', badgeText: 'Sin vencimiento' };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const target = new Date(validUntilDate);
  target.setHours(0, 0, 0, 0);

  const diffTime = target.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      daysRemaining: diffDays,
      status: 'vencida',
      badgeText: `Venció hace ${Math.abs(diffDays)}d`,
    };
  } else if (diffDays <= 3) {
    return {
      daysRemaining: diffDays,
      status: 'por_vencer',
      badgeText: diffDays === 0 ? '¡Vence HOY!' : `¡Vence en ${diffDays}d!`,
    };
  } else {
    return {
      daysRemaining: diffDays,
      status: 'vigente',
      badgeText: `Vigente (${diffDays} días)`,
    };
  }
}

/**
 * Multi-criteria Decision Engine:
 * Evaluates quotes relative to each other within the same RFQ.
 * - Cost Score: Lower cost gives higher score.
 * - Time Score: Shorter delivery time gives higher score.
 * - Terms Score: 30+ days credit, warranties, certificates give bonus.
 */
export function recalculateQuoteScores(
  quotes: SupplierQuote[],
  weights: EvaluationWeights,
  targetDeliveryDays = 5
): SupplierQuote[] {
  if (quotes.length === 0) return quotes;

  const minPrice = Math.min(...quotes.map((q) => q.totalAmount));
  const maxPrice = Math.max(...quotes.map((q) => q.totalAmount));

  const minDays = Math.min(...quotes.map((q) => q.deliveryDays));
  const maxDays = Math.max(...quotes.map((q) => q.deliveryDays));

  const totalWeight = weights.costWeight + weights.timeWeight + weights.termsWeight;
  const cW = weights.costWeight / totalWeight;
  const tW = weights.timeWeight / totalWeight;
  const termsW = weights.termsWeight / totalWeight;

  const evaluated = quotes.map((quote) => {
    // Cost score: 100 for lowest price, drops proportionally
    let costScore = 100;
    if (maxPrice > minPrice) {
      costScore = Math.max(0, 100 - ((quote.totalAmount - minPrice) / minPrice) * 100 * 1.5);
      costScore = Math.min(100, Math.max(40, costScore));
    }

    // Time score: 100 for lowest delivery days or meeting target
    let timeScore = 100;
    if (maxDays > minDays) {
      timeScore = Math.max(0, 100 - ((quote.deliveryDays - minDays) / Math.max(1, minDays)) * 100 * 0.8);
      timeScore = Math.min(100, Math.max(40, timeScore));
    } else if (quote.deliveryDays > targetDeliveryDays) {
      timeScore = Math.max(50, 100 - (quote.deliveryDays - targetDeliveryDays) * 10);
    }

    // Terms score: based on payment days and warranty
    let termsScore = 80;
    const payment = quote.paymentTerms.toLowerCase();
    if (payment.includes('60') || payment.includes('45')) termsScore += 15;
    else if (payment.includes('30')) termsScore += 10;
    else if (payment.includes('anticipo') || payment.includes('contado')) termsScore -= 15;

    if (quote.warranty && quote.warranty.length > 10) termsScore += 5;
    termsScore = Math.min(100, Math.max(30, termsScore));

    const globalScore = Number((costScore * cW + timeScore * tW + termsScore * termsW).toFixed(1));

    return {
      ...quote,
      scores: {
        costScore: Math.round(costScore),
        timeScore: Math.round(timeScore),
        termsScore: Math.round(termsScore),
        globalScore,
        isRecommended: false,
        badge: quote.scores?.badge,
      },
    };
  });

  // Determine winners
  let bestScore = -1;
  let bestIndex = -1;
  evaluated.forEach((q, idx) => {
    if (q.scores.globalScore > bestScore) {
      bestScore = q.scores.globalScore;
      bestIndex = idx;
    }
  });

  if (bestIndex !== -1) {
    evaluated[bestIndex].scores.isRecommended = true;
    evaluated[bestIndex].scores.badge = 'Mejor Opción Global';
  }

  // Also tag lowest cost and fastest delivery
  const cheapest = [...evaluated].sort((a, b) => a.totalAmount - b.totalAmount)[0];
  const fastest = [...evaluated].sort((a, b) => a.deliveryDays - b.deliveryDays)[0];

  return evaluated.map((q) => {
    if (q.scores.isRecommended) {
      return q;
    }
    if (q.id === cheapest.id) {
      return {
        ...q,
        scores: {
          ...q.scores,
          badge: 'Menor Precio',
        },
      };
    }
    if (q.id === fastest.id && fastest.deliveryDays < cheapest.deliveryDays) {
      return {
        ...q,
        scores: {
          ...q.scores,
          badge: `Entrega Rápida (${fastest.deliveryDays}d)`,
        },
      };
    }
    return q;
  });
}

/**
 * Historical benchmark analysis for a given quote item
 */
export function getHistoricalBenchmark(
  description: string,
  history: HistoricalPrice[]
): {
  averagePrice: number;
  minPrice: number;
  maxPrice: number;
  matchesCount: number;
  lastPurchaseDate?: string;
  lastPurchaseSupplier?: string;
} {
  const normDesc = description.toLowerCase();
  const words = normDesc.split(/\s+/).filter((w) => w.length > 2);

  const matched = history.filter((h) => {
    const hDesc = h.itemDescription.toLowerCase();
    return words.some((word) => hDesc.includes(word));
  });

  if (matched.length === 0) {
    return {
      averagePrice: 0,
      minPrice: 0,
      maxPrice: 0,
      matchesCount: 0,
    };
  }

  const prices = matched.map((m) => m.unitPrice);
  const sum = prices.reduce((acc, p) => acc + p, 0);
  const avg = Math.round(sum / prices.length);
  const min = Math.min(...prices);
  const max = Math.max(...prices);

  const sortedByDate = [...matched].sort((a, b) => b.date.localeCompare(a.date));

  return {
    averagePrice: avg,
    minPrice: min,
    maxPrice: max,
    matchesCount: matched.length,
    lastPurchaseDate: sortedByDate[0].date,
    lastPurchaseSupplier: sortedByDate[0].supplierName,
  };
}

/**
 * Export Comparison Matrix to Excel (.xlsx) with multiple formatted sheets
 */
export function exportComparisonToExcel(rfq: RFQ, quotes: SupplierQuote[]): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Resumen Ejecutivo
  const summaryRows: any[][] = [
    ['CUADRO COMPARATIVO DE COTIZACIONES - EMPRESA CONSTRUCTORA'],
    ['Solicitud:', rfq.code, rfq.title],
    ['Obra / Proyecto:', rfq.projectName],
    ['Presupuesto Estimado:', formatCurrency(rfq.budgetEstimate, rfq.currency)],
    ['Plazo Objetivo de Obra:', `${rfq.targetDeliveryDays} días corridos`],
    ['Fecha de Emisión del Cuadro:', new Date().toLocaleDateString('es-CL')],
    ['Carpeta Drive Asociada:', rfq.driveFolderPath],
    [],
    ['RANKING Y EVALUACIÓN MULTICRITERIO (COSTO VS PLAZO DE ENTREGA)'],
    [
      'Proveedor',
      'RUT',
      'N° Cotización',
      'Monto Total',
      'Plazo Entrega (Días)',
      'Vigencia Oferta',
      'Forma de Pago',
      'Puntaje Costo',
      'Puntaje Plazo',
      'Puntaje Global',
      'Recomendación IA',
    ],
  ];

  quotes.forEach((q) => {
    summaryRows.push([
      q.supplierName,
      q.supplierTaxId,
      q.quoteNumber,
      q.totalAmount,
      q.deliveryDays,
      `${q.daysRemaining} días (${q.validUntil})`,
      q.paymentTerms,
      q.scores.costScore,
      q.scores.timeScore,
      q.scores.globalScore,
      q.scores.isRecommended ? 'MEJOR OPCIÓN RECOMENDADA' : q.scores.badge || '-',
    ]);
  });

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen Comparativo');

  // Sheet 2: Desglose Ítem por Ítem
  const itemHeader = ['Descripción Técnica', 'Cantidad', 'Unidad'];
  quotes.forEach((q) => {
    itemHeader.push(`P. Unitario (${q.supplierName})`);
    itemHeader.push(`Subtotal (${q.supplierName})`);
  });

  const itemRows: any[] = [
    ['MATRIZ DETALLADA DE PRECIOS POR ÍTEM'],
    ['Solicitud:', rfq.code, rfq.title],
    [],
    itemHeader,
  ];

  rfq.itemsRequested.forEach((reqItem) => {
    const row = [reqItem.description, reqItem.quantity, reqItem.unit];
    quotes.forEach((q) => {
      const found = q.items.find(
        (i) =>
          i.description.toLowerCase().includes(reqItem.description.toLowerCase().slice(0, 10)) ||
          reqItem.description.toLowerCase().includes(i.description.toLowerCase().slice(0, 10))
      ) || q.items[0];

      if (found) {
        row.push(found.unitPrice);
        row.push(found.totalPrice);
      } else {
        row.push(0);
        row.push(0);
      }
    });
    itemRows.push(row);
  });

  // Add totals row
  const totalsRow: any[] = ['TOTALES NETO / IVA / TOTAL', '', ''];
  quotes.forEach((q) => {
    totalsRow.push('Total Final:');
    totalsRow.push(q.totalAmount);
  });
  itemRows.push([]);
  itemRows.push(totalsRow);

  const wsItems = XLSX.utils.aoa_to_sheet(itemRows);
  XLSX.utils.book_append_sheet(wb, wsItems, 'Desglose Ítems');

  // Trigger download
  const safeTitle = rfq.code.replace(/[^a-zA-Z0-9_-]/g, '_');
  XLSX.writeFile(wb, `Comparativa_${safeTitle}_${new Date().toISOString().split('T')[0]}.xlsx`);
}
