import { money, dateTime } from '../utils/format.js';

export default function Receipt({ sale }) {
  if (!sale) return null;

  const currency = sale.business?.currencySymbol || 'KSh';

  return (
    <div id="receipt" className="bg-white text-black p-4 w-full max-w-[320px] mx-auto font-mono text-xs">
      <div className="text-center mb-2">
        {sale.business?.logo && (
          <img src={sale.business.logo} alt="Logo" className="h-12 mx-auto mb-1" />
        )}
        <h1 className="font-bold text-base">{sale.business?.name}</h1>
        {sale.business?.address && <p>{sale.business.address}</p>}
        {sale.business?.phone && <p>Tel: {sale.business.phone}</p>}
        {sale.business?.kraPin && <p>PIN: {sale.business.kraPin}</p>}
      </div>

      <div className="border-t border-dashed border-black py-1 mb-1">
        <p>Receipt: {sale.receiptNumber}</p>
        <p>Date: {dateTime(sale.createdAt)}</p>
        <p>Cashier: {sale.user?.fullName}</p>
        {sale.customer?.name && <p>Customer: {sale.customer.name}</p>}
        <p>Branch: {sale.branch?.name}</p>
      </div>

      <table className="w-full border-t border-dashed border-black pt-1">
        <thead>
          <tr className="border-b border-dashed border-black">
            <th className="text-left py-1">Item</th>
            <th className="text-right">Qty</th>
            <th className="text-right">Price</th>
            <th className="text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {sale.items.map((item) => (
            <tr key={item.id}>
              <td className="py-0.5">{item.productName}</td>
              <td className="text-right">{Number(item.quantity)}</td>
              <td className="text-right">{money(item.unitPrice, currency)}</td>
              <td className="text-right">{money(item.lineTotal, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="border-t border-dashed border-black mt-1 pt-1 space-y-0.5">
        <div className="flex justify-between"><span>Subtotal</span><span>{money(sale.subtotal, currency)}</span></div>
        {Number(sale.discountAmount) > 0 && (
          <div className="flex justify-between"><span>Discount</span><span>-{money(sale.discountAmount, currency)}</span></div>
        )}
        {Number(sale.taxAmount) > 0 && (
          <div className="flex justify-between"><span>Tax</span><span>{money(sale.taxAmount, currency)}</span></div>
        )}
        <div className="flex justify-between font-bold text-sm border-t border-black pt-1 mt-1">
          <span>TOTAL</span><span>{money(sale.totalAmount, currency)}</span>
        </div>
      </div>

      <div className="border-t border-dashed border-black mt-1 pt-1 space-y-0.5">
        {sale.payments.map((p) => (
          <div key={p.id} className="flex justify-between">
            <span>{p.method}{p.reference ? ` (${p.reference})` : ''}</span>
            <span>{money(p.amount, currency)}</span>
          </div>
        ))}
        {Number(sale.changeAmount) > 0 && (
          <div className="flex justify-between"><span>Change</span><span>{money(sale.changeAmount, currency)}</span></div>
        )}
        {Number(sale.balanceDue) > 0 && (
          <div className="flex justify-between font-bold"><span>Balance Due</span><span>{money(sale.balanceDue, currency)}</span></div>
        )}
      </div>

      <div className="text-center mt-2 pt-2 border-t border-dashed border-black">
        <p className="font-bold">Thank you!</p>
        <p className="text-[10px] mt-1">Powered by StockMaster POS</p>
      </div>
    </div>
  );
}

// Print helper
export function printReceipt() {
  const receipt = document.getElementById('receipt');
  if (!receipt) return;

  const printWindow = window.open('', '_blank', 'width=400,height=600');
  const styles = Array.from(document.styleSheets)
    .map((sheet) => {
      try {
        return Array.from(sheet.cssRules).map((rule) => rule.cssText).join('');
      } catch {
        return '';
      }
    })
    .join('');

  printWindow.document.write(`
    <html>
      <head>
        <title>Receipt</title>
        <style>${styles}</style>
        <style>
          @media print { body { margin: 0; padding: 0; } }
          body { font-family: 'Courier New', monospace; }
        </style>
      </head>
      <body>${receipt.outerHTML}</body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => {
    printWindow.print();
    printWindow.close();
  }, 250);
}