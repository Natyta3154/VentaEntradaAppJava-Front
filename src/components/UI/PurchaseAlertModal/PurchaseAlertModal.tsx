import React, { useEffect } from 'react';
import { Lock, AlertTriangle, LogIn, UserPlus, X } from 'lucide-react';
import './PurchaseAlertModal.css';

export type PurchaseAlertType = 'auth' | 'error';

export interface PurchaseAlertState {
  isOpen: boolean;
  type: PurchaseAlertType;
  title: string;
  reason: string;
  detail?: string;
}

export const INITIAL_PURCHASE_ALERT: PurchaseAlertState = {
  isOpen: false,
  type: 'auth',
  title: '',
  reason: '',
};

export const buildAuthRequiredAlert = (expired = false): PurchaseAlertState => ({
  isOpen: true,
  type: 'auth',
  title: expired ? 'Tu sesión expiró' : 'Iniciá sesión para comprar',
  reason: expired
    ? 'No se pudo completar la compra porque tu sesión expiró o dejó de ser válida.'
    : 'No se pudo realizar la compra porque no iniciaste sesión en tu cuenta.',
  detail:
    'Necesitamos asociar las entradas a tu usuario para generarte los códigos QR y enviártelos a tu perfil.',
});

export const buildPurchaseErrorAlert = (err: any, isLogged = false): PurchaseAlertState => {
  const status = err?.response?.status;
  const backendMessage =
    err?.response?.data?.mensaje ||
    err?.response?.data?.message ||
    (typeof err?.response?.data === 'string' ? err.response.data : undefined);

  if (status === 401 || (status === 403 && !isLogged)) {
    return buildAuthRequiredAlert(isLogged);
  }

  if (status === 403) {
    return {
      isOpen: true,
      type: 'auth',
      title: 'Iniciá sesión nuevamente',
      reason:
        backendMessage ||
        'No se pudo realizar la compra porque tu sesión expiró o no tiene permisos activos.',
      detail: 'Volvé a iniciar sesión para continuar con la compra de tus entradas.',
    };
  }

  if (!err?.response) {
    return {
      isOpen: true,
      type: 'error',
      title: 'No se pudo realizar la compra',
      reason: 'No pudimos conectarnos con el servidor de pagos.',
      detail: 'Verificá tu conexión a internet e intentá nuevamente en unos segundos.',
    };
  }

  if (status === 400 || status === 409) {
    return {
      isOpen: true,
      type: 'error',
      title: 'No se pudo realizar la compra',
      reason:
        backendMessage ||
        'No hay stock suficiente o la cantidad seleccionada supera el límite permitido.',
      detail: 'Revisá la disponibilidad de la entrada o probá con otra cantidad.',
    };
  }

  return {
    isOpen: true,
    type: 'error',
    title: 'No se pudo realizar la compra',
    reason:
      backendMessage ||
      'Ocurrió un problema interno en el servidor al generar el enlace de pago.',
    detail: 'No se realizó ningún cobro. Intentá nuevamente en unos instantes.',
  };
};

interface PurchaseAlertModalProps {
  alert: PurchaseAlertState;
  onClose: () => void;
  onGoToLogin: () => void;
  onGoToRegister: () => void;
}

const PurchaseAlertModal: React.FC<PurchaseAlertModalProps> = ({
  alert,
  onClose,
  onGoToLogin,
  onGoToRegister,
}) => {
  useEffect(() => {
    if (!alert.isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [alert.isOpen, onClose]);

  if (!alert.isOpen) return null;

  const isAuth = alert.type === 'auth';

  return (
    <div
      className="purchase-alert-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="purchase-alert-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`purchase-alert-card ${isAuth ? 'is-auth' : 'is-error'}`}>
        <button
          type="button"
          className="purchase-alert-close"
          onClick={onClose}
          aria-label="Cerrar aviso"
        >
          <X size={20} />
        </button>

        <div className={`purchase-alert-icon-ring ${isAuth ? 'is-auth' : 'is-error'}`}>
          {isAuth ? <Lock size={34} /> : <AlertTriangle size={34} />}
        </div>

        <span className={`purchase-alert-badge ${isAuth ? 'is-auth' : 'is-error'}`}>
          {isAuth ? 'SESIÓN REQUERIDA' : 'COMPRA NO COMPLETADA'}
        </span>

        <h3 id="purchase-alert-title" className="purchase-alert-title">
          {alert.title}
        </h3>

        <div className={`purchase-alert-reason-box ${isAuth ? 'is-auth' : 'is-error'}`}>
          <span className="purchase-alert-reason-label">Motivo:</span>
          <p className="purchase-alert-reason-text">{alert.reason}</p>
          {alert.detail && (
            <p className="purchase-alert-detail-text">{alert.detail}</p>
          )}
        </div>

        {isAuth ? (
          <div className="purchase-alert-actions">
            <button
              type="button"
              className="purchase-alert-btn-primary"
              onClick={onGoToLogin}
            >
              <LogIn size={18} />
              INICIAR SESIÓN AHORA
            </button>

            <button
              type="button"
              className="purchase-alert-btn-secondary"
              onClick={onGoToRegister}
            >
              <UserPlus size={18} />
              CREAR CUENTA GRATIS
            </button>

            <button
              type="button"
              className="purchase-alert-btn-ghost"
              onClick={onClose}
            >
              Volver a los eventos
            </button>
          </div>
        ) : (
          <div className="purchase-alert-actions">
            <button
              type="button"
              className="purchase-alert-btn-error"
              onClick={onClose}
            >
              ENTENDIDO
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PurchaseAlertModal;
