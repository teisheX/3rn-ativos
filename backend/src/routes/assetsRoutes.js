import { Router } from 'express'
import { createAsset, deleteAsset, getAsset, listAssets, updateAsset } from '../controllers/assetsController.js'
import { requireAuth, requireRole } from '../middlewares/auth.js'

export const assetsRoutes = Router()

assetsRoutes.use(requireAuth)
assetsRoutes.get('/', listAssets)
assetsRoutes.get('/:id', getAsset)
assetsRoutes.post('/', requireRole('admin', 'supervisor'), createAsset)
assetsRoutes.put('/:id', requireRole('admin', 'supervisor'), updateAsset)
assetsRoutes.delete('/:id', requireRole('admin'), deleteAsset)
