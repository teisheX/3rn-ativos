# Como adaptar o front-end atual para API própria

No projeto atual, você usa Supabase direto no React. Para usar VPS + PostgreSQL, troque gradualmente:

```js
supabase.from('itens').select('*')
```

por:

```js
api.ativos.list()
```

E:

```js
supabase.auth.signInWithPassword(...)
```

por:

```js
api.login(email, senha)
```

Arquivos deste pacote:

- `src/lib/api.js`: cliente HTTP para a API Node
- `src/contexts/AuthContext.api.jsx`: exemplo de AuthContext sem Supabase

Faça a troca por tela, testando uma por vez.
