import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { env } from '../config/env.js'
import { query } from '../database/pool.js'
import { auditLog } from '../services/auditService.js'

const loginSchema = z.object({
  email: z.string().email(),
  senha: z.string().min(1),
})

export async function login(req, res) {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: 'Informe e-mail e senha válidos.' })
  }

  const { email, senha } = parsed.data

  const result = await query(
    'select * from usuarios where lower(email) = lower($1) and ativo = true',
    [email]
  )

  const usuario = result.rows[0]
  if (!usuario) {
    return res.status(401).json({ error: 'E-mail ou senha inválidos.' })
  }

  const senhaValida = await bcrypt.compare(senha, usuario.senha_hash)
  if (!senhaValida) {
    return res.status(401).json({ error: 'E-mail ou senha inválidos.' })
  }

  const token = jwt.sign(
    { id: usuario.id, email: usuario.email, role: usuario.role },
    env.jwtSecret,
    { expiresIn: '8h' }
  )

  await auditLog({
    usuarioId: usuario.id,
    acao: 'LOGIN',
    tabela: 'usuarios',
    registroId: usuario.id,
    detalhes: { email: usuario.email },
  })

  return res.json({
    token,
    usuario: {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      role: usuario.role,
      ativo: usuario.ativo,
      localizacao_id: usuario.localizacao_id,
      supervisor_pode_exportar: usuario.supervisor_pode_exportar,
    },
  })
}

export async function me(req, res) {
  return res.json({ usuario: req.user })
}
