import { Router } from 'express'
import { createUser, deleteUser, listUsers, updateUser } from '../controllers/usersController.js'
import { requireAuth, requireRole } from '../middlewares/auth.js'

export const usersRoutes = Router()

usersRoutes.use(requireAuth, requireRole('admin'))
usersRoutes.get('/', listUsers)
usersRoutes.post('/', createUser)
usersRoutes.put('/:id', updateUser)
usersRoutes.delete('/:id', deleteUser)
