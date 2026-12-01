import api from '../api/api';
import { PaginatedResponse } from '../types';

export interface AdminEntradaValidacion {
    id: number;
    codigo: string;
    codigoQr: string;
    eventoId: number | null;
    eventoNombre: string;
    tipoEntradaNombre: string;
    estado: 'RESERVADA' | 'VALIDA' | 'USADA' | 'CANCELADA' | string;
    estadoValidacion: 'VALIDADA' | 'EN_ESPERA' | 'PAGO_PENDIENTE' | 'CANCELADA' | string;
    validada: boolean;
    usuarioEmail: string;
    usuarioNombre: string;
    usuarioNombreSolo?: string;
    usuarioApellido?: string;
    compraId: number | null;
    fechaCreacion?: string | null;
    fechaIngreso?: string | null;
    validadoPor?: string | null;
}

export interface ResumenValidaciones {
    eventoId: number | null;
    totalEntradas: number;
    totalHabilitadas: number;
    validadas: number;
    enEspera: number;
    pagoPendiente: number;
    canceladas: number;
    porcentajeValidado: number;
}

export interface FiltrosValidaciones {
    eventoId?: number;
    estado?: string;
    search?: string;
    page?: number;
    size?: number;
}

export const adminValidacionesService = {
    listar: async (filtros: FiltrosValidaciones = {}): Promise<PaginatedResponse<AdminEntradaValidacion>> => {
        const params: Record<string, string | number> = {
            page: filtros.page ?? 0,
            size: filtros.size ?? 20,
        };
        if (filtros.eventoId) params.eventoId = filtros.eventoId;
        if (filtros.estado && filtros.estado !== 'TODOS') params.estado = filtros.estado;
        if (filtros.search && filtros.search.trim()) params.search = filtros.search.trim();

        const response = await api.get('/api/admin/validaciones', { params });
        return response.data;
    },

    obtenerResumen: async (eventoId?: number): Promise<ResumenValidaciones> => {
        const params = eventoId ? { eventoId } : undefined;
        const response = await api.get('/api/admin/validaciones/resumen', { params });
        return response.data;
    },

    validarManualmente: async (entradaId: number): Promise<AdminEntradaValidacion> => {
        const response = await api.post(`/api/admin/validaciones/${entradaId}/validar`);
        return response.data;
    },

    revertirValidacion: async (entradaId: number): Promise<AdminEntradaValidacion> => {
        const response = await api.post(`/api/admin/validaciones/${entradaId}/revertir`);
        return response.data;
    },
};

export default adminValidacionesService;
