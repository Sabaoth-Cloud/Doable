# Next.js Server Actions

Server actions are async functions that run on the server but are callable
from client components as if they were local functions. The framework
handles the RPC. Use them for mutations (form submits, button clicks that
write to a database, etc.) when you don't need a separate REST surface.

## The rules

- The file (or the function) must start with the `'use server'` directive.
- The function must be `async` and exported.
- Arguments and return values must be serializable (JSON primitives, plain
  objects, arrays, FormData, Date). No class instances, functions, or
  Node-only types.
- NEVER import server-only modules (`pg`, `fs`, a client holding a secret
  key) inside a client component. Keep that surface in the action file.
- Server actions can read `process.env.X` directly — they run server-side.

## Layout

```
app/
  actions/
    items.ts        // 'use server' actions
  items/
    page.tsx        // server component (default)
    new-item-form.tsx  // 'use client' component, imports the action
```

## Worked example — create a row with `pg`

`app/actions/items.ts`:

```ts
'use server';

import { Pool } from 'pg';
import { revalidatePath } from 'next/cache';

const pool = new Pool({ connectionString: process.env.DATABASE_URL }); // server-only — DO NOT expose

export async function createItem(formData: FormData) {
  const title = String(formData.get('title') ?? '').trim();
  if (!title) return { ok: false, error: 'title required' };

  try {
    const { rows } = await pool.query('INSERT INTO items (title) VALUES ($1) RETURNING id', [title]);
    revalidatePath('/items'); // refetch the list page
    return { ok: true, id: rows[0].id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'insert failed' };
  }
}
```

`app/items/new-item-form.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { createItem } from '../actions/items';

export function NewItemForm() {
  const [msg, setMsg] = useState('');

  async function onSubmit(formData: FormData) {
    const r = await createItem(formData);
    setMsg(r.ok ? `created ${r.id}` : r.error);
  }

  return (
    <form action={onSubmit}>
      <input name="title" required />
      <button type="submit">Add</button>
      <p>{msg}</p>
    </form>
  );
}
```

## Common mistakes

- Importing a server-only client (e.g. one that uses
  `DATABASE_URL` or a secret key) from a client component. The bundler will
  inline `undefined` and the call will silently fail at runtime.
- Returning a raw `Error` object directly — it's not JSON-serializable.
  Pull `.message` out yourself.
- Forgetting `revalidatePath` / `revalidateTag` after a mutation, so the
  list page keeps showing the stale cache.
