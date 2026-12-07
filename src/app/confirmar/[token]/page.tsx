'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'

type Pedido = {
  id: string; folio: string; fabrica: string; estado: string
  fecha_compromiso: string | null
  fecha_confirmada_fabrica: string | null
  clientes: { nombre: string } | null
  lineas_pedido: Array<{
    tipo: string; tela: string; variante: string | null
    metros_solicitados: number; precio: number
    descripcion_producto: string | null; unidades: number | null
  }>
}

export default function ConfirmarPage() {
  const { token } = useParams<{ token: string }>()
  const [pedido, setPedido] = useState<Pedido | null>(null)
  const [loading, setLoading] = useState(true)
  const [fecha, setFecha] = useState('')
  const [notas, setNotas] = useState('')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('pedidos')
      .select('*, clientes(nombre), lineas_pedido(*)')
      .eq('id', token)
      .single()
      .then(({ data }) => {
        setPedido(data as Pedido)
        if (data?.fecha_confirmada_fabrica) setDone(true)
        setLoading(false)
      })
  }, [token])

  async function confirmar(e: React.FormEvent) {
    e.preventDefault()
    if (!fecha) { setError('Por favor ingresa la fecha estimada de entrega'); return }
    setSaving(true)
    setError('')
    const res = await fetch('/api/confirmar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pedidoId: token, fecha_confirmada_fabrica: fecha, notas_fabrica: notas }),
    })
    if (!res.ok) {
      setError('Ocurrió un error al guardar. Intenta de nuevo.')
      setSaving(false)
      return
    }
    setDone(true)
    setSaving(false)
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f3f4f6', fontFamily: 'system-ui,sans-serif' }}>
      <p style={{ color: '#6b7280' }}>Cargando orden...</p>
    </div>
  )

  if (!pedido) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f3f4f6', fontFamily: 'system-ui,sans-serif' }}>
      <div style={{ background: '#fff', padding: 32, borderRadius: 12, maxWidth: 400, textAlign: 'center' }}>
        <p style={{ color: '#ef4444', fontWeight: 600 }}>Orden no encontrada</p>
        <p style={{ color: '#6b7280', fontSize: 14 }}>El enlace puede ser inválido o haber expirado.</p>
      </div>
    </div>
  )

  const fechaCompromiso = pedido.fecha_compromiso
    ? new Date(pedido.fecha_compromiso + 'T12:00:00').toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })
    : 'Sin definir'

  if (done) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f3f4f6', fontFamily: 'system-ui,sans-serif', padding: 16 }}>
      <div style={{ background: '#fff', padding: 40, borderRadius: 12, maxWidth: 440, textAlign: 'center', width: '100%' }}>
        <div style={{ width: 56, height: 56, background: '#d1fae5', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', fontSize: 28 }}>✓</div>
        <h2 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 700, color: '#111' }}>¡Confirmación registrada!</h2>
        <p style={{ margin: 0, color: '#6b7280', fontSize: 14 }}>
          La fecha de entrega estimada para el pedido <strong>{pedido.folio}</strong> ha sido guardada.<br/>
          Ya puedes cerrar esta ventana.
        </p>
      </div>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: '#f3f4f6', fontFamily: 'system-ui,sans-serif', padding: '32px 16px' }}>
      <div style={{ maxWidth: 560, margin: '0 auto' }}>

        {/* Header */}
        <div style={{ background: '#111', padding: '24px 28px', borderRadius: '12px 12px 0 0' }}>
          <p style={{ margin: 0, fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.08em' }}>Confirmación de orden</p>
          <h1 style={{ margin: '4px 0 0', fontSize: 26, color: '#fff', fontWeight: 700 }}>{pedido.folio}</h1>
        </div>

        {/* Detalles */}
        <div style={{ background: '#fff', padding: '20px 28px', borderBottom: '1px solid #f0f0f0' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <tbody>
              <tr><td style={{ padding: '4px 0', color: '#6b7280', width: 140 }}>Cliente</td><td style={{ fontWeight: 600, color: '#111' }}>{pedido.clientes?.nombre ?? '—'}</td></tr>
              <tr><td style={{ padding: '4px 0', color: '#6b7280' }}>Fábrica</td><td style={{ color: '#111' }}>{pedido.fabrica}</td></tr>
              <tr><td style={{ padding: '4px 0', color: '#6b7280' }}>Fecha compromiso</td><td style={{ fontWeight: 600, color: '#d97706' }}>{fechaCompromiso}</td></tr>
            </tbody>
          </table>
        </div>

        {/* Líneas */}
        <div style={{ background: '#fff', padding: '20px 28px', borderBottom: '1px solid #f0f0f0' }}>
          <p style={{ margin: '0 0 10px', fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '.08em' }}>Materiales</p>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                <th style={{ padding: '6px 0', textAlign: 'left', color: '#9ca3af', fontWeight: 500 }}>Producto</th>
                <th style={{ padding: '6px 0', textAlign: 'right', color: '#9ca3af', fontWeight: 500 }}>Metros</th>
              </tr>
            </thead>
            <tbody>
              {pedido.lineas_pedido.map((l, i) => {
                const nombre = l.tipo === 'producto'
                  ? `${l.descripcion_producto} (${l.unidades} uds)`
                  : l.tela + (l.variante ? ` / ${l.variante}` : '')
                return (
                  <tr key={i} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '8px 0', color: '#374151' }}>{nombre}</td>
                    <td style={{ padding: '8px 0', textAlign: 'right', color: '#374151' }}>{l.metros_solicitados?.toLocaleString('es-MX', { minimumFractionDigits: 1 })} m</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Formulario */}
        <div style={{ background: '#fff', padding: '24px 28px', borderRadius: '0 0 12px 12px' }}>
          <p style={{ margin: '0 0 16px', fontSize: 14, color: '#374151' }}>
            Por favor confirma el recibo e indica la fecha estimada en que esta orden estará lista.
          </p>
          <form onSubmit={confirmar}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 13, color: '#6b7280', marginBottom: 6, fontWeight: 500 }}>
                Fecha estimada de entrega *
              </label>
              <input
                type="date"
                value={fecha}
                onChange={e => { setFecha(e.target.value); setError('') }}
                required
                style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 13, color: '#6b7280', marginBottom: 6, fontWeight: 500 }}>
                Notas adicionales (opcional)
              </label>
              <textarea
                value={notas}
                onChange={e => setNotas(e.target.value)}
                placeholder="Ej: Listo en 2 tandas, primer entrega el..."
                rows={3}
                style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: 14, resize: 'vertical', boxSizing: 'border-box' }}
              />
            </div>
            {error && <p style={{ color: '#ef4444', fontSize: 13, margin: '0 0 12px' }}>{error}</p>}
            <button
              type="submit"
              disabled={saving}
              style={{ width: '100%', background: '#111', color: '#fff', border: 'none', padding: '13px 20px', borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1 }}
            >
              {saving ? 'Guardando...' : 'Confirmar recibo y fecha estimada'}
            </button>
          </form>
        </div>

      </div>
    </div>
  )
}
