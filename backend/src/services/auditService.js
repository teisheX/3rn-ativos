import { query } from '../database/pool.js'

export async function auditLog({ usuarioId, acao, tabela, registroId, detalhes }) {
  await query(
    `insert into audit_logs (usuario_id, acao, tabela_afetada, registro_id, detalhes)
     values ($1, $2, $3, $4, $5)`,
    [usuarioId || null, acao, tabela || null, registroId || null, detalhes || null]
  )
}
