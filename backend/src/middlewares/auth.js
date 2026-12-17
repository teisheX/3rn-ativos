import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { query } from '../database/pool.js'

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null

    if (!token) {
      return res.status(401).json({ error: 'Token não informado.' })
    }

    const payload = jwt.verify(token, env.jwtSecret)

    const result = await query(
      'select id, nome, email, role, ativo, localizacao_id, supervisor_pode_exportar from usuarios where id = $1 and ativo = true',
      [payload.id]
    )

    const usuario = result.rows[0]

    if (!usuario) {
      return res.status(401).json({ error: 'Usuário inválido ou inativo.' })
    }

    req.user = usuario
    next()
  } catch (error) {
    return res.status(401).json({ error: 'Sessão inválida ou expirada.' })
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Acesso negado para este perfil.' })
    }
    next()
  }
}
