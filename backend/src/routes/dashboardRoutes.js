import { Router } from 'express'
import { dashboard } from '../controllers/dashboardController.js'
import { requireAuth } from '../middlewares/auth.js'

export const dashboardRoutes = Router()

dashboardRoutes.use(requireAuth)
dashboardRoutes.get('/', dashboard)
