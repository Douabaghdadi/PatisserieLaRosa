"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { API_URL } from '@/lib/api';
import { DeliveryNoteOrder, downloadDeliveryNote } from '@/lib/deliveryNote';

function OrderSuccessContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  // Derive orderRef directly from searchParams without setState
  const orderRef = searchParams.get("ref") || "";
  const [order, setOrder] = useState<DeliveryNoteOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);

  useEffect(() => {
    const orderId = searchParams.get("id");
    if (!orderRef) {
      router.push("/");
      return;
    }
    
    const token = localStorage.getItem("token");
    setIsGuest(!token);

    // Gardée par la page de commande : un invité ne peut pas la relire depuis le serveur
    try {
      const lastOrder = JSON.parse(sessionStorage.getItem("lastOrder") ?? "null");
      if (lastOrder && lastOrder._id === orderId) {
        setOrder(lastOrder);
        setIsLoading(false);
        return;
      }
    } catch {
      // Données illisibles : on passe par le serveur
    }

    if (orderId && token) {
      fetch(`${API_URL}/orders/${orderId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => (res.ok ? res.json() : null))
        .then(data => {
          setOrder(data);
          setIsLoading(false);
        })
        .catch(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, [searchParams, router, orderRef]);

  if (isLoading) {
    return (
      <div style={{ marginTop: "160px", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="spinner-grow" style={{ color: "#db2777" }} role="status">
          <span className="visually-hidden">Chargement...</span>
        </div>
      </div>
    );
  }

  return (
    <div style={{ marginTop: "160px", backgroundColor: "#fafbfc", minHeight: "100vh", paddingBottom: "80px" }}>
      <div className="container py-5">
        <div style={{ maxWidth: "600px", margin: "0 auto", textAlign: "center" }}>
          <div style={{ width: "90px", height: "90px", borderRadius: "50%", background: "linear-gradient(135deg, #38a169 0%, #48bb78 100%)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 25px", boxShadow: "0 15px 40px rgba(56,161,105,0.25)" }}>
            <i className="fas fa-check" style={{ fontSize: "40px", color: "white" }}></i>
          </div>
          
          <h1 style={{ fontSize: "32px", fontWeight: "700", color: "#db2777", marginBottom: "12px" }}>
            Commande enregistrée !
          </h1>
          
          <p style={{ fontSize: "15px", color: "#6b7280", marginBottom: "30px", lineHeight: "1.6" }}>
            Merci pour votre commande. Nous avons bien reçu votre demande et nous la traitons dans les plus brefs délais.
          </p>
          
          <div style={{ backgroundColor: "white", borderRadius: "16px", padding: "30px", boxShadow: "0 2px 15px rgba(0,0,0,0.04)", border: "1px solid #e5e7eb", marginBottom: "25px" }}>
            <div style={{ marginBottom: "20px" }}>
              <span style={{ fontSize: "13px", color: "#6b7280", display: "block", marginBottom: "8px" }}>
                Référence de commande
              </span>
              <div style={{ display: "inline-block", padding: "10px 20px", backgroundColor: "#fdf2f8", borderRadius: "10px", border: "2px dashed #db2777" }}>
                <span style={{ fontSize: "20px", fontWeight: "800", color: "#db2777", letterSpacing: "1px" }}>
                  #{orderRef}
                </span>
              </div>
            </div>
            
            <div style={{ borderTop: "2px solid #f3f4f6", paddingTop: "20px", marginTop: "20px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px", textAlign: "left" }}>
                <div style={{ padding: "16px", backgroundColor: "#fafbfc", borderRadius: "10px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
                    <i className="fas fa-money-bill-wave" style={{ fontSize: "16px", color: "#db2777" }}></i>
                    <span style={{ fontSize: "13px", fontWeight: "600", color: "#1a1a1a" }}>
                      Paiement à la livraison
                    </span>
                  </div>
                  <p style={{ fontSize: "12px", color: "#6b7280", margin: 0, lineHeight: "1.5" }}>
                    En espèces, à la réception
                  </p>
                </div>
                
                <div style={{ padding: "16px", backgroundColor: "#fafbfc", borderRadius: "10px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
                    <i className="fas fa-list-alt" style={{ fontSize: "16px", color: "#db2777" }}></i>
                    <span style={{ fontSize: "13px", fontWeight: "600", color: "#1a1a1a" }}>
                      Suivi
                    </span>
                  </div>
                  <p style={{ fontSize: "12px", color: "#6b7280", margin: 0, lineHeight: "1.5" }}>
                    {isGuest ? 'Conservez votre référence de commande' : 'Statut visible dans « Mes commandes »'}
                  </p>
                </div>
              </div>
            </div>
          </div>
          
          <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
            {order && <button
              onClick={() => downloadDeliveryNote(order)}
              style={{ padding: "12px 28px", background: "linear-gradient(135deg, #38a169 0%, #48bb78 100%)", color: "white", textDecoration: "none", borderRadius: "10px", fontSize: "14px", fontWeight: "700", boxShadow: "0 6px 18px rgba(56,161,105,0.25)", display: "inline-flex", alignItems: "center", gap: "8px", border: "none", cursor: "pointer" }}
            >
              <i className="fas fa-download"></i>
              Télécharger bon de livraison
            </button>}
            <Link 
              href={isGuest ? '/register' : '/client/orders'}
              style={{ padding: "12px 28px", background: "linear-gradient(135deg, #ec4899 0%, #db2777 100%)", color: "white", textDecoration: "none", borderRadius: "10px", fontSize: "14px", fontWeight: "700", boxShadow: "0 6px 18px rgba(236,72,153,0.25)", display: "inline-block", border: "none", cursor: "pointer" }}
            >
              {isGuest ? 'Créer un compte' : 'Voir mes commandes'}
            </Link>
            <Link 
              href="/" 
              style={{ padding: "12px 28px", backgroundColor: "white", color: "#db2777", textDecoration: "none", borderRadius: "10px", fontSize: "14px", fontWeight: "700", border: "2px solid #db2777", display: "inline-block", cursor: "pointer" }}
            >
              Continuer mes achats
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}


export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="spinner-border" style={{ color: '#ec4899' }} /></div>}>
      <OrderSuccessContent />
    </Suspense>
  );
}
