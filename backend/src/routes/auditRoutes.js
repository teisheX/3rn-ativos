import { Router } from 'express'
import { listAuditLogs, createAuditLog } from '../controllers/auditController.js'
import { requireAuth, requireRole } from '../middlewares/auth.js'

export const auditRoutes = Router()

auditRoutes.use(requireAuth, requireRole('admin', 'supervisor'))

auditRoutes.get('/', listAuditLogs)
auditRoutes.post('/', createAuditLog)
