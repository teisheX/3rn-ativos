import { query } from '../database/pool.js'
import { auditLog } from '../services/auditService.js'

export async function listAuditLogs(req, res) {
  try {
    const result = await query(
      `select a.*, u.nome as usuario_nome, u.email as usuario_email
       from audit_logs a
       left join usuarios u on u.id = a.usuario_id
       order by a.created_at desc
       limit 200`
    )

    res.json({ logs: result.rows })
  } catch (error) {
    console.error('Erro ao listar auditoria:', error)

    res.status(500).json({
      error: 'Erro ao listar auditoria.'
    })
  }
}

export async function createAuditLog(req, res) {
  try {
    const {
      acao,
      tabela_afetada,
      tabela,
      registro_id,
      registroId,
      detalhes
    } = req.body || {}

    if (!acao) {
      return res.status(400).json({
        error: 'Ação é obrigatória.'
      })
    }

    await auditLog({
      usuarioId: req.user?.id || null,
      acao,
      tabela: tabela_afetada || tabela || 'sistema',
      registroId: registro_id || registroId || null,
      detalhes: detalhes || null
    })

    res.status(201).json({
      ok: true,
      message: 'Log de auditoria registrado com sucesso.'
    })
  } catch (error) {
    console.error('Erro ao criar log de auditoria:', error)

    res.status(500).json({
      error: 'Erro ao criar log de auditoria.'
    })
  }
}
