import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import { env } from './config/env.js'
import { assetsRoutes } from './routes/assetsRoutes.js'
import { auditRoutes } from './routes/auditRoutes.js'
import { authRoutes } from './routes/authRoutes.js'
import { catalogsRoutes } from './routes/catalogsRoutes.js'
import { dashboardRoutes } from './routes/dashboardRoutes.js'
import { termsRoutes } from './routes/termsRoutes.js'
import { usersRoutes } from './routes/usersRoutes.js'
import { webhookRoutes } from './routes/webhookRoutes.js'

export const app = express()

app.use(helmet())
app.use(cors({ origin: env.frontendUrl, credentials: true }))
app.use(express.json({ limit: '5mb' }))
app.use(morgan('dev'))

app.get('/health', (req, res) => {
  res.json({ ok: true, name: '3RN Ativos API', version: '0.1.0-test' })
})

app.get('/api/health', (req, res) => {
  res.json({ ok: true, name: '3RN Ativos API', version: '0.1.0-test' })
})

app.use('/api/auth', authRoutes)
app.use('/api/ativos', assetsRoutes)
app.use('/api/usuarios', usersRoutes)
app.use('/api/cadastros', catalogsRoutes)
app.use('/api/termos', termsRoutes)
app.use('/api/webhooks', webhookRoutes)
app.use('/api/auditoria', auditRoutes)
app.use('/api/dashboard', dashboardRoutes)

app.use((req, res) => {
  res.status(404).json({ error: 'Rota não encontrada.' })
})

app.use((error, req, res, next) => {
  console.error(error)
  res.status(error.status || 500).json({ error: error.message || 'Erro interno.', details: error.details || null })
})
