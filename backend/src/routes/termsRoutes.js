import { Router } from 'express'
import { createTerm, listTerms } from '../controllers/termsController.js'
import { requireAuth, requireRole } from '../middlewares/auth.js'

export const termsRoutes = Router()

termsRoutes.use(requireAuth, requireRole('admin', 'supervisor'))
termsRoutes.get('/', listTerms)
termsRoutes.post('/zapsign', createTerm)
