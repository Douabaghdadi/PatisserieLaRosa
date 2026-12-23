import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getOrderItemName } from './cart';

export interface DeliveryNoteOrder {
  _id: string;
  items: { product?: { name?: string } | null; name?: string; flavor?: string; quantity: number; price: number }[];
  totalAmount: number;
  paymentMethod: string;
  createdAt: string;
  shippingAddress: { fullName: string; phone: string; address: string; city: string; postalCode: string };
}

export const downloadDeliveryNote = async (order: DeliveryNoteOrder) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const orderRef = order._id.slice(-8).toUpperCase();
  
  // Couleurs du site
  const primaryBlue = [30, 41, 59];
  const accentRed = [219, 39, 119];
  const lightGray = [248, 249, 250];
  const darkText = [26, 26, 26];
  const grayText = [107, 114, 128];

  // Charger le logo
  const loadImage = (url: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = () => resolve("");
      img.src = url;
    });
  };

  const logoData = await loadImage("/img/logo-la-rosa.png");

  // En-tête
  doc.setFillColor(accentRed[0], accentRed[1], accentRed[2]);
  doc.rect(0, 0, pageWidth, 8, 'F');
  
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 8, pageWidth, 35, 'F');
  
  if (logoData) {
    doc.addImage(logoData, 'PNG', 15, 12, 45, 25);
  }
  
  doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.roundedRect(pageWidth - 75, 15, 60, 22, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("BON DE LIVRAISON", pageWidth - 45, 28, { align: "center" });
  
  doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.setLineWidth(0.5);
  doc.line(15, 45, pageWidth - 15, 45);

  // Informations
  const infoY = 55;
  
  doc.setFillColor(lightGray[0], lightGray[1], lightGray[2]);
  doc.roundedRect(15, infoY, 85, 45, 3, 3, 'F');
  
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("COMMANDE", 20, infoY + 10);
  
  doc.setTextColor(darkText[0], darkText[1], darkText[2]);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(`Référence:`, 20, infoY + 20);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(accentRed[0], accentRed[1], accentRed[2]);
  doc.text(`#${orderRef}`, 50, infoY + 20);
  
  doc.setTextColor(darkText[0], darkText[1], darkText[2]);
  doc.setFont("helvetica", "normal");
  doc.text(`Date:`, 20, infoY + 28);
  doc.text(new Date(order.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' }), 50, infoY + 28);
  
  doc.text(`Paiement:`, 20, infoY + 36);
  doc.text(order.paymentMethod === 'card' ? 'Carte bancaire' : 'À la livraison', 50, infoY + 36);
  
  doc.setFillColor(lightGray[0], lightGray[1], lightGray[2]);
  doc.roundedRect(105, infoY, 90, 45, 3, 3, 'F');
  
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("LIVRAISON", 110, infoY + 10);
  
  doc.setTextColor(darkText[0], darkText[1], darkText[2]);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text(order.shippingAddress.fullName, 110, infoY + 20);
  doc.setFont("helvetica", "normal");
  doc.text(order.shippingAddress.address, 110, infoY + 28);
  doc.text(`${order.shippingAddress.postalCode} ${order.shippingAddress.city}`, 110, infoY + 36);
  doc.setTextColor(grayText[0], grayText[1], grayText[2]);
  doc.text(`Tél: ${order.shippingAddress.phone}`, 110, infoY + 44);

  // Tableau des produits
  const tableData = order.items.map(item => [
    getOrderItemName(item),
    item.quantity.toString(),
    `${item.price.toFixed(3)} DT`,
    `${(item.price * item.quantity).toFixed(3)} DT`
  ]);
  
  const subtotal = order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const shipping = order.totalAmount - subtotal;
  
  autoTable(doc, {
    startY: infoY + 55,
    head: [['Désignation', 'Qté', 'Prix unitaire', 'Total']],
    body: tableData,
    headStyles: { 
      fillColor: [primaryBlue[0], primaryBlue[1], primaryBlue[2]], 
      textColor: 255, 
      fontStyle: 'bold',
      fontSize: 9,
      cellPadding: 6
    },
    bodyStyles: { fontSize: 9, cellPadding: 5 },
    alternateRowStyles: { fillColor: [252, 252, 253] },
    styles: { lineColor: [229, 231, 235], lineWidth: 0.1 },
    columnStyles: {
      0: { cellWidth: 85 },
      1: { cellWidth: 20, halign: 'center' },
      2: { cellWidth: 35, halign: 'right' },
      3: { cellWidth: 35, halign: 'right' }
    },
    margin: { left: 15, right: 15 }
  });
  
  const finalY = (doc as any).lastAutoTable.finalY || 150;
  
  // Totaux
  const totalsX = pageWidth - 90;
  
  doc.setFillColor(lightGray[0], lightGray[1], lightGray[2]);
  doc.roundedRect(totalsX - 5, finalY + 5, 80, 35, 3, 3, 'F');
  
  doc.setTextColor(grayText[0], grayText[1], grayText[2]);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text("Sous-total:", totalsX, finalY + 15);
  doc.text(`${subtotal.toFixed(3)} DT`, pageWidth - 20, finalY + 15, { align: "right" });
  
  doc.text("Livraison:", totalsX, finalY + 23);
  doc.text(shipping > 0 ? `${shipping.toFixed(3)} DT` : "Gratuit", pageWidth - 20, finalY + 23, { align: "right" });
  
  doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.line(totalsX, finalY + 27, pageWidth - 15, finalY + 27);
  
  doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("TOTAL TTC:", totalsX, finalY + 35);
  doc.setTextColor(accentRed[0], accentRed[1], accentRed[2]);
  doc.text(`${order.totalAmount.toFixed(3)} DT`, pageWidth - 20, finalY + 35, { align: "right" });

  // Pied de page
  doc.setFillColor(accentRed[0], accentRed[1], accentRed[2]);
  doc.rect(0, pageHeight - 25, pageWidth, 25, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("La Rosa - Pâtisserie & Glace Artisanale", pageWidth / 2, pageHeight - 17, { align: "center" });
  
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text("+216 22 644 528  |  larosa.korba@gmail.com", pageWidth / 2, pageHeight - 10, { align: "center" });
  
  doc.setTextColor(grayText[0], grayText[1], grayText[2]);
  doc.setFontSize(8);
  doc.setFont("helvetica", "italic");
  doc.text("Merci pour votre confiance !", pageWidth / 2, pageHeight - 30, { align: "center" });

  doc.save(`bon-livraison-${orderRef}.pdf`);
};
