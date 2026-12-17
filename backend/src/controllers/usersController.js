import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { query } from '../database/pool.js'
import { auditLog } from '../services/auditService.js'

const userSchema = z.object({
  nome: z.string().min(1),
  email: z.string().email(),
  senha: z.string().min(8).optional(),
  role: z.enum(['admin', 'supervisor', 'leitor']).default('leitor'),
  ativo: z.boolean().default(true),
  localizacao_id: z.string().uuid().optional().nullable(),
  supervisor_pode_exportar: z.boolean().default(false),
})

export async function listUsers(req, res) {
  const result = await query(
    `select id, nome, email, role, ativo, localizacao_id, supervisor_pode_exportar, created_at, updated_at
     from usuarios
     order by nome asc`
  )
  return res.json({ usuarios: result.rows })
}

export async function createUser(req, res) {
  const parsed = userSchema.required({ senha: true }).safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos.', issues: parsed.error.issues })

  const data = parsed.data
  const senhaHash = await bcrypt.hash(data.senha, 10)

  const result = await query(
    `insert into usuarios (nome, email, senha_hash, role, ativo, localizacao_id, supervisor_pode_exportar)
     values ($1,$2,$3,$4,$5,$6,$7)
     returning id, nome, email, role, ativo, localizacao_id, supervisor_pode_exportar, created_at`,
    [data.nome, data.email, senhaHash, data.role, data.ativo, data.localizacao_id || null, data.supervisor_pode_exportar]
  )

  await auditLog({ usuarioId: req.user.id, acao: 'CRIAR_USUARIO', tabela: 'usuarios', registroId: result.rows[0].id, detalhes: result.rows[0] })
  return res.status(201).json({ usuario: result.rows[0] })
}

export async function updateUser(req, res) {
  const parsed = userSchema.partial().safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos.', issues: parsed.error.issues })

  const currentResult = await query('select * from usuarios where id = $1', [req.params.id])
  const current = currentResult.rows[0]
  if (!current) return res.status(404).json({ error: 'Usuário não encontrado.' })

  if (req.params.id === req.user.id && parsed.data.ativo === false) {
    return res.status(400).json({ error: 'Você não pode inativar seu próprio usuário.' })
  }

  const merged = { ...current, ...parsed.data }
  const senhaHash = parsed.data.senha ? await bcrypt.hash(parsed.data.senha, 10) : current.senha_hash

  const result = await query(
    `update usuarios set
      nome=$1, email=$2, senha_hash=$3, role=$4, ativo=$5, localizacao_id=$6,
      supervisor_pode_exportar=$7, updated_at=now()
     where id=$8
     returning id, nome, email, role, ativo, localizacao_id, supervisor_pode_exportar, updated_at`,
    [merged.nome, merged.email, senhaHash, merged.role, merged.ativo, merged.localizacao_id || null, merged.supervisor_pode_exportar, req.params.id]
  )

  await auditLog({ usuarioId: req.user.id, acao: 'EDITAR_USUARIO', tabela: 'usuarios', registroId: req.params.id, detalhes: result.rows[0] })
  return res.json({ usuario: result.rows[0] })
}

export async function deleteUser(req, res) {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: 'Você não pode excluir seu próprio usuário.' })
  }

  const result = await query('delete from usuarios where id = $1 returning id, nome, email', [req.params.id])
  if (!result.rows[0]) return res.status(404).json({ error: 'Usuário não encontrado.' })

  await auditLog({ usuarioId: req.user.id, acao: 'EXCLUIR_USUARIO', tabela: 'usuarios', registroId: req.params.id, detalhes: result.rows[0] })
  return res.json({ success: true })
}
