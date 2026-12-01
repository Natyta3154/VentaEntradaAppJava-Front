import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
    CheckCircle2,
    Clock,
    Ticket,
    AlertCircle,
    RefreshCw,
    QrCode,
    RotateCcw,
    Search,
    ChevronLeft,
    ChevronRight,
    UserCheck,
    Filter
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
    adminValidacionesService,
    AdminEntradaValidacion,
    ResumenValidaciones
} from '../../../services/adminValidacionesService';
import { eventoService, Evento } from '../../../services/eventoService';
import { Table, Thead, Tbody, Tr, Th, Td, Badge, ConfirmModal, TableSkeleton, EmptyState } from '../../../components/UI';

type FiltroEstado = 'TODOS' | 'EN_ESPERA' | 'VALIDADA' | 'PAGO_PENDIENTE' | 'CANCELADA';

const ValidacionesList = () => {
    const [entradas, setEntradas] = useState<AdminEntradaValidacion[]>([]);
    const [resumen, setResumen] = useState<ResumenValidaciones | null>(null);
    const [eventos, setEventos] = useState<Evento[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Filtros y paginación
    const [selectedEventoId, setSelectedEventoId] = useState<number | undefined>(undefined);
    const [estadoFiltro, setEstadoFiltro] = useState<FiltroEstado>('TODOS');
    const [searchInput, setSearchInput] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);
    const pageSize = 20;

    // Modales de confirmación
    const [entradaToValidate, setEntradaToValidate] = useState<AdminEntradaValidacion | null>(null);
    const [entradaToRevert, setEntradaToRevert] = useState<AdminEntradaValidacion | null>(null);
    const [processingId, setProcessingId] = useState<number | null>(null);

    // Debounce del buscador
    useEffect(() => {
        const timer = setTimeout(() => {
            setPage(0);
            setSearchQuery(searchInput);
        }, 350);
        return () => clearTimeout(timer);
    }, [searchInput]);

    // Cargar lista de eventos para el selector
    useEffect(() => {
        const loadEventos = async () => {
            try {
                const data = await eventoService.getEventos(0, 100);
                const list = Array.isArray(data) ? data : (data.content || []);
                setEventos(list);
            } catch (error) {
                console.error('Error cargando eventos para filtro:', error);
            }
        };
        loadEventos();
    }, []);

    const loadData = useCallback(async (isManualRefresh = false) => {
        if (isManualRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        try {
            const [pageData, resumenData] = await Promise.all([
                adminValidacionesService.listar({
                    eventoId: selectedEventoId,
                    estado: estadoFiltro,
                    search: searchQuery,
                    page,
                    size: pageSize,
                }),
                adminValidacionesService.obtenerResumen(selectedEventoId),
            ]);

            setEntradas(pageData.content || []);
            setTotalPages(pageData.totalPages || 0);
            setTotalElements(pageData.totalElements || 0);
            setResumen(resumenData);
        } catch (error) {
            console.error('Error cargando validaciones:', error);
            toast.error('Error al cargar el panel de validaciones');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [selectedEventoId, estadoFiltro, searchQuery, page]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleValidarManual = async () => {
        if (!entradaToValidate) return;
        const target = entradaToValidate;
        setProcessingId(target.id);
        setEntradaToValidate(null);

        try {
            await adminValidacionesService.validarManualmente(target.id);
            toast.success(`Ingreso validado para ${target.usuarioNombre}`);
            loadData(true);
        } catch (error: any) {
            toast.error(error.response?.data?.mensaje || 'No se pudo validar la entrada');
        } finally {
            setProcessingId(null);
        }
    };

    const handleRevertir = async () => {
        if (!entradaToRevert) return;
        const target = entradaToRevert;
        setProcessingId(target.id);
        setEntradaToRevert(null);

        try {
            await adminValidacionesService.revertirValidacion(target.id);
            toast.success(`Validación revertida: ${target.usuarioNombre} vuelve a estar en espera`);
            loadData(true);
        } catch (error: any) {
            toast.error(error.response?.data?.mensaje || 'No se pudo revertir la validación');
        } finally {
            setProcessingId(null);
        }
    };

    const formatDateTime = (iso?: string | null) => {
        if (!iso) return '—';
        try {
            return new Date(iso).toLocaleString('es-AR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
            });
        } catch {
            return iso;
        }
    };

    const getEstadoBadge = (entrada: AdminEntradaValidacion) => {
        switch (entrada.estadoValidacion) {
            case 'VALIDADA':
                return <Badge variant="success">Validada</Badge>;
            case 'EN_ESPERA':
                return <Badge variant="warning">En espera</Badge>;
            case 'PAGO_PENDIENTE':
                return <Badge variant="default">Pago pendiente</Badge>;
            case 'CANCELADA':
                return <Badge variant="danger">Cancelada</Badge>;
            default:
                return <Badge variant="default">{entrada.estado}</Badge>;
        }
    };

    const filtrosEstado: { key: FiltroEstado; label: string }[] = [
        { key: 'TODOS', label: 'Todas' },
        { key: 'EN_ESPERA', label: 'En espera' },
        { key: 'VALIDADA', label: 'Validadas' },
        { key: 'PAGO_PENDIENTE', label: 'Pago pendiente' },
        { key: 'CANCELADA', label: 'Canceladas' },
    ];

    return (
        <div className="p-4 md:p-6 text-gray-200 animate-in fade-in duration-500">
            {/* Encabezado */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                    <h2 className="text-3xl font-bold text-white flex items-center gap-3">
                        <UserCheck className="w-8 h-8 text-violet-400" />
                        Control de Validaciones
                    </h2>
                    <p className="text-gray-400 mt-1">
                        Supervisa qué entradas ya fueron validadas y cuáles están en espera de ingreso.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <button
                        onClick={() => loadData(true)}
                        disabled={refreshing}
                        className="inline-flex items-center gap-2 px-3.5 py-2 bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 rounded-lg text-sm font-medium transition-colors cursor-pointer"
                    >
                        <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                        Actualizar
                    </button>

                    <Link
                        to="/staff/scanner"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-sm font-medium shadow transition-colors no-underline"
                    >
                        <QrCode className="w-4 h-4" />
                        Abrir Escáner QR
                    </Link>
                </div>
            </div>

            {/* Tarjetas KPI de resumen */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-gray-800/90 border border-emerald-500/25 rounded-xl p-4 shadow">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-gray-400">Validadas (Ingresaron)</span>
                        <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div className="flex items-baseline justify-between">
                        <span className="text-2xl font-bold text-emerald-400">
                            {resumen?.validadas ?? 0}
                        </span>
                        <span className="text-xs font-medium text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                            {resumen ? `${resumen.porcentajeValidado}%` : '0%'}
                        </span>
                    </div>
                    <div className="w-full bg-gray-700 h-1.5 rounded-full mt-3 overflow-hidden">
                        <div
                            className="bg-emerald-500 h-full transition-all duration-500"
                            style={{ width: `${Math.min(resumen?.porcentajeValidado ?? 0, 100)}%` }}
                        />
                    </div>
                </div>

                <div className="bg-gray-800/90 border border-amber-500/25 rounded-xl p-4 shadow">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-gray-400">En espera de validar</span>
                        <Clock className="w-5 h-5 text-amber-400" />
                    </div>
                    <div className="text-2xl font-bold text-amber-400">
                        {resumen?.enEspera ?? 0}
                    </div>
                    <p className="text-xs text-gray-400 mt-1">Entradas pagadas listas para puerta</p>
                </div>

                <div className="bg-gray-800/90 border border-blue-500/25 rounded-xl p-4 shadow">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-gray-400">Total habilitadas</span>
                        <Ticket className="w-5 h-5 text-blue-400" />
                    </div>
                    <div className="text-2xl font-bold text-white">
                        {resumen?.totalHabilitadas ?? 0}
                    </div>
                    <p className="text-xs text-gray-400 mt-1">Validadas + En espera</p>
                </div>

                <div className="bg-gray-800/90 border border-gray-700 rounded-xl p-4 shadow">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-gray-400">Pendientes / Canceladas</span>
                        <AlertCircle className="w-5 h-5 text-gray-400" />
                    </div>
                    <div className="flex items-baseline gap-3">
                        <span className="text-2xl font-bold text-gray-300">
                            {resumen?.pagoPendiente ?? 0}
                        </span>
                        <span className="text-xs text-gray-400">impagas</span>
                        <span className="text-gray-600">•</span>
                        <span className="text-lg font-semibold text-red-400">
                            {resumen?.canceladas ?? 0}
                        </span>
                        <span className="text-xs text-gray-400">canceladas</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">No habilitadas para ingresar</p>
                </div>
            </div>

            {/* Filtros: Buscador, Evento y Estado */}
            <div className="bg-gray-800/80 border border-gray-700 rounded-xl p-4 mb-5 space-y-4">
                <div className="flex flex-col lg:flex-row gap-3">
                    {/* Buscador por nombre, apellido, email o código */}
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder="Buscar por nombre, apellido, email o código..."
                            className="w-full pl-10 pr-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-violet-500"
                        />
                    </div>

                    {/* Selector de evento */}
                    <div className="flex items-center gap-2 lg:w-72">
                        <Filter className="w-4 h-4 text-gray-400 shrink-0" />
                        <select
                            value={selectedEventoId ?? ''}
                            onChange={(e) => {
                                setPage(0);
                                setSelectedEventoId(e.target.value ? Number(e.target.value) : undefined);
                            }}
                            className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-white focus:outline-none focus:border-violet-500"
                        >
                            <option value="">Todos los eventos</option>
                            {eventos.map((ev) => (
                                <option key={ev.id} value={ev.id}>
                                    {ev.nombre}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Pestañas rápidas por estado de validación */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                        {filtrosEstado.map((item) => (
                            <button
                                key={item.key}
                                onClick={() => {
                                    setPage(0);
                                    setEstadoFiltro(item.key);
                                }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                                    estadoFiltro === item.key
                                        ? 'bg-violet-600 text-white border-violet-500 shadow'
                                        : 'bg-gray-900 text-gray-400 border-gray-700 hover:text-white hover:border-gray-600'
                                }`}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>

                    <span className="text-xs text-gray-400">
                        Mostrando {entradas.length} de {totalElements} entradas
                    </span>
                </div>
            </div>

            {/* Tabla principal */}
            <div className="bg-gray-800 rounded-xl shadow-lg border border-gray-700 overflow-hidden">
                {loading ? (
                    <TableSkeleton rows={6} columns={6} />
                ) : entradas.length === 0 ? (
                    <EmptyState
                        title="No hay entradas para mostrar"
                        description="No se encontraron entradas que coincidan con los filtros seleccionados."
                    />
                ) : (
                    <>
                        <Table>
                            <Thead>
                                <Tr>
                                    <Th>Asistente (Nombre y Apellido)</Th>
                                    <Th>Evento / Tipo</Th>
                                    <Th>Código</Th>
                                    <Th>Estado</Th>
                                    <Th>Validación</Th>
                                    <Th className="text-right">Acciones</Th>
                                </Tr>
                            </Thead>
                            <Tbody>
                                {entradas.map((entrada) => (
                                    <Tr key={entrada.id}>
                                        <Td>
                                            <div className="font-semibold text-white">
                                                {entrada.usuarioNombre}
                                            </div>
                                            <div className="text-xs text-gray-400">
                                                {entrada.usuarioEmail}
                                            </div>
                                        </Td>
                                        <Td>
                                            <div className="font-medium text-gray-100">
                                                {entrada.eventoNombre}
                                            </div>
                                            <div className="text-xs text-violet-300">
                                                {entrada.tipoEntradaNombre}
                                            </div>
                                        </Td>
                                        <Td>
                                            <div className="font-mono text-xs text-blue-400">
                                                #{entrada.id}
                                            </div>
                                            {entrada.codigo && (
                                                <div
                                                    className="font-mono text-[11px] text-gray-500 truncate max-w-[140px]"
                                                    title={entrada.codigo}
                                                >
                                                    {entrada.codigo}
                                                </div>
                                            )}
                                        </Td>
                                        <Td>{getEstadoBadge(entrada)}</Td>
                                        <Td>
                                            {entrada.validada ? (
                                                <div className="text-xs">
                                                    <div className="text-emerald-300 font-medium">
                                                        {formatDateTime(entrada.fechaIngreso)}
                                                    </div>
                                                    <div className="text-gray-400">
                                                        Por: {entrada.validadoPor || 'Staff'}
                                                    </div>
                                                </div>
                                            ) : entrada.estadoValidacion === 'EN_ESPERA' ? (
                                                <span className="text-xs text-amber-300/80">
                                                    En espera de ingreso
                                                </span>
                                            ) : (
                                                <span className="text-xs text-gray-500">—</span>
                                            )}
                                        </Td>
                                        <Td className="text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                {entrada.estadoValidacion === 'EN_ESPERA' && (
                                                    <button
                                                        onClick={() => setEntradaToValidate(entrada)}
                                                        disabled={processingId === entrada.id}
                                                        title="Validar ingreso manualmente (Check-in)"
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                                                    >
                                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                                        {processingId === entrada.id ? 'Validando...' : 'Validar'}
                                                    </button>
                                                )}

                                                {entrada.validada && (
                                                    <button
                                                        onClick={() => setEntradaToRevert(entrada)}
                                                        disabled={processingId === entrada.id}
                                                        title="Revertir validación (volver a En espera)"
                                                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-amber-300 hover:text-white hover:bg-amber-600/30 border border-amber-500/30 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                                                    >
                                                        <RotateCcw className="w-3.5 h-3.5" />
                                                        Revertir
                                                    </button>
                                                )}

                                                {!entrada.validada && entrada.estadoValidacion !== 'EN_ESPERA' && (
                                                    <span className="text-xs text-gray-500">Sin acciones</span>
                                                )}
                                            </div>
                                        </Td>
                                    </Tr>
                                ))}
                            </Tbody>
                        </Table>

                        {/* Paginación */}
                        {totalPages > 1 && (
                            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-700 bg-gray-900/40">
                                <span className="text-xs text-gray-400">
                                    Página {page + 1} de {totalPages}
                                </span>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => setPage((p) => Math.max(0, p - 1))}
                                        disabled={page === 0}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs bg-gray-800 hover:bg-gray-700 text-gray-200 rounded border border-gray-700 disabled:opacity-40 cursor-pointer"
                                    >
                                        <ChevronLeft className="w-3.5 h-3.5" /> Anterior
                                    </button>
                                    <button
                                        onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                                        disabled={page + 1 >= totalPages}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs bg-gray-800 hover:bg-gray-700 text-gray-200 rounded border border-gray-700 disabled:opacity-40 cursor-pointer"
                                    >
                                        Siguiente <ChevronRight className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Modal confirmar validación manual */}
            <ConfirmModal
                isOpen={!!entradaToValidate}
                title="Confirmar Validación de Ingreso"
                message={`¿Deseas marcar como VALIDADA la entrada #${entradaToValidate?.id} de ${entradaToValidate?.usuarioNombre} (${entradaToValidate?.tipoEntradaNombre} - ${entradaToValidate?.eventoNombre})?`}
                confirmText="Sí, Validar Ingreso"
                onConfirm={handleValidarManual}
                onCancel={() => setEntradaToValidate(null)}
                isDestructive={false}
            />

            {/* Modal confirmar reversión */}
            <ConfirmModal
                isOpen={!!entradaToRevert}
                title="Revertir Validación"
                message={`¿Seguro que deseas revertir la entrada #${entradaToRevert?.id} de ${entradaToRevert?.usuarioNombre}? Volverá al estado "En espera" y podrá volver a ser escaneada en puerta.`}
                confirmText="Sí, Revertir"
                onConfirm={handleRevertir}
                onCancel={() => setEntradaToRevert(null)}
                isDestructive={true}
            />
        </div>
    );
};

export default ValidacionesList;
