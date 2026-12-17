import { Router } from 'express'
import {
  createCatalog,
  listCategorias,
  listLocalizacoes,
  listMarcas,
  updateCatalog
} from '../controllers/catalogsController.js'
import { requireAuth, requireRole } from '../middlewares/auth.js'

export const catalogsRoutes = Router()

catalogsRoutes.use(requireAuth)

catalogsRoutes.get('/categorias', listCategorias)
catalogsRoutes.get('/marcas', listMarcas)
catalogsRoutes.get('/localizacoes', listLocalizacoes)

catalogsRoutes.post('/:tipo', requireRole('admin', 'supervisor'), createCatalog)
catalogsRoutes.patch('/:tipo/:id', requireRole('admin', 'supervisor'), updateCatalog)
