import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(req: NextRequest) {
  const { pedidoId, fecha_confirmada_fabrica, notas_fabrica } = await req.json()
  if (!pedidoId || !fecha_confirmada_fabrica)
    return NextResponse.json({ error: 'Datos incompletos' }, { status: 400 })

  const { error } = await supabase
    .from('pedidos')
    .update({ fecha_confirmada_fabrica, notas_fabrica: notas_fabrica || null })
    .eq('id', pedidoId)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
