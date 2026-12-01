import React, { useState } from 'react';
import './Tickets.css';
import { useEventos } from '../../hooks/useEventos';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';
import { useAuth } from '../../context/AuthContext';

// UI Components
import Skeleton from '../../components/UI/Skeleton/Skeleton';
import PurchaseAlertModal, {
  INITIAL_PURCHASE_ALERT,
  PurchaseAlertState,
  buildAuthRequiredAlert,
  buildPurchaseErrorAlert,
} from '../../components/UI/PurchaseAlertModal/PurchaseAlertModal';

// Global Components
import TicketTierCard from '../../components/Cards/TicketTierCard/TicketTierCard';
import SEO from '../../components/SEO/SEO';
import { safeRedirectToCheckout } from '../../utils/security';

const Tickets = () => {
  const navigate = useNavigate();
  const { isLogged } = useAuth();
  const { eventos, loading, error } = useEventos();
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [purchaseAlert, setPurchaseAlert] = useState<PurchaseAlertState>(INITIAL_PURCHASE_ALERT);

  const handleBuy = async (eventoId: number, tipoId: number, cantidad: number) => {
    if (!isLogged) {
      setPurchaseAlert(buildAuthRequiredAlert(false));
      return;
    }

    try {
      setProcessingId(tipoId);
      const response = await api.post('api/ventas/comprar', {
        items: [
          {
            tipoEntradaId: tipoId,
            cantidad: cantidad
          }
        ]
      });

      const checkoutUrl = response.data?.checkoutUrl
        || response.data?.init_point
        || response.data?.sandbox_init_point
        || response.data?.sandboxInitPoint;

      const redirected = safeRedirectToCheckout(checkoutUrl);
      if (!redirected) {
        setPurchaseAlert({
          isOpen: true,
          type: 'error',
          title: 'No se pudo iniciar el pago',
          reason: 'El sistema no recibió un enlace de pago válido desde Mercado Pago.',
          detail: 'No se realizó ningún cobro. Intentá nuevamente o contactá al soporte.',
        });
      }
    } catch (err: any) {
      setPurchaseAlert(buildPurchaseErrorAlert(err, isLogged));
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <div className="tickets-page">
        <header className="tickets-header">
          <Skeleton height={50} width="40%" className="mb-4 mx-auto" />
          <Skeleton height={20} width="60%" className="mx-auto" />
        </header>
        <div className="event-selection-grid">
          <Skeleton height={400} width="100%" className="mb-4" />
          <Skeleton height={400} width="100%" className="mb-4" />
          <Skeleton height={400} width="100%" />
        </div>
      </div>
    );
  }

  if (error) return <div className="error-container">{error}</div>;

  return (
    <div className="tickets-page">
      <SEO
        title="Entradas"
        description="Asegurá tu lugar en las mejores fiestas y eventos exclusivos con NochePass. Comprá tus entradas oficiales de forma rápida y segura."
        keywords="entradas, tickets, fiestas, boliches, NochePass, comprar entradas"
      />
      <header className="tickets-header">
        <h1>ASEGURA TU <span>PRÓXIMA NOCHE</span></h1>
        <p>Selecciona tu entrada para los eventos más exclusivos de salsa</p>
      </header>

      <div className="events-buy-list">
        {eventos.length > 0 ? (
          eventos.map(evento => (
            <section key={evento.id} className="event-buy-section">
              <div className="event-buy-header">
                <div className="event-info-main">
                  <span className="event-city">{evento.ciudad} • {evento.lugar}</span>
                  <h2>{evento.titulo}</h2>
                  <span className="event-date">FECHA: {new Date(evento.fecha).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase()}</span>
                </div>
              </div>

              <div className="tiers-grid">
                {evento.tiposTickets && evento.tiposTickets.length > 0 ? (() => {
                  const activeTiers = evento.tiposTickets.filter(t => t.activo !== false);
                  if (activeTiers.length === 0) {
                    return (
                      <div className="no-tiers">
                        <p>Tickets agotados para este evento.</p>
                      </div>
                    );
                  }
                  const sortedTiers = [...activeTiers].sort((a, b) => (a.precio || 0) - (b.precio || 0));
                  const activeTierId = sortedTiers.find(t => t.stockDisponible > 0)?.id;

                  return sortedTiers.map(tier => (
                    <TicketTierCard
                      key={tier.id}
                      tier={tier}
                      isActive={tier.id === activeTierId}
                      isProcessing={processingId === tier.id}
                      onBuy={(tierId, quantity) => handleBuy(evento.id, tierId, quantity)}
                    />
                  ));
                })() : (
                  <div className="no-tiers">
                    <p>Tickets agotados para este evento.</p>
                  </div>
                )}
              </div>
            </section>
          ))
        ) : (
          <p className="no-events">No hay eventos disponibles por el momento.</p>
        )}
      </div>
      <PurchaseAlertModal
        alert={purchaseAlert}
        onClose={() => setPurchaseAlert(INITIAL_PURCHASE_ALERT)}
        onGoToLogin={() => {
          setPurchaseAlert(INITIAL_PURCHASE_ALERT);
          navigate('/login');
        }}
        onGoToRegister={() => {
          setPurchaseAlert(INITIAL_PURCHASE_ALERT);
          navigate('/registro');
        }}
      />
    </div>
  );
};

export default Tickets;
