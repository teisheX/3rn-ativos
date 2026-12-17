import { Router } from 'express'
import { zapsignWebhook } from '../controllers/webhookController.js'

export const webhookRoutes = Router()

webhookRoutes.post('/zapsign', zapsignWebhook)
