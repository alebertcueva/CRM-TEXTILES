import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { createClient } from '@supabase/supabase-js'

const resend = new Resend(process.env.RESEND_API_KEY)

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

const CORREOS_FABRICA: Record<string, string[]> = {
  'Asturcon': ['galvarez@asturcon.com.mx', 'gromero@asturcon.com.mx'],
  'Cobitel':  ['ventas@cobitel.com.mx'],
}

const FROM_EMAIL = 'CRM Textiles <onboarding@resend.dev>'
const REPLY_TO   = 'abert@asturcon.com.mx'
const BASE_URL   = 'https://crm-textiles.vercel.app'

export async function POST(req: NextRequest) {
  const { pedidoId } = await req.json()
  if (!pedidoId) return NextResponse.json({ error: 'pedidoId requerido' }, { status: 400 })

  const { data: pedido, error } = await supabase
    .from('pedidos')
    .select('*, clientes(nombre), lineas_pedido(*)')
    .eq('id', pedidoId)
    .single()

  if (error || !pedido) return NextResponse.json({ error: 'Pedido no encontrado' }, { status: 404 })

  const destinatarios = CORREOS_FABRICA[pedido.fabrica]
  if (!destinatarios?.length)
    return NextResponse.json({ error: `No hay correos configurados para fábrica: ${pedido.fabrica}` }, { status: 400 })

  const confirmarUrl = `${BASE_URL}/confirmar/${pedido.id}`

  const lineasHTML = pedido.lineas_pedido.map((l: any) => {
    const nombre = l.tipo === 'producto'
      ? `${l.descripcion_producto} (${l.unidades} uds)`
      : l.tela + (l.variante ? ` / ${l.variante}` : '')
    const metros = l.metros_solicitados?.toLocaleString('es-MX', { minimumFractionDigits: 1 }) ?? '—'
    const precio = l.precio ? `$${l.precio.toLocaleString('es-MX', { minimumFractionDigits: 2 })}` : '—'
    return `
      <tr>
        <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;font-size:14px;">${nombre}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;font-size:14px;text-align:right;">${metros} m</td>
        <td style="padding:10px 14px;border-bottom:1px solid #e5e7eb;font-size:14px;text-align:right;">${precio}/m</td>
      </tr>`
  }).join('')

  const fechaCompromiso = pedido.fecha_compromiso
    ? new Date(pedido.fecha_compromiso).toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' })
    : 'Sin definir'

  const html = `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:system-ui,-apple-system,sans-serif;">
  <div style="max-width:600px;margin:32px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">

    <!-- Header -->
    <div style="background:#111;padding:24px 32px;">
      <p style="margin:0;font-size:12px;color:#9ca3af;text-transform:uppercase;letter-spacing:.08em;">Orden de producción</p>
      <h1 style="margin:4px 0 0;font-size:28px;color:#fff;font-weight:700;">${pedido.folio}</h1>
    </div>

    <!-- Info -->
    <div style="padding:28px 32px 20px;border-bottom:1px solid #f0f0f0;">
      <table style="width:100%;border-collapse:collapse;">
        <tr>
          <td style="padding:4px 0;font-size:13px;color:#6b7280;width:140px;">Cliente</td>
          <td style="padding:4px 0;font-size:14px;color:#111;font-weight:600;">${pedido.clientes?.nombre ?? '—'}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;font-size:13px;color:#6b7280;">Fábrica</td>
          <td style="padding:4px 0;font-size:14px;color:#111;">${pedido.fabrica}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;font-size:13px;color:#6b7280;">Estado</td>
          <td style="padding:4px 0;font-size:14px;color:#111;">${pedido.estado}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;font-size:13px;color:#6b7280;">Fecha compromiso</td>
          <td style="padding:4px 0;font-size:14px;color:#d97706;font-weight:600;">${fechaCompromiso}</td>
        </tr>
      </table>
    </div>

    <!-- Líneas -->
    <div style="padding:24px 32px;">
      <p style="margin:0 0 12px;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;">Materiales</p>
      <table style="width:100%;border-collapse:collapse;border-radius:8px;overflow:hidden;border:1px solid #e5e7eb;">
        <thead>
          <tr style="background:#f9fafb;">
            <th style="padding:10px 14px;text-align:left;font-size:12px;color:#6b7280;font-weight:500;">Producto / Tela</th>
            <th style="padding:10px 14px;text-align:right;font-size:12px;color:#6b7280;font-weight:500;">Metros</th>
            <th style="padding:10px 14px;text-align:right;font-size:12px;color:#6b7280;font-weight:500;">Precio</th>
          </tr>
        </thead>
        <tbody>${lineasHTML}</tbody>
      </table>
    </div>

    ${pedido.notas ? `
    <!-- Notas -->
    <div style="padding:0 32px 24px;">
      <p style="margin:0 0 8px;font-size:12px;color:#6b7280;text-transform:uppercase;letter-spacing:.08em;">Notas</p>
      <p style="margin:0;font-size:14px;color:#374151;background:#f9fafb;padding:12px 16px;border-radius:8px;border-left:3px solid #d1d5db;">${pedido.notas}</p>
    </div>` : ''}

    <!-- CTA -->
    <div style="padding:24px 32px 32px;text-align:center;background:#f9fafb;border-top:1px solid #f0f0f0;">
      <p style="margin:0 0 20px;font-size:14px;color:#6b7280;">Por favor confirma el recibo de esta orden e indica la fecha estimada de entrega.</p>
      <a href="${confirmarUrl}"
         style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:14px 32px;border-radius:8px;font-size:15px;font-weight:600;letter-spacing:.01em;">
        Confirmar recibo y fecha estimada →
      </a>
    </div>

    <!-- Footer -->
    <div style="padding:16px 32px;text-align:center;">
      <p style="margin:0;font-size:12px;color:#9ca3af;">Enviado por CRM Textiles · Responde a: ${REPLY_TO}</p>
    </div>
  </div>
</body>
</html>`

  const { error: sendError } = await resend.emails.send({
    from: FROM_EMAIL,
    to: destinatarios,
    replyTo: REPLY_TO,
    subject: `Orden de producción ${pedido.folio} — ${pedido.clientes?.nombre ?? ''} · Fecha compromiso: ${fechaCompromiso}`,
    html,
  })

  if (sendError) return NextResponse.json({ error: sendError.message }, { status: 500 })

  await supabase.from('pedidos').update({ correo_enviado_at: new Date().toISOString() }).eq('id', pedidoId)

  return NextResponse.json({ ok: true, destinatarios })
}
