import { app } from './app.js'
import { env } from './config/env.js'

app.listen(env.port, () => {
  console.log(`3RN Ativos API rodando em http://localhost:${env.port}/api`)
})
